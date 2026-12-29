import { describe, expect, it } from "vitest";
import { above, compareSummaries, comparisonMarkdown, delta, DEFAULT_TARGETS } from "./compareSummaries";
import type { LabRun, TurnRow } from "./runOne";
import { batchStats, finishedOnly, pickRunsToSave, quantile, spread, wilson, type Summary } from "./stats";

const turn = (floor: number, result: TurnRow["result"], red = 1, gray = 1): TurnRow => ({
  turn: 0,
  floor,
  room: "Room",
  kind: "room",
  result,
  out: [],
  red: Array.from({ length: red }, () => "A"),
  gray: Array.from({ length: gray }, () => "B"),
  pool: [0, 0],
  need: [],
  met: 0,
});

const run = (seed: number, outcome: LabRun["outcome"], floor: number, rows: readonly TurnRow[], stopped: LabRun["stopped"] = "GameOver"): LabRun => ({
  seed,
  outcome,
  stopped,
  rejection: null,
  floor,
  turns: rows.length,
  commands: rows.length * 5,
  ms: 0,
  turnRows: rows,
  feel: null,
});

describe("Held turns and a Down character sitting out", () => {
  const out = (row: TurnRow): TurnRow => ({ ...row, out: ["Gray"] });

  it("counts a Held turn as a turn the room won, and says how many there were", () => {
    const stats = batchStats([run(1, "Defeat", 1, [turn(1, "Clear"), turn(1, "Held"), turn(1, "Held"), turn(1, "Flee")])]);
    expect(stats.heldTurns).toBe(2);
    expect(stats.fleeShare).toMatchObject({ k: 3, n: 4 });
    // Clear -> Held, then Held -> Held and Held -> Flee: the chain reads through a Held turn.
    expect(stats.fleeAfterClear).toMatchObject({ k: 1, n: 1 });
    expect(stats.fleeAfterFlee).toMatchObject({ k: 2, n: 2 });
  });

  it("reports both-acted again over the turns both were standing for", () => {
    const stats = batchStats([
      run(1, "Defeat", 1, [turn(1, "Clear"), turn(1, "Clear", 1, 0), out(turn(1, "Clear", 1, 0)), out(turn(1, "Flee", 1, 0))]),
    ]);
    expect(stats.sittingOutTurns).toBe(2);
    expect(stats.bothActed).toMatchObject({ k: 1, n: 4 });
    expect(stats.bothActedStanding).toMatchObject({ k: 1, n: 2 });
  });

  it("is the same as both-acted under the rulebook's rules", () => {
    const stats = batchStats([run(1, "Defeat", 1, [turn(1, "Clear"), turn(1, "Flee", 1, 0)])]);
    expect(stats.heldTurns).toBe(0);
    expect(stats.sittingOutTurns).toBe(0);
    expect(stats.bothActedStanding).toEqual(stats.bothActed);
  });
});

describe("wilson", () => {
  it("matches the published interval for 5 of 10 and 81 of 263", () => {
    const half = wilson(5, 10);
    expect(half.p).toBe(0.5);
    expect(half.lo).toBeCloseTo(0.2366, 4);
    expect(half.hi).toBeCloseTo(0.7634, 4);
    const w = wilson(81, 263);
    expect(w.lo).toBeCloseTo(0.2553, 4);
    expect(w.hi).toBeCloseTo(0.3662, 4);
  });

  it("stays inside 0 and 1 at the ends, and has nothing to say about no trials", () => {
    expect(wilson(0, 500)).toMatchObject({ p: 0, lo: 0 });
    expect(wilson(0, 500).hi).toBeCloseTo(0.00762, 4);
    expect(wilson(40, 40)).toMatchObject({ p: 1, hi: 1 });
    expect(wilson(40, 40).lo).toBeCloseTo(0.9124, 4);
    expect(wilson(0, 0)).toEqual({ k: 0, n: 0, p: null, lo: null, hi: null });
  });
});

describe("quantiles", () => {
  it("interpolates between ranks", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2);
    expect(quantile([7], 0.9)).toBe(7);
    expect(quantile([], 0.5)).toBeNull();
  });

  it("spread sorts first", () => {
    expect(spread([5, 1, 3])).toEqual({ n: 3, mean: 3, min: 1, q25: 2, median: 3, q75: 4, max: 5 });
    expect(spread([]).mean).toBeNull();
  });
});

