import { describe, expect, it } from "vitest";
import { aggregate, bandScore, floorScore, isClose, isFreeFlee, isHopelessFlee, isStretched, missed, pressureOf, renderReport, scoreOf, slackClass, streaks, transitions, valueOf } from "./aggregate";
import { BANDS, FEEL_LINES, OPEN_QUESTIONS } from "./lines";
import { measureRun } from "./measure";
import { discordantPairs, ranks, spearman } from "./rank";
import { bestWindow, floorWeighted, lateFloors, peakEnd } from "./stretch";
import { lettersRun, runSteps, turnSteps } from "./testkit";

const letters = (s: string) => measureRun(lettersRun(s));

describe("the Flee chain", () => {
  it("counts turn-to-turn transitions inside a run and never across runs", () => {
    expect(transitions([letters("CFFC"), letters("FC")])).toEqual({ fleeFlee: 1, fleeClear: 2, clearFlee: 1, clearClear: 0 });
  });

  it("reports P(Flee | prev Flee), P(Flee | prev Clear) and their difference, pooled over runs", () => {
    // After a Flee: F F C F F C -> 4 of 6 Fled. After a Clear: 2 of 5 Fled.
    const report = aggregate([letters("CFFFCC"), letters("CFFFCC")]);
    expect(valueOf(report, "pFleeAfterFlee")).toBeCloseTo(4 / 6);
    expect(valueOf(report, "pFleeAfterClear")).toBeCloseTo(2 / 4);
    expect(valueOf(report, "fleeLift")).toBeCloseTo(4 / 6 - 2 / 4);
    expect(valueOf(report, "longestFleeStreak")).toBe(3);
    expect(valueOf(report, "chainedFleeShare")).toBe(1);
    expect(scoreOf(report, "fleeChain")).toBeCloseTo(1 - 4 / 6);
  });

  it("scores a run whose every Flee is followed by a Clear at 1, and a run that only Flees at 0", () => {
    expect(scoreOf(aggregate([letters("CFCFCC")]), "fleeChain")).toBe(1);
    expect(scoreOf(aggregate([letters("CFFFF")]), "fleeChain")).toBe(0);
    // No Flee had a next turn: nothing to recover from.
    expect(scoreOf(aggregate([letters("CCCF")]), "fleeChain")).toBe(1);
    expect(valueOf(aggregate([letters("CCCF")]), "pFleeAfterFlee")).toBeNull();
  });

  it("leaves a run the rules did not end out of the 'runs that ended' rate", () => {
    const ended = measureRun(runSteps([{ turn: 1, result: "Fled" }, { turn: 2, result: "Cleared" }, { turn: 3, result: "Fled", outcome: "Defeat" }]));
    const report = aggregate([ended, letters("FFFFFFFF")]);
    expect(valueOf(report, "pFleeAfterFleeEnded")).toBe(0);
    expect(valueOf(report, "pFleeAfterFlee")).toBeCloseTo(7 / 8);
  });
});

describe("both act", () => {
  it("is the share of room-ending turns on which every character played a card", () => {
    const run = measureRun(
      runSteps([
        { turn: 1, red: 1, gray: 1, result: "Cleared" },
        { turn: 2, red: 2, result: "Cleared" },
        { turn: 3, red: 1, result: "Cleared" },
        { turn: 4, result: "Fled" },
      ]),
    );
    const report = aggregate([run]);
    expect(valueOf(report, "bothActShare")).toBe(0.25);
    expect(scoreOf(report, "bothAct")).toBe(0.25);
    expect(valueOf(report, "idleShare.Gray")).toBe(0.75);
    expect(valueOf(report, "idleShare.Red")).toBe(0.25);
    // Gray sat idle on turns 2, 3 and 4 running.
    expect(valueOf(report, "idleTwoRunning.Gray")).toBe(0.75);
    expect(valueOf(report, "idleTwoRunning.Red")).toBe(0);
    expect(valueOf(report, "noPlayShare")).toBe(0.25);
    expect(report.lines.find((l) => l.id === "bothAct")?.measures[0]?.inBand).toBe(false);
  });
});

