import { describe, expect, it } from "vitest";
import { searchSlack, slackOf, stateKey, type SlackEngine } from "./slack";

describe("slackOf", () => {
  it("is what the tightest stat has to spare when a threshold is met", () => {
    expect(slackOf({ oomph: 6, scramble: 0 }, [{ oomph: 5, scramble: 0 }])).toBe(1);
    expect(slackOf({ oomph: 12, scramble: 10 }, [{ oomph: 10, scramble: 10 }])).toBe(0);
  });

  it("is minus the shortfall when none is, taking the nearest threshold", () => {
    expect(slackOf({ oomph: 10, scramble: 9 }, [{ oomph: 10, scramble: 10 }, { oomph: 18, scramble: 0 }])).toBe(-1);
  });

  it("takes the best threshold, and is null for a room that asks for nothing", () => {
    expect(slackOf({ oomph: 4, scramble: 4 }, [{ oomph: 0, scramble: 9 }, { oomph: 3, scramble: 0 }])).toBe(1);
    expect(slackOf({ oomph: 4, scramble: 4 }, [])).toBeNull();
  });
});

/** A toy turn: a hand of numbers, each playable once for that much Oomph; "end" is never taken. */
interface Toy {
  readonly hand: readonly number[];
  readonly oomph: number;
}

const toy = (need: number, counter = { calls: 0 }): SlackEngine<Toy, number | "end"> => ({
  legal: (s) => [...s.hand.keys(), "end"],
  apply: (s, c) => {
    counter.calls += 1;
    if (c === "end") throw new Error("the search must never end the Play phase");
    return { hand: s.hand.filter((_, i) => i !== c), oomph: s.oomph + (s.hand[c] ?? 0) };
  },
  inPlay: () => true,
  resting: () => true,
  pool: (s) => ({ oomph: s.oomph, scramble: 0 }),
  thresholds: () => [{ oomph: need, scramble: 0 }],
  endsPlay: (c) => c === "end",
  key: (s) => `${[...s.hand].sort().join(",")}|${String(s.oomph)}`,
});

describe("searchSlack", () => {
  const start: Toy = { hand: [1, 2, 3], oomph: 0 };

  it("finds the best any line of play can do, exactly, when it sees every line", () => {
    expect(searchSlack(start, toy(6), 1000)).toEqual({ best: 0, exact: true });
    expect(searchSlack(start, toy(9), 1000)).toEqual({ best: -3, exact: true });
    expect(searchSlack(start, toy(5), 1000)).toEqual({ best: 1, exact: true });
  });

  it("stops as soon as a line is comfortable, and says the answer is 'at least'", () => {
    const counter = { calls: 0 };
    const found = searchSlack(start, toy(1, counter), 1000);
    expect(found?.exact).toBe(false);
    expect(found?.best).toBeGreaterThanOrEqual(2);
    expect(counter.calls).toBeLessThan(8);
  });

  it("gives a lower bound when it runs out of calls", () => {
    const found = searchSlack(start, toy(9), 2);
    expect(found?.exact).toBe(false);
    expect(found?.best).toBeLessThanOrEqual(-3);
  });

  it("does not visit the same state twice", () => {
    const counter = { calls: 0 };
    searchSlack(start, toy(99, counter), 1000);
    // 8 subsets of three cards, 12 plays between them.
    expect(counter.calls).toBe(12);
  });
});

describe("stateKey", () => {
  it("writes cards as ids and leaves out what a Play phase cannot change", () => {
    const card = { id: "Charge#1", name: "Charge", text: "long text" };
    const key = stateKey({ seed: 7, Red: { hand: [card] }, roomSupply: [{ id: "r#1", name: "r" }], floorDeck: [1], turn: 2 });
    expect(key).toBe('{"Red":{"hand":["Charge#1"]},"turn":2}');
  });
});
