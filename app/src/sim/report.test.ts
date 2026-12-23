/* A fixed, small seed set, so this checks the aggregation logic itself and
 * not merely that a report can be produced. */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { greedyPolicy } from "./policy";
import type { FloorCapacity } from "./capacity";
import { compareReports } from "./compare";
import { buildReport, type BalanceReport } from "./report";
import { simulate } from "./run";

const FROM = 1;
const SEEDS = 20;

describe("buildReport", () => {
  it("totals play, take and paid-as-cost events that match the run's own event log", () => {
    let playedTotal = 0;
    let takenTotal = 0;
    let paidTotal = 0;
    let ascendCommands = 0;
    for (let seed = FROM; seed < FROM + SEEDS; seed++) {
      simulate(seed, greedyPolicy, CARD_CONTENT, {
        onStep: (before, _command, after, events) => {
          for (const event of events) {
            if (event.type === "CARD_PLAYED") playedTotal += 1;
            if (event.type === "REWARD_TAKEN" || event.type === "STUFF_TAKEN") takenTotal += 1;
            if (event.type === "COST_PAID") paidTotal += event.cards.length;
          }
          if (after.floor > before.floor) ascendCommands += 1;
        },
      });
    }

    const report = buildReport(greedyPolicy, CARD_CONTENT, FROM, SEEDS);
    const reportPlayed = report.cards.reduce((sum, c) => sum + c.played, 0);
    const reportTaken = report.cards.reduce((sum, c) => sum + c.taken, 0);
    const reportPaid = report.cards.reduce((sum, c) => sum + c.paid, 0);

    expect(reportPlayed).toBe(playedTotal);
    expect(reportTaken).toBe(takenTotal);
    expect(reportPaid).toBe(paidTotal);
    expect(report.characters.Red.ascends).toBe(ascendCommands);
    expect(report.characters.Gray.ascends).toBe(ascendCommands);
  });

  it("lists Bad Stuff in the per-card table once a room has dealt it, so a Bad Stuff change is measurable", () => {
    const report = buildReport(greedyPolicy, CARD_CONTENT, FROM, SEEDS);
    const badStuffNames = new Set<string>(CARD_CONTENT.cards.filter((c) => c.kind === "bad_stuff").map((c) => c.name));
    const listed = report.cards.filter((c) => badStuffNames.has(c.name));
    expect(listed.length).toBeGreaterThan(0);
    expect(listed.some((c) => c.taken > 0)).toBe(true);
  });

  it("floor and end-reason counts each sum to the run count", () => {
    const report = buildReport(greedyPolicy, CARD_CONTENT, FROM, SEEDS);
    expect(report.runs).toBe(SEEDS);
    expect(report.floors.reduce((sum, f) => sum + f.runs, 0)).toBe(SEEDS);
    expect(report.endReasons.reduce((sum, e) => sum + e.runs, 0)).toBe(SEEDS);
    expect(report.wins).toBeGreaterThanOrEqual(0);
    expect(report.wins).toBeLessThanOrEqual(SEEDS);
    expect(report.winRate).toBeCloseTo(report.wins / SEEDS);
  });

  it("is deterministic: the same policy and seeds give the same report", () => {
    const a = buildReport(greedyPolicy, CARD_CONTENT, FROM, SEEDS);
    const b = buildReport(greedyPolicy, CARD_CONTENT, FROM, SEEDS);
    expect(b).toEqual(a);
  });

  it("tallies Exhausted and paid-as-cost losses that match the run's own event log", () => {
    let exhaustedTotal = 0;
    let paidAsCostTotal = 0;
    for (let seed = FROM; seed < FROM + SEEDS; seed++) {
      simulate(seed, greedyPolicy, CARD_CONTENT, {
        onStep: (_before, _command, _after, events) => {
          for (const event of events) {
            if (event.type === "CARD_EXHAUSTED") exhaustedTotal += 1;
            if (event.type === "COST_PAID") paidAsCostTotal += event.cards.length;
          }
        },
      });
    }

    const report = buildReport(greedyPolicy, CARD_CONTENT, FROM, SEEDS);
    const reportExhausted = report.floorLosses.reduce((sum, r) => sum + r.exhausted, 0);
    const reportPaidAsCost = report.floorLosses.reduce((sum, r) => sum + r.paidAsCost, 0);

    expect(reportExhausted).toBe(exhaustedTotal);
    expect(reportPaidAsCost).toBe(paidAsCostTotal);
  });
});