describe("closeness", () => {
  const t = (over: Parameters<typeof runSteps>[0][number]) => {
    const turn = measureRun(runSteps([over])).turns[0];
    if (!turn) throw new Error("no turn");
    return turn;
  };
  const room = [{ oomph: 6, scramble: 0 }];

  it("calls a Clear close at 1 to spare and a Flee close within 2 after a card was played", () => {
    expect(isClose(t({ turn: 1, red: 1, result: "Cleared", pool: { oomph: 7, scramble: 0 }, thresholds: room }))).toBe(true);
    expect(isClose(t({ turn: 1, red: 1, result: "Cleared", pool: { oomph: 8, scramble: 0 }, thresholds: room }))).toBe(false);
    expect(isClose(t({ turn: 1, red: 1, result: "Fled", pool: { oomph: 4, scramble: 0 }, thresholds: room }))).toBe(true);
    expect(isClose(t({ turn: 1, red: 1, result: "Fled", pool: { oomph: 3, scramble: 0 }, thresholds: room }))).toBe(false);
    expect(isClose(t({ turn: 1, result: "Fled", pool: { oomph: 5, scramble: 0 }, thresholds: room }))).toBe(false);
  });

  it("sorts a searched turn by its slack", () => {
    const slack = (best: number, exact: boolean) => slackClass(t({ turn: 1, result: "Fled", slack: { best, exact } }));
    expect(slack(-3, true)).toBe("dead");
    expect(slack(-2, true)).toBe("nearMiss");
    expect(slack(0, true)).toBe("tight");
    expect(slack(1, true)).toBe("tight");
    expect(slack(2, false)).toBe("comfortable");
    // Cut short: classed on the best line found, a lower bound.
    expect(slack(1, false)).toBe("tight");
    expect(slack(-4, false)).toBe("dead");
    expect(slackClass(t({ turn: 1, result: "Fled" }))).toBeNull();
  });

  it("calls a Flee hopeless by the search when there is one, and by the played pool when there is not", () => {
    // Nothing played, but a search says a line was one short: not hopeless.
    expect(isHopelessFlee(t({ turn: 1, result: "Fled", slack: { best: -1, exact: true } }))).toBe(false);
    expect(isHopelessFlee(t({ turn: 1, result: "Fled", slack: { best: -5, exact: true } }))).toBe(true);
    expect(isHopelessFlee(t({ turn: 1, result: "Fled" }))).toBe(true);
    expect(isHopelessFlee(t({ turn: 1, red: 1, result: "Fled", pool: { oomph: 5, scramble: 0 }, thresholds: room }))).toBe(false);
    expect(isHopelessFlee(t({ turn: 1, red: 1, result: "Cleared" }))).toBe(false);
  });

  it("counts a tight turn as a scramble only when it was fought, and as a missed Clear when it was Fled", () => {
    const report = aggregate([
      measureRun(
        runSteps([
          { turn: 1, red: 1, result: "Cleared", slack: { best: 0, exact: true } },
          { turn: 2, result: "Fled", slack: { best: 0, exact: true } },
          { turn: 3, red: 1, result: "Fled", slack: { best: -1, exact: true } },
          { turn: 4, result: "Fled", slack: { best: -1, exact: true } },
        ]),
      ),
    ]);
    expect(valueOf(report, "scrambleShare")).toBe(0.5);
    expect(valueOf(report, "missedClearShare")).toBe(0.25);
    expect(valueOf(report, "noClearFoundShare")).toBe(0.5);
  });

  it("prefers the searched scramble share to the played-pool proxy in the line's score", () => {
    const searched = aggregate([
      measureRun(
        runSteps([
          { turn: 1, red: 1, gray: 1, result: "Cleared", slack: { best: 0, exact: true } },
          { turn: 2, red: 1, gray: 1, result: "Cleared", slack: { best: 2, exact: false } },
          { turn: 3, red: 1, gray: 1, result: "Cleared", slack: { best: 5, exact: false } },
          { turn: 4, red: 1, gray: 1, result: "Cleared", slack: { best: 1, exact: false } },
        ]),
      ),
    ]);
    // Two of the four were tight, one of those only as far as a cut-short search could tell.
    expect(valueOf(searched, "scrambleShare")).toBeCloseTo(2 / 4);
    expect(valueOf(searched, "comfortableShare")).toBeCloseTo(2 / 4);
    expect(valueOf(searched, "searchCutShare")).toBeCloseTo(1 / 4);
    expect(valueOf(searched, "noClearFoundShare")).toBe(0);
    expect(searched.lines[0]?.measures.find((m) => m.key === "closeShare")?.band).toBeNull();
    const unsearched = aggregate([letters("CCC")]);
    expect(valueOf(unsearched, "scrambleShare")).toBeNull();
    expect(unsearched.lines[0]?.measures.find((m) => m.key === "closeShare")?.band).toEqual(BANDS.closeShare);
  });
});

