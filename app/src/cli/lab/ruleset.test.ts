import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CARD_CONTENT, CARD_LIST_ID, CARDS_VERSION, RULES_VERSION } from "@content/index";
import type { RoomFace } from "@domain/printed";
import { resolveRuleset, scaled, type ResolvedRuleset } from "@lab/ruleset";
import { LAB_DEPS } from "./grammar";
import { loadRulesetFile, REPO, RULESETS_DIR } from "./loadRuleset";

const CARDS = readFileSync(join(REPO, "cards.yaml"), "utf8");

const HEAD = `id: t
title: A test rule set
status: proposed
base: { rules: ${RULES_VERSION}, cards: ${CARDS_VERSION} }
provenance: Written by a test.
`;

/** An overlay with the standard header, the given rules block and the given overrides. */
function overlay(overrides: string, rules = "rules: {}"): string {
  return `${HEAD}\n${rules}\n\n${overrides.trim() === "" ? "cards: []" : `cards:\n${overrides}`}\n`;
}

const TAG = `    set: proposed\n    source: "#361"`;

function resolve(text: string, extra: { baseRulesVersion?: string; expectedId?: string } = {}): ResolvedRuleset {
  return resolveRuleset({ overlayText: text, baseCardsText: CARDS, baseRulesVersion: RULES_VERSION, ...extra }, LAB_DEPS);
}

const one = (entry: string): ResolvedRuleset => resolve(overlay(`  - ${entry.trim()}\n${TAG}`));

const card = (r: ResolvedRuleset, name: string) => r.content.cards.find((c) => c.name === name);
const room = (r: ResolvedRuleset, name: string): RoomFace => {
  const found = r.content.rooms.find((x) => x.name === name);
  if (!found) throw new Error(`no room ${name}`);
  return found;
};
const baseRoom = (name: string): RoomFace => {
  const found = CARD_CONTENT.rooms.find((x) => x.name === name);
  if (!found) throw new Error(`no room ${name}`);
  return found;
};

describe("the baseline rule set", () => {
  it("resolves to exactly the card list the app ships", () => {
    const r = resolve(overlay(""));
    expect(r.content).toEqual(CARD_CONTENT);
    expect(r.cardListId).toBe(CARD_LIST_ID);
    expect(r.rules).toEqual({});
    expect(r.overrides).toEqual([]);
    expect(r.hash).toMatch(/^[0-9a-f]{12}$/);
  });

  it("every file in design/lab/rulesets loads, under its own file name", () => {
    const files = readdirSync(RULESETS_DIR).filter((f) => f.endsWith(".yaml"));
    expect(files).toContain("baseline.yaml");
    expect(files).toContain("gs361.yaml");
    for (const file of files) {
      const r = loadRulesetFile(join(RULESETS_DIR, file));
      expect(`${r.id}.yaml`).toBe(file);
      expect(r.status).toBe("proposed");
    }
    expect(loadRulesetFile("baseline").cardListId).toBe(CARD_LIST_ID);
  });

  it("gs361 is the rows of the issue's table that still match the card list", () => {
    const r = loadRulesetFile("gs361");
    expect(r.overrides.every((o) => o.source === "#361")).toBe(true);
    expect(card(r, "Pocket Dynamo")).toBeUndefined();
    expect(card(r, "Crowbar")).toMatchObject({ count: 2, rarity: "Cool", set: "proposed" });
    expect(card(r, "Cutting Torch")).toMatchObject({ count: 1, rarity: "Woah", cost: 1, oomph: 8 });
    /* The rows that no longer match are left alone. */
    for (const name of ["Power Glove", "Springy Boots", "Duct Tape & Wire", "Automated Salvage Kit", "Electric Surge Suit"]) {
      expect(card(r, name)).toEqual(CARD_CONTENT.cards.find((c) => c.name === name));
    }
    const pool = r.content.cards.filter((c) => c.kind === "good_stuff").reduce((n, c) => n + c.count, 0);
    expect(pool).toBe(37);
  });
});

