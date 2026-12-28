import { describe, expect, it } from "vitest";
import { DEFAULT_RULES, RULE_KEYS, RULE_VALUES, UnknownRuleError, type RuleOptions } from "@domain/rules";
import { PROPOSED_MARK, ruleSetDifferences, ruleSetText, type RuleSetFacts } from "./rulesText";

const facts = (rules: Partial<RuleOptions>, overrides: RuleSetFacts["overrides"] = []): RuleSetFacts => ({
  id: "x",
  title: "A test rule set",
  hash: "abc123",
  base: { rules: "R46", cards: "C71" },
  rules,
  overrides,
});

const sentences = (rules: Partial<RuleOptions>): string =>
  ruleSetDifferences(facts(rules))
    .rules.map((d) => d.text)
    .join("\n");

/** The options that are only read under another one, with the option that turns them on. */
const READ_UNDER: Partial<Record<keyof RuleOptions, Partial<RuleOptions>>> = {
  stairwellChoice: { stairwell: "chosen" },
  stairwellAfterCleared: { stairwell: "chosen" },
  stairwellRelentless: { stairwell: "chosen" },
  stairwellStand: { stairwellFlee: "forbidden" },
  roofFlee: { stairwellFlee: "forbidden" },
  lastStandExhaust: { lastStand: "deckEmpty" },
  lastStandReturns: { lastStand: "deckEmpty" },
  lastStandExitCost: { lastStand: "deckEmpty" },
  downShare: { down: "outForFloor" },
};

describe("ruleSetDifferences", () => {
  it("says nothing for the rulebook's own rules", () => {
    expect(ruleSetDifferences(facts({})).rules).toEqual([]);
    expect(ruleSetDifferences(facts(DEFAULT_RULES)).rules).toEqual([]);
  });

  it("changes the text for every value of every option, so no switch is played unannounced", () => {
    for (const key of RULE_KEYS) {
      const under = READ_UNDER[key] ?? {};
      const base = sentences(under);
      const allowed = RULE_VALUES[key];
      const others: unknown[] = Array.isArray(allowed)
        ? (allowed as readonly unknown[]).filter((v) => v !== DEFAULT_RULES[key])
        : [(DEFAULT_RULES[key] as number) + 1];
      for (const value of others) {
        const text = sentences({ ...under, [key]: value } as Partial<RuleOptions>);
        expect(text, `${key}: ${String(value)}`).not.toBe(base);
      }
    }
  });

  it("writes an option read under another one even at its default", () => {
    const text = sentences({ stairwell: "chosen" });
    expect(text).toContain("Before revealing rooms, the team may go to the set-aside Stairwell instead.");
    expect(text).toContain("You may go to the Stairwell on any turn");
    expect(text).toContain("A Fled `Relentless` Stairwell is set aside again");
  });

  it("names the rulebook's number beside a changed one", () => {
    expect(sentences({ handSize: 6 })).toBe("Each player draws until they hold 6 (the rulebook says 5).");
  });

  it("refuses an option or a value the engine does not have", () => {
    expect(() => ruleSetDifferences(facts({ nonsense: 1 } as never))).toThrow(UnknownRuleError);
    expect(() => ruleSetDifferences(facts({ stairwell: "sideways" } as never))).toThrow(UnknownRuleError);
  });

  it("drops a line that restates a number an override left alone", () => {
    const { cards } = ruleSetDifferences(
      facts({}, [{ op: "set", target: "Cutting Torch", source: "#361", why: null, changes: ["cost: 2 -> 1", "oomph: 8 -> 8"] }]),
    );
    expect(cards[0]?.changes).toEqual(["cost: 2 -> 1"]);
  });
});

describe("ruleSetText", () => {
  it("opens with the proposal mark and says so when nothing differs", () => {
    const lines = ruleSetText(facts({}));
    expect(lines[0]).toBe(PROPOSED_MARK);
    expect(lines).toContain("RULES: no change. Every rule is the rulebook's.");
    expect(lines).toContain("CARDS: no change. Every card is as cards.yaml prints it.");
  });

  it("numbers each rule with the rulebook section it replaces, and each card as before -> after", () => {
    const lines = ruleSetText(
      facts({ down: "outForFloor" }, [
        { op: "remove", target: "Pocket Dynamo", source: "#361", why: null, changes: ["x3 -> (removed)"] },
      ]),
    );
    expect(lines.some((l) => l.startsWith("  1. [Winning and losing] One character going Down does not lose the game."))).toBe(true);
    expect(lines).toContain("  1. Pocket Dynamo (removed from the card list; source #361): x3 -> (removed)");
  });
});