describe("stalls", () => {
  it("finds the free-Flee stall: Flees that cost nothing, three or more in a row", () => {
    const free = { turn: 0, result: "Fled" as const, after: [{ type: "STUFF_POOL_EMPTY", character: "Red", pool: "bad" as const }] };
    const run = measureRun(
      runSteps([
        { turn: 1, red: 1, gray: 1, result: "Cleared" },
        { ...free, turn: 2 },
        { ...free, turn: 3 },
        { ...free, turn: 4 },
        { ...free, turn: 5 },
        { turn: 6, red: 1, result: "Fled", after: [{ type: "CARD_EXHAUSTED", character: "Red" }] },
      ]),
    );
    expect(run.turns.map(isFreeFlee)).toEqual([false, true, true, true, true, false]);
    const report = aggregate([run]);
    expect(valueOf(report, "stallTurns")).toBe(4);
    expect(valueOf(report, "longestFreeFleeStreak")).toBe(4);
    expect(valueOf(report, "freeFleeShare")).toBeCloseTo(4 / 5);
    expect(valueOf(report, "emptyPoolFleeShare")).toBeCloseTo(4 / 5);
    expect(report.lines.find((l) => l.id === "stalls")?.measures.find((m) => m.key === "stallTurns")?.inBand).toBe(false);
  });

  it("counts a run the command budget stopped", () => {
    const report = aggregate([measureRun(lettersRun("FFF"), { stopped: "Budget" }), measureRun(lettersRun("CC"), { stopped: "GameOver" })]);
    expect(valueOf(report, "budgetStopShare")).toBe(0.5);
  });

  it("finds unbroken runs", () => {
    expect(streaks(letters("FFCFCFFF").turns, (t) => t.result === "Fled")).toEqual([2, 1, 3]);
  });
});

describe("the shape of the run", () => {
  it("tabulates Cleared against Fled and live cards floor by floor", () => {
    const run = (fledOnTwo: number) =>
      measureRun(
        runSteps([
          { turn: 1, red: 1, gray: 1, result: "Cleared", live: { Red: 12, Gray: 11 } },
          { turn: 2, red: 1, gray: 1, result: "Cleared", live: { Red: 10, Gray: 11 }, after: [{ type: "FLOOR_CLEARED", floor: 1 }] },
          ...Array.from({ length: fledOnTwo }, (_, i) => ({ turn: 3 + i, floor: 2, result: "Fled" as const, live: { Red: 4, Gray: 9 } })),
        ]),
      );
    const report = aggregate([run(2), run(0)]);
    expect(report.shape).toHaveLength(2);
    expect(report.shape[0]).toMatchObject({ floor: 1, runs: 2, ascended: 2, meanTurns: 2, meanCleared: 2, meanFled: 0, fleeShare: 0 });
    expect(report.shape[0]?.liveMin).toEqual({ Red: 10, Gray: 11 });
    expect(report.shape[1]).toMatchObject({ floor: 2, runs: 1, ascended: 0, meanFled: 2, fleeShare: 1 });
    expect(report.shape[1]?.liveMin.Red).toBe(4);
    expect(valueOf(report, "lowLiveShare")).toBeCloseTo(2 / 6);
    expect(valueOf(report, "turnsPerRun")).toBe(3);
    expect(valueOf(report, "turnsPerFloor")).toBe(2);
  });

  it("scores a floor on its Flee share and its lowest live count, half each", () => {
    expect(floorScore(4, 1, 9)).toBe(1);
    // No Flee at all is 10 points under the band: 0.6 on that half.
    expect(floorScore(5, 0, 9)).toBeCloseTo(0.5 * 0.6 + 0.5);
    expect(floorScore(0, 5, 0)).toBe(0);
    expect(floorScore(4, 1, 3)).toBeCloseTo(0.5 + 0.5 * (3 / 6));
    expect(floorScore(0, 0, 9)).toBeNull();
  });
});

