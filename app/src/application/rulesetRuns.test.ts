/* A run under a rule set: what its file records, and who may replay it. */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT, CARD_LIST_ID, RULES_VERSION } from "@content/index";
import { goToStairwell, stairwellsOnOffer } from "@domain/queries";
import { mismatchedField, mismatchSentence, rulesFieldOf, runData, type RunFile } from "./exportRun";
import { openRunFile, type ReplayRuleset } from "./replay";
import { createSession, loadSession } from "./session";

const WHEN = new Date(0);

/** A rule set that changes only rule options: today's cards, the Stairwell set aside. */
const CHOSEN: ReplayRuleset = {
  id: "chosen",
  hash: "aaaaaaaaaaaa",
  cardListId: CARD_LIST_ID,
  base: { rules: RULES_VERSION },
  rules: { stairwell: "chosen" },
  content: CARD_CONTENT,
};

/** A rule set that changes nothing. */
const BASELINE: ReplayRuleset = { ...CHOSEN, id: "baseline", hash: "bbbbbbbbbbbb", rules: {} };

const byId = (id: string) => [CHOSEN, BASELINE].find((r) => r.id === id);

/** A run under CHOSEN that goes straight to the set-aside Stairwell and ends Play there. */
function playedUnderChosen() {
  const session = createSession(10002, CHOSEN.content, { simplified: true, rules: { stairwell: "chosen" } });
  const [stairwell] = stairwellsOnOffer(session.getState().state);
  if (!stairwell) throw new Error("the Stairwell was not on offer on turn 1");
  session.getState().dispatch(goToStairwell(session.getState().state, stairwell));
  session.getState().dispatch({ type: "END_PLAY" });
  return session;
}

const fileOf = (ruleset: ReplayRuleset | null): RunFile =>
  JSON.parse(runData(playedUnderChosen().getState(), WHEN, undefined, ruleset).text) as RunFile;

describe("a run file under a rule set", () => {
  it("records the rule set's id, hash and options, and a rules field no plain reader matches", () => {
    const file = fileOf(CHOSEN);
    expect(file.ruleset).toEqual({ id: "chosen", hash: "aaaaaaaaaaaa", options: { stairwell: "chosen" } });
    expect(file.rules).toBe(`${RULES_VERSION}+aaaaaaaaaaaa`);
    expect(file.run?.ruleOptions).toEqual({ stairwell: "chosen" });
    expect(rulesFieldOf(BASELINE)).toBe(RULES_VERSION);
  });

  it("is written as it always was when there is no rule set", () => {
    const session = createSession(7, CARD_CONTENT);
    const file = JSON.parse(runData(session.getState(), WHEN).text) as RunFile;
    expect("ruleset" in file).toBe(false);
    expect(file.cards).toBe(CARD_LIST_ID);
    expect(file.rules).toBe(RULES_VERSION);
    expect("ruleOptions" in (file.run ?? {})).toBe(false);
  });
});

describe("mismatchedField with rule sets", () => {
  it("matches the same rule set, and refuses another or a changed one by hash", () => {
    const file = fileOf(CHOSEN);
    expect(mismatchedField(file, CHOSEN)).toBeNull();
    expect(mismatchedField(file, { ...CHOSEN, hash: "cccccccccccc" })).toBe("ruleset");
    expect(mismatchedField(file, BASELINE)).toBe("ruleset");
  });

  it("refuses a rule-set run with no rule set in hand, and a plain run under a rule set", () => {
    expect(mismatchedField(fileOf(CHOSEN))).toBe("ruleset");
    const plain = { cards: CARD_LIST_ID, rules: RULES_VERSION };
    expect(mismatchedField(plain, CHOSEN)).toBe("ruleset");
  });

  it("treats a rule set that changes nothing as the same game as none", () => {
    const plain = { cards: CARD_LIST_ID, rules: RULES_VERSION };
    expect(mismatchedField(plain, BASELINE)).toBeNull();
    const underBaseline = { ...plain, ruleset: { id: "baseline", hash: BASELINE.hash, options: {} } };
    expect(mismatchedField(underBaseline)).toBeNull();
  });

  it("still names cards or rules when no rule set is involved", () => {
    expect(mismatchedField({ cards: "other", rules: RULES_VERSION })).toBe("cards");
    expect(mismatchedField({ cards: CARD_LIST_ID, rules: "R0" })).toBe("rules");
  });

  it("says which rule set a refused run was recorded under", () => {
    expect(mismatchSentence("That run", fileOf(CHOSEN), "ruleset", BASELINE)).toBe(
      "That run was recorded under rule set chosen (hash aaaaaaaaaaaa); this is rule set baseline (hash bbbbbbbbbbbb). A run replays only under the rule set it was played under.",
    );
  });
});

describe("opening a run file recorded under a rule set", () => {
  it("replays it under that rule set and names it", () => {
    const session = playedUnderChosen();
    const opened = openRunFile(runData(session.getState(), WHEN, undefined, CHOSEN).text, CARD_CONTENT, byId);
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    expect(opened.rulesetId).toBe("chosen");
    const replay = opened.replay.getState();
    expect(replay.session.getState().state.rules.stairwell).toBe("chosen");
    replay.seek(replay.script.length);
    expect(replay.session.getState().state).toEqual(session.getState().state);
  });

  it("takes the rule options from the rule set when the run itself records none, as a lab run file does", () => {
    const session = playedUnderChosen();
    const file = JSON.parse(runData(session.getState(), WHEN, undefined, CHOSEN).text) as RunFile;
    if (!file.run) throw new Error("no run");
    const run = { seed: file.run.seed, simplified: file.run.simplified ?? false, commands: file.run.commands };
    const opened = openRunFile(JSON.stringify({ ...file, run }), CARD_CONTENT, byId);
    expect(opened.ok).toBe(true);
    const loaded = loadSession(run, CHOSEN.content, [], CHOSEN.rules);
    expect(loaded.getState().state).toEqual(session.getState().state);
  });

  it("refuses a rule set this reader does not have", () => {
    const opened = openRunFile(runData(playedUnderChosen().getState(), WHEN, undefined, CHOSEN).text, CARD_CONTENT);
    expect(opened).toEqual({
      ok: false,
      reason: "That run was recorded under rule set chosen (hash aaaaaaaaaaaa), which this table does not have.",
    });
  });

  it("refuses the same id resolved to something else", () => {
    const text = runData(playedUnderChosen().getState(), WHEN, undefined, { ...CHOSEN, hash: "dddddddddddd" }).text;
    const opened = openRunFile(text, CARD_CONTENT, byId);
    expect(opened.ok).toBe(false);
    if (!opened.ok) expect(opened.reason).toContain("recorded under rule set chosen (hash dddddddddddd); this is rule set chosen (hash aaaaaaaaaaaa)");
  });

  it("opens a plain run with no rule set as before", () => {
    const session = createSession(7, CARD_CONTENT);
    const opened = openRunFile(runData(session.getState(), WHEN).text, CARD_CONTENT, byId);
    expect(opened.ok && opened.rulesetId).toBe(null);
  });
});
