import { describe, expect, it } from "vitest";

import { readRulebook } from "../../../tools/rulebook-blocks.mjs";
import source from "../../../rulebook.md?raw";
import { CARD_CONTENT } from "./index";
import { KEYWORDS, keywordsOn, readKeywords } from "./keywords";
import { SHORT_MEANINGS } from "./shortMeanings";

const listed = [...KEYWORDS.card, ...KEYWORDS.room.values()];
const names = (item: Parameters<typeof keywordsOn>[0]) => keywordsOn(item).map((k) => k.name);
const says = (text: string) => names({ text });

describe("reading the rulebook", () => {
  it("finds every entry of both lists", () => {
    const lists = source.slice(source.indexOf("### Keywords"), source.indexOf("### Leveling Up"));
    const entries = lists.split("\n").filter((l) => l.startsWith("- `"));
    expect(entries.length).toBeGreaterThan(20);
    expect(listed).toHaveLength(entries.length);
    expect(new Set(listed.map((k) => k.id)).size).toBe(listed.length);
  });

  it("follows an entry that only points to a section, to the paragraph that says what to do", () => {
    const section = [
      { type: "h", level: 3, text: "Keywords" },
      { type: "list", ordered: false, items: ["`Vault`: see *Vaulting*."] },
      { type: "h", level: 3, text: "Vaulting" },
      { type: "p", text: "Walls are high." },
      { type: "p", text: "When you Vault, draw a card." },
    ] as const;
    expect(readKeywords(section).card[0]?.meaning).toBe("When you Vault, draw a card.");
    for (const k of listed) expect(k.meaning, k.name).not.toMatch(/^see /i);
  });

  it("takes an edit to the rulebook with no other change", () => {
    const edited = source
      .replace("- `Cap`: At most **3** cards", "- `Cap`: At most **4** cards")
      .replace("- `Dim`:", "- `Slippery`: Hold on tight.\n- `Dim`:");
    const { room } = readKeywords(readRulebook(edited).blocks);
    expect(room.get("Cap")?.meaning).toMatch(/^At most \*\*4\*\* cards/);
    expect(room.get("Slippery")?.meaning).toBe("Hold on tight.");
  });
});

describe("a shorter wording", () => {
  const level = (rules: string) =>
    readKeywords(readRulebook(rules).blocks).card.find((k) => k.name === "Level Up")?.meaning;
  const { short, sumsUp } = SHORT_MEANINGS["Level Up"] ?? { short: "", sumsUp: "" };
  const rulebook = (says: string) =>
    `Rules version: R0\n### Keywords\n- \`Level Up\`: see *Leveling Up*.\n### Leveling Up\n${says}\n`;

  it("stands in for the rulebook text it sums up", () => {
    expect(level(rulebook(sumsUp))).toBe(short);
    for (const s of Object.values(SHORT_MEANINGS)) expect(s.short.length).toBeLessThan(s.sumsUp.length);
  });

  it("gives way to the rulebook once that text changes", () => {
    const changed = sumsUp.replace("**3**", "**4**");
    expect(changed).not.toBe(sumsUp);
    expect(level(rulebook(changed))).toBe(changed);
  });
});

describe("finding the keywords on a card", () => {
  it("knows the forms cards print them in", () => {
    expect(says("Gray Levels Up.")).toEqual(["Level Up"]);
    expect(says("Red gets Good Stuff.")).toEqual(["Get Good Stuff"]);
    expect(says("Both players get Bad Stuff.")).toEqual(["Get Bad Stuff"]);
    expect(says("Cards played here are Exhausted at Cleanup.")).toEqual(["Exhaust X"]);
    expect(says("The player who played the least Scramble this turn Exhausts 3.")).toEqual(["Exhaust X"]);
    expect(says("Cards paid here are Scrapped, not discarded.")).toEqual(["Scrap"]);
    expect(says("Discard 2 cards from your hand.")).toEqual(["Discard X cards from your hand"]);
    expect(says("Gray may draw a card.")).toEqual(["you may draw X cards"]);
  });

  it("tells a longer keyword from the shorter one inside it", () => {
    expect(says("Exhaust 1 from the top of your deck.")).toEqual(["Exhaust X cards from your deck"]);
    expect(says("Exhaust 1 card from the top of your deck.")).toEqual(["Exhaust X cards from your deck"]);
    expect(says("Exhaust 1.")).toEqual(["Exhaust X"]);
  });

  it("adds a keyword that another one's entry is written with", () => {
    expect(says("Both players may Scrap a card from their hand or discard pile.")).toEqual([
      "may Scrap a card from your hand or discard pile",
      "Scrap",
    ]);
    expect(says("Both players get 2 Good Stuff.")).toEqual(["Get X Good Stuff", "Get Good Stuff"]);
  });

  it("does not take an ordinary word for a keyword", () => {
    expect(says("At the end of the Play phase, draw 2 cards.")).toEqual([]);
    expect(says("+5 Oomph for each Bad Stuff in players' hands.")).toEqual([]);
  });

  it("lists them in the order the card prints them", () => {
    expect(says("Holding: -2 Scramble. Play: Exhaust 2. Scrap this card.")).toEqual([
      "Holding",
      "Play",
      "Exhaust X",
      "Scrap",
    ]);
  });

  it("puts a room's own keywords ahead of its outcomes' and its Flee line's", () => {
    const room = CARD_CONTENT.rooms.find((r) => r.keywords.length > 0 && r.challenges.length > 0);
    if (!room) throw new Error("no room prints a keyword");
    expect(names(room).slice(0, room.keywords.length)).toEqual(room.keywords);
    expect(names(room).length).toBeGreaterThan(room.keywords.length);
  });
});

/* What a room prints ahead of any "(" is its keywords and nothing else. Read from
 * the text, not from the parsed `keywords`, so a keyword nobody has defined fails here. */
it("has a meaning for every keyword a room prints", () => {
  for (const room of CARD_CONTENT.rooms) {
    const words = room.text.replace(/\([^)]*\)/g, " ").match(/[A-Za-z]+/g) ?? [];
    expect(names(room), room.name).toEqual(expect.arrayContaining(words));
  }
});