describe("the report", () => {
  it("scores every line in 0..1, names each formula, and quotes the designer for the four feel lines", () => {
    const report = aggregate([letters("CFCCFFC"), letters("CCCC")]);
    expect(report.lines.map((l) => l.id)).toEqual(["overYourHead", "bothAct", "fleeChain", "shape", "pace", "stalls", "stamina"]);
    for (const line of report.lines) {
      if (line.score !== null) {
        expect(line.score).toBeGreaterThanOrEqual(0);
        expect(line.score).toBeLessThanOrEqual(1);
        expect(line.scoreFormula).toBeTruthy();
      }
      for (const m of line.measures) expect(m.formula.length).toBeGreaterThan(10);
    }
    for (const line of FEEL_LINES) expect(report.lines.find((l) => l.id === line.id)?.quote).toBe(line.quote);
    expect(report.outcomes).toEqual({ Unfinished: 2 });
    expect(report.winRate).toBe(0);
  });

  it("marks every pass mark the designer did not write as proposed, with a lettered question behind it", () => {
    const letterSet = new Set(OPEN_QUESTIONS.map((q) => q.letter));
    const report = aggregate([letters("CFC")]);
    for (const m of report.lines.flatMap((l) => l.measures)) {
      if (!m.band) continue;
      expect(m.band.source).toBe("proposed");
      expect(letterSet.has(m.band.question ?? "")).toBe(true);
    }
    for (const q of OPEN_QUESTIONS) expect(q.options.length).toBeGreaterThanOrEqual(3);
  });

  it("passes on events it does not read instead of failing on them", () => {
    const steps = [...lettersRun("CC")];
    const first = steps[0];
    if (!first) throw new Error("no step");
    steps[0] = { ...first, events: [...first.events, { type: "SAT_OUT_A_FLOOR", character: "Gray" }] };
    const report = aggregate([measureRun(steps)]);
    expect(report.unknownEvents).toEqual({ SAT_OUT_A_FLOOR: 1 });
    expect(renderReport(report)).toContain("SAT_OUT_A_FLOOR x1");
  });

  it("prints a table a person can read", () => {
    const text = renderReport(aggregate([letters("CFFC")]), "Test");
    expect(text).toContain("Test: 1 runs, 4 turns");
    expect(text).toContain("P(Flee | prev Flee)");
    expect(text).toContain("proposed, question B");
    expect(text).toContain("Shape by floor");
  });

  it("is empty-safe", () => {
    const report = aggregate([]);
    expect(report.runs).toBe(0);
    expect(report.winRate).toBeNull();
    expect(scoreOf(report, "bothAct")).toBeNull();
  });
});

describe("bandScore", () => {
  it("is 1 inside the band and falls in a straight line outside it", () => {
    expect(bandScore(0.2, 0.1, 0.35, 0.25)).toBe(1);
    expect(bandScore(0, 0.1, 0.35, 0.25)).toBeCloseTo(0.6);
    expect(bandScore(0.6, 0.1, 0.35, 0.25)).toBeCloseTo(0);
    expect(bandScore(0.95, 0.1, 0.35, 0.25)).toBe(0);
  });
});

describe("rank agreement", () => {
  it("ranks with ties sharing a place", () => {
    expect(ranks([10, 30, 20, 30])).toEqual([1, 3.5, 2, 3.5]);
  });

  it("computes Spearman's correlation", () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1);
    expect(spearman([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1);
    expect(spearman([1, 1, 1], [1, 2, 3])).toBeNull();
  });

  it("lists the pairs two gradings order opposite ways", () => {
    expect(discordantPairs(["a", "b", "c"], [3, 2, 1], [1, 2, 3])).toEqual([
      { higher: "a", lower: "b" },
      { higher: "a", lower: "c" },
      { higher: "b", lower: "c" },
    ]);
    expect(discordantPairs(["a", "b"], [1, 1], [1, 2])).toEqual([]);
  });
});