describe("the hash", () => {
  it("is the same for the same rule set however the file is written", () => {
    const a = resolve(overlay("", "rules:\n  alpha: 1\n  beta: true"));
    const b = resolve(overlay("", "rules:\n  # a comment\n  beta: true\n  alpha: 1").replace("A test rule set", "Another title"));
    expect(a.hash).toBe(b.hash);
  });

  it("changes with a rule option and with an override", () => {
    const base = resolve(overlay(""));
    const ruled = resolve(overlay("", "rules:\n  alpha: 1"));
    const changed = one("op: set\n    card: Shove\n    cost: 2");
    expect(new Set([base.hash, ruled.hash, changed.hash]).size).toBe(3);
    expect(changed.cardListId).not.toBe(CARD_LIST_ID);
    /* A rule option changes what is measured but not the card list. */
    expect(ruled.cardListId).toBe(CARD_LIST_ID);
  });

  it("reads rule options as opaque JSON, decimals included", () => {
    const r = resolve(overlay("", 'rules:\n  lastStand: true\n  fleeCost: 0.5\n  name: "x y"\n  nested: { a: 1, b: [2, 3] }'));
    expect(r.rules).toEqual({ lastStand: true, fleeCost: 0.5, name: "x y", nested: { a: 1, b: [2, 3] } });
  });
});