const RUNS: readonly LabRun[] = [
  /* Clear, Flee, Flee, Clear on floor 1, then a Flee on floor 2; Gray idle on two turns. */
  run(1, "Defeat", 2, [turn(1, "Clear"), turn(1, "Flee", 1, 0), turn(1, "Flee", 0, 0), turn(1, "Clear"), turn(2, "Flee")]),
  /* A win: Clear, Clear, then a turn that ended with neither, then Flee, Clear. */
  run(2, "Victory", 6, [turn(1, "Clear"), turn(2, "Clear"), turn(2, ""), turn(2, "Flee"), turn(2, "Clear")]),
  run(3, "Aborted", 1, [], "Rejected"),
  run(4, "Unfinished", 2, [turn(2, "Flee"), turn(2, "Flee"), turn(2, "Flee")], "Budget"),
];

describe("batchStats", () => {
  const s = batchStats(RUNS);

  it("counts wins over every run", () => {
    expect(s.runs).toBe(4);
    expect(s.winRate).toMatchObject({ k: 1, n: 4, p: 0.25 });
    expect(s.outcomes).toEqual({ Aborted: 1, Defeat: 1, Unfinished: 1, Victory: 1 });
    expect(s.stopped).toEqual({ Budget: 1, GameOver: 2, Rejected: 1 });
    expect(s.aborted).toBe(1);
    expect(s.unfinished).toBe(1);
  });

  it("builds the floor histogram and the Flee share per floor", () => {
    expect(s.floorReached).toEqual({ "1": 1, "2": 2, "6": 1 });
    expect(s.fleeByFloor).toEqual([
      { floor: 1, turns: 5, flees: 2, share: 0.4 },
      { floor: 2, turns: 7, flees: 5, share: 5 / 7 },
    ]);
    expect(s.fleeShare).toMatchObject({ k: 7, n: 12 });
  });

  it("conditions a Flee on the turn before it, inside one run", () => {
    /* Run 1: C>F, F>F, F>C, C>F. Run 2: C>C, then the empty turn breaks the chain, F>C. Run 4: F>F, F>F. */
    expect(s.fleeAfterFlee).toMatchObject({ k: 3, n: 5 });
    expect(s.fleeAfterClear).toMatchObject({ k: 2, n: 3 });
    expect(s.fleeChainRatio).toBeCloseTo(0.6 / (2 / 3), 10);
  });

  it("counts the turns both characters played a card", () => {
    expect(s.bothActed).toMatchObject({ k: 10, n: 12 });
  });

  it("summarises run length", () => {
    expect(s.turnsPerRun).toMatchObject({ n: 4, mean: 3.25, min: 0, median: 4, max: 5 });
  });

  it("can leave out runs that never reached GameOver", () => {
    const f = finishedOnly(RUNS);
    expect(f.runs).toBe(2);
    expect(f.fleeAfterFlee).toMatchObject({ k: 1, n: 3 });
    expect(f.fleeShare).toMatchObject({ k: 4, n: 9 });
  });

  it("has no ratio when nothing follows a Clear", () => {
    expect(batchStats([RUNS[3] as LabRun]).fleeChainRatio).toBeNull();
    expect(batchStats([]).winRate.p).toBeNull();
  });
});

describe("pickRunsToSave", () => {
  it("takes a win, a loss and a median-length run in turn", () => {
    expect(pickRunsToSave(RUNS, 3).map((r) => r.seed)).toEqual([2, 1, 4]);
    expect(pickRunsToSave(RUNS, 1).map((r) => r.seed)).toEqual([2]);
    expect(pickRunsToSave(RUNS, 99).map((r) => r.seed).sort()).toEqual([1, 2, 3, 4]);
    expect(pickRunsToSave([], 3)).toEqual([]);
  });
});

function summaryOf(id: string, runs: readonly LabRun[]): Summary {
  return {
    format: "nvu-lab-summary/1",
    ruleset: { id, hash: "abc123abc123", title: id, base: { rules: "R46", cards: "C71" }, cardListId: "x", rules: {}, overrides: 0 },
    player: { name: "novice", level: "2", policy: "novice" },
    commit: "deadbeef",
    seeds: { from: 10000, count: runs.length },
    ...batchStats(runs),
    finishedOnly: finishedOnly(runs),
    feel: null,
    feelMeter: "none",
    timing: { msTotal: 0, msPerRun: 0, jobs: 1 },
  };
}