describe("where in the run the close turns sit", () => {
  const fit = { pool: { oomph: 3, scramble: 0 }, thresholds: [{ oomph: 3, scramble: 0 }], spare: 0 };
  const easy = { pool: { oomph: 9, scramble: 0 }, thresholds: [{ oomph: 3, scramble: 0 }], spare: 4 };
  const turn = (n: number, floor: number, tight: boolean) =>
    turnSteps({ turn: n, floor, red: 2, gray: 1, result: "Cleared", ...(tight ? fit : easy) });
  // Ten easy turns on floor 1, then five exact fits with the hand spent on floor 2.
  const run = measureRun([...Array.from({ length: 10 }, (_, i) => turn(i + 1, 1, false)), ...Array.from({ length: 5 }, (_, i) => turn(i + 11, 2, true))].flat());

  it("finds the tightest five turns that a share of all turns dilutes", () => {
    expect(run.turns.filter(isStretched)).toHaveLength(5);
    expect(bestWindow(run, isStretched)).toBe(1);
    expect(lateFloors(run, isStretched, 1)).toBe(1);
    expect(lateFloors(run, isStretched)).toBeCloseTo(1 / 3);
    expect(floorWeighted(run, isStretched)).toBeCloseTo(10 / 20);
    expect(peakEnd(run, isStretched)).toBe(1);
    const report = aggregate([run]);
    expect(valueOf(report, "stretchedShare")).toBeCloseTo(1 / 3);
    expect(valueOf(report, "stretchedWindow")).toBe(1);
    // No turn was searched, so the searched versions have nothing to say.
    expect(valueOf(report, "scrambleWindow")).toBeNull();
  });

  it("does not call a close turn stretched when most of the hand stayed unspent", () => {
    const held = measureRun(turnSteps({ turn: 1, red: 1, gray: 0, result: "Cleared", pool: fit.pool, thresholds: fit.thresholds, spare: 5 }));
    expect(held.turns.filter(isClose)).toHaveLength(1);
    expect(held.turns.filter(isStretched)).toHaveLength(0);
  });

  it("takes the whole run as the window when it is shorter than five turns", () => {
    const short = measureRun([turn(1, 1, true), turn(2, 1, false)].flat());
    expect(bestWindow(short, isStretched)).toBe(0.5);
  });
});

describe("a run under no pressure has no shape", () => {
  it("scores 0 when nobody Fled and nobody ran low, and keeps the first score beside it", () => {
    const calm = measureRun(lettersRun("CCCCCC"));
    expect(pressureOf(calm)).toBe(0);
    const report = aggregate([calm]);
    expect(scoreOf(report, "shape")).toBe(0);
    expect(valueOf(report, "shapeFloorsScore")).toBeGreaterThan(0.5);
  });

  it("counts one Flee, or one turn near zero, as pressure", () => {
    expect(pressureOf(measureRun(lettersRun("CCFCCC")))).toBe(1);
    const low = measureRun(turnSteps({ turn: 1, red: 1, gray: 1, result: "Cleared", live: { Red: 4, Gray: 12 } }));
    expect(pressureOf(low)).toBe(1);
    expect(scoreOf(aggregate([measureRun(lettersRun("CCFCCC"))]), "shape")).toBeGreaterThan(0);
  });
});