describe("overrides", () => {
  it("set: changes a printed number and marks the card proposed", () => {
    const r = one("op: set\n    card: Shove\n    cost: 2\n    oomph: 3\n    scramble: 1\n    count: 5");
    expect(card(r, "Shove")).toMatchObject({ cost: 2, oomph: 3, scramble: 1, count: 5, set: "proposed" });
    expect(r.overrides[0]).toMatchObject({ op: "set", target: "Shove", source: "#361", why: null });
    expect(r.overrides[0]?.changes).toContain("cost: 1 -> 2");
    /* Nothing else moved. */
    expect(card(r, "Charge")).toEqual(CARD_CONTENT.cards.find((c) => c.name === "Charge"));
  });

  it("set: changes a room's count", () => {
    expect(room(one("op: set\n    card: Security Turnstile\n    count: 2"), "Security Turnstile").count).toBe(2);
  });

  it("threshold: changes a value, keeping the stat", () => {
    const r = one("op: threshold\n    card: Security Turnstile\n    challenge: 2\n    threshold: 1\n    value: 4");
    const t = room(r, "Security Turnstile").challenges[1]?.thresholds[0];
    expect(t?.requires).toEqual({ oomph: 4, scramble: 0 });
    expect(t?.outcome).toBe(baseRoom("Security Turnstile").challenges[1]?.thresholds[0]?.outcome);
    expect(room(r, "Security Turnstile").challenges[0]).toEqual(baseRoom("Security Turnstile").challenges[0]);
  });

  it("threshold: changes the stat, or asks for both stats", () => {
    const a = one("op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    stat: Oomph\n    value: 6");
    expect(room(a, "Security Turnstile").challenges[0]?.thresholds[0]?.requires).toEqual({ oomph: 6, scramble: 0 });
    const b = one("op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    stats: { Oomph: 2, Scramble: 3 }");
    expect(room(b, "Security Turnstile").challenges[0]?.thresholds[0]?.requires).toEqual({ oomph: 2, scramble: 3 });
  });

  it("threshold: replaces an outcome line with text the grammar reads", () => {
    const r = one('op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    outcome: "Both players Level Up."');
    const t = room(r, "Security Turnstile").challenges[0]?.thresholds[0];
    expect(t?.outcome).toBe("Both players Level Up.");
    expect(t?.effects).toEqual([{ type: "LevelUp", who: "both" }]);
    expect(t?.requires).toEqual({ oomph: 0, scramble: 5 });
  });

  it("add_threshold: adds a line to a challenge, or a new challenge", () => {
    const a = one('op: add_threshold\n    card: Security Turnstile\n    challenge: 1\n    stat: Scramble\n    value: 9\n    outcome: "Both players Level Up."');
    expect(room(a, "Security Turnstile").challenges[0]?.thresholds.map((t) => t.requires.scramble)).toEqual([5, 9]);
    const first = one('op: add_threshold\n    card: Security Turnstile\n    challenge: 1\n    at: 1\n    stat: Scramble\n    value: 2\n    outcome: "One player gets Good Stuff."');
    expect(room(first, "Security Turnstile").challenges[0]?.thresholds.map((t) => t.requires.scramble)).toEqual([2, 5]);
    const b = one('op: add_threshold\n    card: Security Turnstile\n    challenge: 3\n    stats: { Oomph: 3, Scramble: 3 }\n    outcome: "One player gets Good Stuff."');
    expect(room(b, "Security Turnstile").challenges).toHaveLength(3);
    expect(room(b, "Security Turnstile").challenges[2]?.thresholds[0]?.effects).toEqual([{ type: "TakeGoodStuff", who: "one", count: 1 }]);
  });

  it("remove_threshold: takes a line off, and its challenge when that was its last", () => {
    const r = one("op: remove_threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1");
    expect(room(r, "Security Turnstile").challenges).toEqual([baseRoom("Security Turnstile").challenges[1]]);
  });

  it("flee: replaces the Flee line, or removes it", () => {
    const a = one('op: flee\n    card: Security Turnstile\n    text: "One player gets Bad Stuff."');
    expect(room(a, "Security Turnstile").flee).toMatchObject({ text: "One player gets Bad Stuff.", effects: [{ type: "DealBadStuff", who: "one", count: 1 }] });
    const b = one("op: flee\n    card: Security Turnstile\n    remove: true");
    expect(room(b, "Security Turnstile").flee).toMatchObject({ text: "Leave empty-handed.", effects: [] });
  });

  it("scale_thresholds: scales every threshold of one tier by the stated rounding", () => {
    for (const rounding of ["nearest", "up", "down"] as const) {
      const r = one(`op: scale_thresholds\n    tier: 1\n    factor: 0.7\n    rounding: ${rounding}`);
      for (const face of CARD_CONTENT.rooms) {
        const after = room(r, face.name);
        face.challenges.forEach((ch, i) =>
          ch.thresholds.forEach((t, j) => {
            const got = after.challenges[i]?.thresholds[j]?.requires;
            const want = face.tier === 1
              ? { oomph: scaled(t.requires.oomph, 7, 10, rounding, 1), scramble: scaled(t.requires.scramble, 7, 10, rounding, 1) }
              : t.requires;
            expect(got).toEqual(want);
          }),
        );
      }
    }
  });

  it("scale_thresholds: can be narrowed to stairwells, and reaches the roof", () => {
    const r = one("op: scale_thresholds\n    tier: 1\n    kind: stairwell\n    factor: 0.5\n    rounding: up");
    expect(room(r, "Security Turnstile")).toEqual(baseRoom("Security Turnstile"));
    expect(room(r, "The Sentry Drone").challenges[0]?.thresholds[0]?.requires.oomph).toBe(4);
    const roofName = CARD_CONTENT.rooms.find((x) => x.tier === null)?.name ?? "";
    const roof = one("op: scale_thresholds\n    tier: roof\n    factor: 2\n    rounding: down");
    expect(room(roof, roofName)).not.toEqual(baseRoom(roofName));
  });

  it("scaled rounds in whole numbers", () => {
    expect(scaled(5, 12, 10, "up", 1)).toBe(6);
    expect(scaled(5, 12, 10, "down", 1)).toBe(6);
    expect(scaled(5, 5, 10, "nearest", 1)).toBe(3);
    expect(scaled(5, 5, 10, "down", 1)).toBe(2);
    expect(scaled(5, 5, 10, "up", 1)).toBe(3);
    expect(scaled(1, 1, 10, "down", 1)).toBe(1);
    expect(scaled(1, 1, 10, "down", 0)).toBe(0);
    expect(scaled(0, 3, 1, "up", 1)).toBe(0);
  });

  it("remove: takes a card out of the list", () => {
    const r = one("op: remove\n    card: Pocket Dynamo");
    expect(card(r, "Pocket Dynamo")).toBeUndefined();
    expect(r.content.cards).toHaveLength(CARD_CONTENT.cards.length - 1);
  });

  it("add: puts a card in, as a proposal", () => {
    const r = one("op: add\n    name: Pry Bar\n    kind: good_stuff\n    rarity: Fine\n    count: 5\n    cost: 0\n    oomph: 3");
    expect(card(r, "Pry Bar")).toMatchObject({ kind: "good_stuff", count: 5, oomph: 3, set: "proposed", text: "" });
  });

  it("overrides apply top to bottom", () => {
    const r = resolve(overlay(
      `  - op: scale_thresholds\n    tier: 1\n    factor: 2\n    rounding: down\n${TAG}\n` +
      `  - op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    value: 3\n${TAG}\n    why: After the scale.\n`,
    ));
    expect(room(r, "Security Turnstile").challenges[0]?.thresholds[0]?.requires.scramble).toBe(3);
    expect(room(r, "Security Turnstile").challenges[1]?.thresholds[0]?.requires.oomph).toBe(10);
    expect(r.overrides[1]?.why).toBe("After the scale.");
  });
});