describe("compare", () => {
  const losing = Array.from({ length: 100 }, (_, i) => run(i, "Defeat", 2, [turn(1, "Flee", 1, 0), turn(1, "Flee", 1, 0), turn(1, "Clear"), turn(1, "Clear")]));
  const narrow = Array.from({ length: 100 }, (_, i) => run(i, i < 56 ? "Victory" : "Defeat", 6, [turn(1, "Clear"), turn(1, "Flee"), turn(1, "Clear"), turn(1, "Flee"), turn(1, "Clear")]));
  const strong = Array.from({ length: 100 }, (_, i) => run(i, i < 80 ? "Victory" : "Defeat", 6, [turn(1, "Clear"), turn(1, "Clear"), turn(1, "Flee"), turn(1, "Clear")]));

  it("grades a proportion against a mark by its interval", () => {
    expect(above(wilson(80, 100), 0.5)).toBe("confirmed");
    expect(above(wilson(56, 100), 0.5)).toBe("indicated");
    expect(above(wilson(50, 100), 0.5)).toBe("not met");
    expect(above(wilson(0, 0), 0.5)).toBe("no data");
  });

  it("gives a difference with an interval, and says when it holds 0", () => {
    const d = delta(wilson(80, 100), wilson(0, 100));
    expect(d.diff).toBeCloseTo(0.8, 10);
    expect(d.clear).toBe(true);
    expect(d.lo).toBeGreaterThan(0.6);
    const small = delta(wilson(52, 100), wilson(50, 100));
    expect(small.clear).toBe(false);
    expect(delta(wilson(1, 2), wilson(0, 0)).diff).toBeNull();
  });

  it("marks each target for each summary, with the pass marks as parameters", () => {
    const c = compareSummaries([summaryOf("baseline", losing), summaryOf("a", narrow), summaryOf("b", strong)]);
    expect(c.rows.map((r) => r.label)).toEqual(["before", "after 1", "after 2"]);
    expect(c.rows.map((r) => r.targets.winRate)).toEqual(["not met", "indicated", "confirmed"]);
    /* losing: P(F|F) 1/2 against P(F|C) 0, a chain. narrow: never F after F. strong: the same. */
    expect(c.rows.map((r) => r.targets.fleeChain)).toEqual(["not met", "met", "met"]);
    expect(c.rows.map((r) => r.targets.bothActed)).toEqual(["not met", "confirmed", "confirmed"]);
    expect(c.rows.map((r) => r.targets.all)).toEqual([false, true, true]);
    expect(c.rows[0]?.winRateDelta).toBeNull();
    expect(c.rows[2]?.winRateDelta?.clear).toBe(true);

    const strict = compareSummaries([summaryOf("a", narrow)], { ...DEFAULT_TARGETS, bothActed: 1, winRate: 0.6 });
    expect(strict.rows[0]?.targets).toMatchObject({ winRate: "not met", bothActed: "not met", all: false });
  });

  it("reads the chain ratio against its mark", () => {
    const chained = Array.from({ length: 20 }, (_, i) => run(i, "Defeat", 1, [turn(1, "Clear"), turn(1, "Flee"), turn(1, "Flee"), turn(1, "Clear"), turn(1, "Clear")]));
    /* P(F|F) = 1/2, P(F|C) = 1/2: ratio 1. */
    expect(compareSummaries([summaryOf("x", chained)]).rows[0]).toMatchObject({ fleeChainRatio: 1, targets: { fleeChain: "met" } });
    expect(compareSummaries([summaryOf("x", chained)], { ...DEFAULT_TARGETS, chainRatio: 0.9 }).rows[0]?.targets.fleeChain).toBe("not met");
    expect(compareSummaries([summaryOf("x", [])]).rows[0]?.targets.fleeChain).toBe("no data");
  });

  it("prints a markdown table with one line per summary", () => {
    const md = comparisonMarkdown(compareSummaries([summaryOf("baseline", losing), summaryOf("b", strong)]));
    expect(md).toContain("| before | baseline @abc123abc123 | novice:2 | 100 | 0.0% [0.0%, 3.7%] (0/100) |");
    expect(md).toContain("| after | b @abc123abc123 | novice:2 | 100 | 80.0% [71.1%, 86.7%] (80/100) | +80.0 pt");
    expect(md).toContain("| after | b @abc123abc123 | confirmed | met | confirmed | yes |");
    expect(md).toContain("the designer sets them");
  });
});