describe("a room that cannot be Fled and is not beaten", () => {
  const run = measureRun(lettersRun("CFHHCC"));

  it("is its own turn outcome, with what it cost", () => {
    expect(run.turns.map((t) => t.result)).toEqual(["Cleared", "Fled", "Held", "Held", "Cleared", "Cleared"]);
    expect(run.turns[2]?.fleeCost).toMatchObject({ exhausted: 1, total: 1 });
    expect(run.floors[0]).toMatchObject({ cleared: 3, fled: 1, held: 2 });
    expect(run.unknownEvents).toEqual({});
  });

  it("counts as a Flee in the chain, so forbidding the Flee cannot hide a spiral", () => {
    expect(run.turns.filter(missed)).toHaveLength(3);
    // F>H, H>H are a Flee after a Flee; H>C recovers; C>F and C>C follow a Clear.
    expect(transitions([run])).toEqual({ fleeFlee: 2, fleeClear: 1, clearFlee: 1, clearClear: 1 });
    const report = aggregate([run]);
    expect(valueOf(report, "pFleeAfterFlee")).toBeCloseTo(2 / 3);
    expect(valueOf(report, "fleeShare")).toBeCloseTo(3 / 6);
    expect(valueOf(report, "longestFleeStreak")).toBe(3);
  });

  it("is also reported apart, and can be left out of the chain", () => {
    const report = aggregate([run]);
    expect(valueOf(report, "heldShare")).toBeCloseTo(2 / 6);
    expect(valueOf(report, "pMissAfterHeld")).toBe(0.5);
    expect(valueOf(report, "longestHeldStreak")).toBe(2);
    // Only C>F and C>C are left once every pair with a Held turn is dropped.
    expect(transitions([run], false, true)).toEqual({ fleeFlee: 0, fleeClear: 0, clearFlee: 1, clearClear: 1 });
    expect(valueOf(report, "pFleeAfterFleeNoHeld")).toBeNull();
  });

  it("reads the same as before on a run with no Held turn", () => {
    const report = aggregate([measureRun(lettersRun("CFFC"))]);
    expect(valueOf(report, "heldShare")).toBe(0);
    expect(valueOf(report, "pFleeAfterFleeNoHeld")).toBe(valueOf(report, "pFleeAfterFlee"));
  });
});

describe("last stand, a Down the run survives, and a chosen Stairwell", () => {
  const steps = [
    ...turnSteps({ turn: 1, red: 1, gray: 1, result: "Cleared", after: [{ type: "LAST_STAND_BEGAN", character: "Red" }] }),
    ...turnSteps({ turn: 2, red: 1, gray: 1, result: "Cleared", after: [{ type: "LAST_STAND_SURVIVED", character: "Red" }, { type: "LAST_STAND_ENDED", character: "Red" }] }),
    ...turnSteps({ turn: 3, red: 1, gray: 1, result: "Fled", after: [{ type: "WENT_DOWN", character: "Gray", out: true }], down: ["Gray"] }),
    ...turnSteps({ turn: 4, red: 1, gray: 0, result: "Cleared", down: ["Gray"] }),
  ];
  const run = measureRun(steps);

  it("follows a last stand from where it began to where it ended", () => {
    expect(run.turns.map((t) => t.lastStand)).toEqual([["Red"], ["Red"], [], []]);
    expect(run.turns[1]?.survived).toEqual(["Red"]);
    const report = aggregate([run]);
    expect(valueOf(report, "lastStandTurnShare")).toBe(0.5);
    expect(valueOf(report, "lastStandSurvivals")).toBe(1);
  });

  it("keeps measuring after a Down that puts a character out", () => {
    expect(run.turns[2]?.wentOut).toEqual(["Gray"]);
    expect(run.turns[3]?.satOut).toEqual(["Gray"]);
    expect(run.turns[3]?.bothActed).toBe(false);
    const report = aggregate([run]);
    expect(valueOf(report, "outShare")).toBe(1);
    expect(valueOf(report, "outTurnShare")).toBe(0.25);
    expect(valueOf(report, "downsPerRun")).toBe(1);
    expect(run.unknownEvents).toEqual({});
  });

  it("notes a turn on which the team went to the Stairwell", () => {
    const [flip, ...rest] = turnSteps({ turn: 1, red: 1, gray: 1, result: "Cleared" });
    const went = measureRun([{ ...(flip as (typeof steps)[number]), command: { type: "GO_TO_STAIRWELL" } }, ...rest, ...turnSteps({ turn: 2, red: 1, gray: 1, result: "Cleared" })]);
    expect(went.turns.map((t) => t.stairwell)).toEqual([true, false]);
    expect(valueOf(aggregate([went]), "stairwellTurnShare")).toBe(0.5);
  });
});