describe("errors", () => {
  const bad = (entry: string, message: RegExp) => {
    expect(() => one(entry)).toThrow(message);
  };

  it("a base revision that is not this checkout's", () => {
    expect(() => resolve(overlay("").replace(`cards: ${CARDS_VERSION}`, "cards: C1"))).toThrow(/written against cards C1/);
    expect(() => resolve(overlay(""), { baseRulesVersion: "R999" })).toThrow(/written against rules/);
  });

  it("a header that is incomplete, mis-set or misnamed", () => {
    expect(() => resolve(overlay("").replace("title: A test rule set\n", ""))).toThrow(/missing "title"/);
    expect(() => resolve(overlay("").replace("status: proposed", "status: official"))).toThrow(/"status" must be proposed/);
    expect(() => resolve(overlay("").replace("id: t", "id: Bad Id"))).toThrow(/"id" must be/);
    expect(() => resolve(overlay(""), { expectedId: "other" })).toThrow(/does not match the file name/);
    expect(() => resolve(overlay("").replace("base: {", "base: R46 #{"))).toThrow(/"base" must read/);
    expect(() => resolve(`${HEAD}\ncards: []\n`)).toThrow(/missing "rules"/);
    expect(() => resolve(`${HEAD}\nrules: {}\n`)).toThrow(/missing "cards"/);
    expect(() => resolve(`${HEAD}\nrules: {}\ncards: []\nextra: 1\n`)).toThrow(/unknown top-level key "extra"/);
    expect(() => resolve(`${HEAD}\nrules: {}\nrules: {}\ncards: []\n`)).toThrow(/appears twice/);
    expect(() => resolve(overlay("", "rules: yes"))).toThrow(/indented block/);
  });

  it("an override with no tag, no source or an unknown op", () => {
    const entry = "  - op: set\n    card: Shove\n    cost: 2\n";
    expect(() => resolve(overlay(`${entry}    source: "#361"`))).toThrow(/set: proposed/);
    expect(() => resolve(overlay(`${entry}    set: official\n    source: "#361"`))).toThrow(/set: proposed/);
    expect(() => resolve(overlay(`${entry}    set: proposed`))).toThrow(/names its "source"/);
    /* An unquoted # starts a YAML comment, so the source reads as empty. */
    expect(() => resolve(overlay(`${entry}    set: proposed\n    source: #361`))).toThrow(/must be quoted/);
    bad("op: rewrite\n    card: Shove", /"op" must be one of/);
    bad("op: set\n    card: Shove\n    cost: 2\n    colour: red", /unknown key "colour"/);
  });

  it("an unknown card name", () => {
    bad("op: set\n    card: Shuv\n    cost: 2", /unknown card name "Shuv"/);
    bad("op: remove\n    card: Pry Bar", /unknown card name "Pry Bar"/);
    bad("op: flee\n    card: Nowhere\n    remove: true", /unknown card name/);
  });

  it("a wrong index", () => {
    bad("op: threshold\n    card: Security Turnstile\n    challenge: 3\n    threshold: 1\n    value: 4", /no challenge 3/);
    bad("op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 2\n    value: 4", /no threshold 2/);
    bad("op: threshold\n    card: Security Turnstile\n    challenge: 0\n    threshold: 1\n    value: 4", /"challenge" must be a whole number of at least 1/);
    bad("op: remove_threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 5", /no threshold 5/);
    bad('op: add_threshold\n    card: Security Turnstile\n    challenge: 4\n    stat: Oomph\n    value: 1\n    outcome: "Ascend."', /a new one is challenge 3/);
    bad('op: add_threshold\n    card: Security Turnstile\n    challenge: 1\n    at: 3\n    stat: Oomph\n    value: 1\n    outcome: "Ascend."', /past the end/);
  });

  it("text the card grammar cannot read", () => {
    bad('op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    outcome: "Gray does a little dance."', /cannot read.*Security Turnstile line 1\.1.*little dance/);
    bad('op: flee\n    card: Security Turnstile\n    text: "Both players lose a turn."', /cannot read.*Security Turnstile Flee/);
    bad('op: add_threshold\n    card: Security Turnstile\n    challenge: 1\n    stat: Oomph\n    value: 9\n    outcome: "Everyone exhausts 1."', /cannot read|does not build/);
  });

  it("a value of the wrong kind", () => {
    bad("op: set\n    card: Shove", /nothing to set/);
    bad("op: set\n    card: Shove\n    cost: -1", /"cost" must be a whole number/);
    bad("op: set\n    card: Shove\n    count: 0", /"count" must be a whole number of at least 1/);
    bad("op: set\n    card: Shove\n    rarity: Epic", /"rarity" must be one of/);
    bad("op: set\n    card: Security Turnstile\n    cost: 1", /only its count can be set/);
    bad("op: threshold\n    card: Shove\n    challenge: 1\n    threshold: 1\n    value: 4", /not a room or a stairwell/);
    bad("op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1", /nothing to change/);
    bad("op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    stat: Luck\n    value: 2", /"stat" must be Oomph or Scramble/);
    bad("op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    value: 2\n    stats: { Oomph: 1 }", /not both/);
    bad("op: threshold\n    card: Security Turnstile\n    challenge: 1\n    threshold: 1\n    stats: { Luck: 1 }", /unknown stat "Luck"/);
    bad('op: add_threshold\n    card: Security Turnstile\n    challenge: 1\n    outcome: "Ascend."', /needs "stat" and "value"/);
    bad("op: flee\n    card: Security Turnstile\n    text: \"Both players Exhaust 1.\"\n    remove: true", /not both/);
    bad("op: flee\n    card: Security Turnstile", /"text" must be non-empty text/);
  });

  it("a threshold that asks for both stats cannot be given a bare value", () => {
    const both = CARD_CONTENT.rooms.find((r) => r.challenges[0]?.thresholds[0] && r.challenges[0].thresholds[0].requires.oomph > 0 && r.challenges[0].thresholds[0].requires.scramble > 0);
    expect(both).toBeDefined();
    bad(`op: threshold\n    card: ${both?.name ?? ""}\n    challenge: 1\n    threshold: 1\n    value: 2`, /asks for both stats/);
  });

  it("a scale with no stated rounding, a bad factor or an empty tier", () => {
    bad("op: scale_thresholds\n    tier: 1\n    factor: 0.8", /"rounding" must be stated/);
    bad("op: scale_thresholds\n    tier: 1\n    factor: big\n    rounding: up", /"factor" must be a positive decimal/);
    bad("op: scale_thresholds\n    tier: 1\n    factor: 0\n    rounding: up", /above 0/);
    bad("op: scale_thresholds\n    tier: 9\n    factor: 2\n    rounding: up", /"tier" must be/);
    bad("op: scale_thresholds\n    tier: roof\n    kind: room\n    factor: 2\n    rounding: up", /no room card has tier roof/);
    bad("op: scale_thresholds\n    tier: 1\n    kind: door\n    factor: 2\n    rounding: up", /"kind" must be/);
  });

  it("a removal the game cannot be built without", () => {
    bad("op: remove_threshold\n    card: Tunnel of Rubble\n    challenge: 1\n    threshold: 1", /only threshold/);
    bad("op: remove\n    card: The Sentry Drone", /tier 1 is left with no stairwell/);
    const roofName = CARD_CONTENT.rooms.find((x) => x.tier === null)?.name ?? "";
    bad(`op: remove\n    card: ${roofName}`, /does not build/);
  });

  it("an added card that is already there, of no kind, or whose text nothing implements", () => {
    bad("op: add\n    name: Shove\n    kind: player", /already in the list/);
    bad("op: add\n    name: New Thing\n    kind: gadget", /"kind" must be/);
    bad('op: add\n    name: New Thing\n    kind: good_stuff\n    text: "Play: win the game."', /no behaviour under that name/);
    bad("op: add\n    name: New Thing\n    kind: good_stuff\n    colour: red", /unknown key "colour"/);
  });
});