describe("compareReports", () => {
  const floor = (over: Partial<FloorCapacity>): FloorCapacity => ({
    floor: 2,
    turnStarts: 4,
    clearable: 2,
    clearableShare: 0.5,
    botCleared: 1,
    botClearedShare: 0.25,
    oomph: { p50: 4, p90: 6 },
    scramble: { p50: 2, p90: 3 },
    both: { p50: 1, p90: 2 },
    reach: [{ label: "Scramble 8", requires: { oomph: 0, scramble: 8 }, reached: 1, rate: 0.25 }],
    hitLimit: 1,
    seeds: [
      { seed: 1, turnStarts: 2, clearable: 1 },
      { seed: 2, turnStarts: 2, clearable: 1 },
      { seed: 3, turnStarts: 2, clearable: 1 },
    ],
    ...over,
  });
  const reportOf = (f: FloorCapacity, over: Partial<BalanceReport> = {}): BalanceReport => ({
    ...buildReport(greedyPolicy, CARD_CONTENT, 1, 1),
    from: 1,
    seeds: 3,
    capacity: { limit: 100, turns: 8, floors: [f] },
    ...over,
  });

  it("prints before, after and the difference for each number", () => {
    const before = reportOf(floor({}));
    const after = reportOf(
      floor({
        clearable: 3,
        clearableShare: 0.75,
        oomph: { p50: 5, p90: 6 },
        reach: [{ label: "Scramble 8", requires: { oomph: 0, scramble: 8 }, reached: 2, rate: 0.5 }],
        seeds: [
          { seed: 1, turnStarts: 2, clearable: 2 },
          { seed: 2, turnStarts: 2, clearable: 1 },
          { seed: 3, turnStarts: 2, clearable: 2 },
        ],
      }),
    );
    const comparison = compareReports(before, after);
    const f = comparison.floors.find((x) => x.floor === 2)!;
    const rowOf = (label: string) => f.rows.find((r) => r.label === label)!;
    expect(rowOf("room clearable by some line")).toMatchObject({ before: 0.5, after: 0.75, difference: 0.25 });
    expect(rowOf("best Oomph p50")).toMatchObject({ before: 4, after: 5, difference: 1 });
    expect(rowOf("best Oomph p90").difference).toBe(0);
    expect(rowOf("reach rate, Scramble 8")).toMatchObject({ before: 0.25, after: 0.5, difference: 0.25 });
  });

  it("gives the per-seed change in the clearable rate with a 95% interval", () => {
    const before = reportOf(floor({}));
    const after = reportOf(
      floor({
        seeds: [
          { seed: 1, turnStarts: 2, clearable: 2 }, // +0.5
          { seed: 2, turnStarts: 2, clearable: 1 }, // 0
          { seed: 3, turnStarts: 2, clearable: 2 }, // +0.5
        ],
      }),
    );
    const change = compareReports(before, after).floors.find((x) => x.floor === 2)!.clearableChange;
    // diffs 0.5, 0, 0.5: mean 1/3, sd = sqrt(1/12), half = 1.96 * sd / sqrt(3)
    const half = 1.96 * Math.sqrt(1 / 12 / 3);
    expect(change.seeds).toBe(3);
    expect(change.mean).toBeCloseTo(1 / 3, 10);
    expect(change.low).toBeCloseTo(1 / 3 - half, 10);
    expect(change.high).toBeCloseTo(1 / 3 + half, 10);
  });

  it("reads a change smaller than the noise as one: the interval spans zero", () => {
    const before = reportOf(floor({}));
    const after = reportOf(
      floor({
        seeds: [
          { seed: 1, turnStarts: 2, clearable: 2 }, // +0.5
          { seed: 2, turnStarts: 2, clearable: 0 }, // -0.5
          { seed: 3, turnStarts: 2, clearable: 1 }, // 0
        ],
      }),
    );
    const change = compareReports(before, after).floors.find((x) => x.floor === 2)!.clearableChange;
    expect(change.low!).toBeLessThan(0);
    expect(change.high!).toBeGreaterThan(0);
  });

  it("refuses reports from different seeds, or without a capacity section", () => {
    const a = reportOf(floor({}));
    expect(() => compareReports(a, reportOf(floor({}), { from: 5 }))).toThrow(/same seeds/);
    expect(() => compareReports(a, { ...a, capacity: null })).toThrow(/capacity section/);
  });
});
