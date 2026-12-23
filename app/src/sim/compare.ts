/* Two capacity reports from the same seeds, side by side.
 *
 * Every number in the capacity section becomes a row with before, after and
 * the difference. For the clearable rate it also gives the change per seed with
 * a 95% interval, so a change inside the noise reads as one. Pure: the CLI
 * reads the report files.
 */

import type { BalanceReport } from "./report";
import type { CapacityReport, FloorCapacity } from "./capacity";

export type RowKind = "count" | "share" | "stat";

export interface ComparisonRow {
  readonly label: string;
  readonly kind: RowKind;
  /** `null` when that side has no such number (a line printed on only one side). */
  readonly before: number | null;
  readonly after: number | null;
  readonly difference: number | null;
}

/** The mean of the per-seed change in the clearable share, with its 95% interval. */
export interface SeedChange {
  /** Seeds with turn-starts on this floor in both reports. */
  readonly seeds: number;
  readonly mean: number;
  /** `null` below two seeds, where no interval exists. */
  readonly low: number | null;
  readonly high: number | null;
}

export interface FloorComparison {
  /** A floor number, or 0 for all floors together. */
  readonly floor: number;
  readonly rows: readonly ComparisonRow[];
  readonly clearableChange: SeedChange;
}

export interface CapacityComparison {
  readonly limit: number;
  readonly turns: number;
  readonly floors: readonly FloorComparison[];
}

const row = (label: string, kind: RowKind, before: number | null, after: number | null): ComparisonRow => ({
  label,
  kind,
  before,
  after,
  difference: before !== null && after !== null ? after - before : null,
});

const EMPTY: FloorCapacity = {
  floor: 0,
  turnStarts: 0,
  clearable: 0,
  clearableShare: 0,
  botCleared: 0,
  botClearedShare: 0,
  oomph: { p50: 0, p90: 0 },
  scramble: { p50: 0, p90: 0 },
  both: { p50: 0, p90: 0 },
  reach: [],
  hitLimit: 0,
  seeds: [],
};

/** Mean and 95% interval (normal approximation) of paired per-seed changes. */
export function seedChange(before: FloorCapacity, after: FloorCapacity): SeedChange {
  const b = new Map(before.seeds.map((s) => [s.seed, s]));
  const diffs: number[] = [];
  for (const a of after.seeds) {
    const x = b.get(a.seed);
    if (!x || x.turnStarts === 0 || a.turnStarts === 0) continue;
    diffs.push(a.clearable / a.turnStarts - x.clearable / x.turnStarts);
  }
  const n = diffs.length;
  if (n === 0) return { seeds: 0, mean: 0, low: null, high: null };
  const mean = diffs.reduce((s, d) => s + d, 0) / n;
  if (n < 2) return { seeds: n, mean, low: null, high: null };
  const variance = diffs.reduce((s, d) => s + (d - mean) ** 2, 0) / (n - 1);
  const half = 1.96 * Math.sqrt(variance / n);
  return { seeds: n, mean, low: mean - half, high: mean + half };
}

/** All floors as one: tallies summed per seed, spreads and reach left to the per-floor rows. */
function allFloors(report: CapacityReport): FloorCapacity {
  const bySeed = new Map<number, { turnStarts: number; clearable: number }>();
  let turnStarts = 0;
  let clearable = 0;
  let botCleared = 0;
  let hitLimit = 0;
  for (const f of report.floors) {
    turnStarts += f.turnStarts;
    clearable += f.clearable;
    botCleared += f.botCleared;
    hitLimit += f.hitLimit;
    for (const s of f.seeds) {
      const t = bySeed.get(s.seed) ?? { turnStarts: 0, clearable: 0 };
      t.turnStarts += s.turnStarts;
      t.clearable += s.clearable;
      bySeed.set(s.seed, t);
    }
  }
  return {
    ...EMPTY,
    turnStarts,
    clearable,
    clearableShare: turnStarts > 0 ? clearable / turnStarts : 0,
    botCleared,
    botClearedShare: turnStarts > 0 ? botCleared / turnStarts : 0,
    hitLimit,
    seeds: [...bySeed.entries()].map(([seed, t]) => ({ seed, ...t })).sort((a, b) => a.seed - b.seed),
  };
}

function compareFloor(floor: number, before: FloorCapacity, after: FloorCapacity, withSpreads: boolean): FloorComparison {
  const rows: ComparisonRow[] = [
    row("turn-starts", "count", before.turnStarts, after.turnStarts),
    row("room clearable by some line", "share", before.clearableShare, after.clearableShare),
    row("room Cleared by the bot", "share", before.botClearedShare, after.botClearedShare),
  ];
  if (withSpreads) {
    for (const [name, key] of [
      ["best Oomph", "oomph"],
      ["best Scramble", "scramble"],
      ["best both", "both"],
    ] as const) {
      rows.push(row(`${name} p50`, "stat", before[key].p50, after[key].p50));
      rows.push(row(`${name} p90`, "stat", before[key].p90, after[key].p90));
    }
    const labels = [...new Set([...before.reach, ...after.reach].map((r) => r.label))];
    const order = new Map([...before.reach, ...after.reach].map((r) => [r.label, r.requires.oomph + r.requires.scramble]));
    labels.sort((a, b) => order.get(a)! - order.get(b)! || a.localeCompare(b));
    for (const label of labels) {
      rows.push(
        row(
          `reach rate, ${label}`,
          "share",
          before.reach.find((r) => r.label === label)?.rate ?? null,
          after.reach.find((r) => r.label === label)?.rate ?? null,
        ),
      );
    }
  }
  rows.push(row("searches that hit the limit (lower bounds)", "count", before.hitLimit, after.hitLimit));
  return { floor, rows, clearableChange: seedChange(before, after) };
}

/** Throws when the two reports cannot be compared: different seeds, policy, limit or turns. */
export function compareReports(before: BalanceReport, after: BalanceReport): CapacityComparison {
  if (!before.capacity || !after.capacity) {
    throw new Error("Both reports need a capacity section; run `bin/nvu sim --json` to save them.");
  }
  if (before.from !== after.from || before.seeds !== after.seeds) {
    throw new Error(
      `The reports are not from the same seeds: ${String(before.from)}+${String(before.seeds)} against ${String(after.from)}+${String(after.seeds)}.`,
    );
  }
  if (before.policy !== after.policy) {
    throw new Error(`The reports are not from the same policy: ${before.policy} against ${after.policy}.`);
  }
  if (before.capacity.limit !== after.capacity.limit || before.capacity.turns !== after.capacity.turns) {
    throw new Error("The reports were measured with different search limits or turns per floor.");
  }
  const floors = [...new Set([...before.capacity.floors, ...after.capacity.floors].map((f) => f.floor))].sort(
    (a, b) => a - b,
  );
  const of = (r: CapacityReport, floor: number): FloorCapacity =>
    r.floors.find((f) => f.floor === floor) ?? { ...EMPTY, floor };
  const out: FloorComparison[] = floors.map((floor) =>
    compareFloor(floor, of(before.capacity!, floor), of(after.capacity!, floor), true),
  );
  out.push(compareFloor(0, allFloors(before.capacity), allFloors(after.capacity), false));
  return { limit: before.capacity.limit, turns: before.capacity.turns, floors: out };
}
