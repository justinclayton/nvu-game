/* A batch of runs, as the numbers a rule set is judged on. Pure arithmetic over
 * the rows `runOne` records; nothing here reads the engine. */

import type { LabRun } from "./runOne";

export interface Proportion {
  /** Successes. */
  readonly k: number;
  /** Trials. */
  readonly n: number;
  /** k / n, or null when n is 0. */
  readonly p: number | null;
  /** The Wilson 95% score interval, or null when n is 0. */
  readonly lo: number | null;
  readonly hi: number | null;
}

const Z95 = 1.959963984540054;

/** The Wilson score interval for k successes in n trials. */
export function wilson(k: number, n: number, z = Z95): Proportion {
  if (n <= 0) return { k, n, p: null, lo: null, hi: null };
  const p = k / n;
  const z2 = z * z;
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n);
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return {
    k,
    n,
    p,
    lo: k === 0 ? 0 : Math.max(0, centre - half),
    hi: k === n ? 1 : Math.min(1, centre + half),
  };
}

export interface Spread {
  readonly n: number;
  readonly mean: number | null;
  readonly min: number | null;
  readonly q25: number | null;
  readonly median: number | null;
  readonly q75: number | null;
  readonly max: number | null;
}

/** A quantile by linear interpolation between the two nearest ranks (type 7). */
export function quantile(sorted: readonly number[], q: number): number | null {
  if (sorted.length === 0) return null;
  const at = (sorted.length - 1) * q;
  const below = Math.floor(at);
  const lower = sorted[below] ?? 0;
  const upper = sorted[Math.min(sorted.length - 1, below + 1)] ?? lower;
  return lower + (upper - lower) * (at - below);
}

export function spread(values: readonly number[]): Spread {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  return {
    n: sorted.length,
    mean: sorted.length ? sum / sorted.length : null,
    min: quantile(sorted, 0),
    q25: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    q75: quantile(sorted, 0.75),
    max: quantile(sorted, 1),
  };
}

export interface FloorFlee {
  readonly floor: number;
  /** Turns on this floor whose room ended Clear or Flee. */
  readonly turns: number;
  readonly flees: number;
  readonly share: number | null;
}

/** What a batch measured, without who measured it (see `Summary`). */
export interface BatchStats {
  readonly runs: number;
  /** Victories over every run in the batch: an aborted or unfinished run counts as not won. */
  readonly winRate: Proportion;
  readonly outcomes: Readonly<Record<string, number>>;
  readonly stopped: Readonly<Record<string, number>>;
  readonly aborted: number;
  readonly unfinished: number;
  /** How many runs ended on each floor. */
  readonly floorReached: Readonly<Record<string, number>>;
  readonly fleeByFloor: readonly FloorFlee[];
  /** Flees over every turn whose room ended Clear or Flee. */
  readonly fleeShare: Proportion;
  /** Of turns that follow a Flee in the same run, the share that are Flees. */
  readonly fleeAfterFlee: Proportion;
  /** Of turns that follow a Clear in the same run, the share that are Flees. */
  readonly fleeAfterClear: Proportion;
  /** fleeAfterFlee / fleeAfterClear; null when either is undefined or the denominator is 0. */
  readonly fleeChainRatio: number | null;
  /** Of turns whose room ended Clear or Flee, the share where Red and Gray each played at least one card. */
  readonly bothActed: Proportion;
  readonly turnsPerRun: Spread;
  readonly commandsPerRun: Spread;
  /**
   * Turns that ended Held: no challenge met on a Stairwell that cannot be Fled
   * (`rules.stairwellFlee`). A Held turn is counted as a Flee in every flee
   * share and chain above, as the feel meter counts it: it is a turn the room
   * won. This is how many of those there were, so the choice can be undone.
   */
  readonly heldTurns: number;
  /** Resolved turns a Down character sat out (`rules.down: "outForFloor"`). Both players cannot act on one of these. */
  readonly sittingOutTurns: number;
  /** `bothActed` over the turns both characters were standing for. The same as `bothActed` under the rulebook's rules. */
  readonly bothActedStanding: Proportion;
}

/** The turn-level shares again, over runs that reached GameOver only: one run stuck in a loop can hold most of a batch's turns. */
export interface FinishedOnly {
  readonly runs: number;
  readonly fleeShare: Proportion;
  readonly fleeAfterFlee: Proportion;
  readonly fleeAfterClear: Proportion;
  readonly fleeChainRatio: number | null;
  readonly bothActed: Proportion;
  readonly turnsPerRun: Spread;
}

export function finishedOnly(runs: readonly LabRun[]): FinishedOnly {
  const s = batchStats(runs.filter((r) => r.stopped === "GameOver"));
  return {
    runs: s.runs,
    fleeShare: s.fleeShare,
    fleeAfterFlee: s.fleeAfterFlee,
    fleeAfterClear: s.fleeAfterClear,
    fleeChainRatio: s.fleeChainRatio,
    bothActed: s.bothActed,
    turnsPerRun: s.turnsPerRun,
  };
}

const tally = (keys: readonly string[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const key of keys) out[key] = (out[key] ?? 0) + 1;
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
};

/* `batchStats` is a function declaration, so `finishedOnly` above may call it. */
export function batchStats(runs: readonly LabRun[]): BatchStats {
  const byFloor = new Map<number, { turns: number; flees: number }>();
  let resolved = 0;
  let flees = 0;
  let afterFlee = 0;
  let fleeAfterFlee = 0;
  let afterClear = 0;
  let fleeAfterClear = 0;
  let both = 0;
  let held = 0;
  let sittingOut = 0;

  for (const run of runs) {
    let previous: "Clear" | "Flee" | "" = "";
    for (const row of run.turnRows) {
      if (row.result === "") {
        previous = "";
        continue;
      }
      // A Held turn is a turn the room won, as a Flee is.
      const fled = row.result === "Flee" || row.result === "Held";
      if (row.result === "Held") held += 1;
      // `out` is missing on a results.jsonl row written before the field existed.
      if ((row.out ?? []).length > 0) sittingOut += 1;
      resolved += 1;
      if (fled) flees += 1;
      const floor = byFloor.get(row.floor) ?? { turns: 0, flees: 0 };
      floor.turns += 1;
      if (fled) floor.flees += 1;
      byFloor.set(row.floor, floor);
      if (row.red.length > 0 && row.gray.length > 0) both += 1;
      if (previous === "Flee") {
        afterFlee += 1;
        if (fled) fleeAfterFlee += 1;
      } else if (previous === "Clear") {
        afterClear += 1;
        if (fled) fleeAfterClear += 1;
      }
      previous = fled ? "Flee" : "Clear";
    }
  }

  const pFF = wilson(fleeAfterFlee, afterFlee);
  const pFC = wilson(fleeAfterClear, afterClear);
  const outcomes = tally(runs.map((r) => r.outcome));
  return {
    runs: runs.length,
    winRate: wilson(outcomes.Victory ?? 0, runs.length),
    outcomes,
    stopped: tally(runs.map((r) => r.stopped)),
    aborted: outcomes.Aborted ?? 0,
    unfinished: outcomes.Unfinished ?? 0,
    floorReached: Object.fromEntries(
      Object.entries(tally(runs.map((r) => String(r.floor)))).sort(([a], [b]) => Number(a) - Number(b)),
    ),
    fleeByFloor: [...byFloor.entries()]
      .sort(([a], [b]) => a - b)
      .map(([floor, f]) => ({ floor, turns: f.turns, flees: f.flees, share: f.turns ? f.flees / f.turns : null })),
    fleeShare: wilson(flees, resolved),
    fleeAfterFlee: pFF,
    fleeAfterClear: pFC,
    fleeChainRatio: pFF.p !== null && pFC.p !== null && pFC.p > 0 ? pFF.p / pFC.p : null,
    bothActed: wilson(both, resolved),
    turnsPerRun: spread(runs.map((r) => r.turns)),
    commandsPerRun: spread(runs.map((r) => r.commands)),
    heldTurns: held,
    sittingOutTurns: sittingOut,
    bothActedStanding: wilson(both, resolved - sittingOut),
  };
}

/** summary.json: what was measured, on what, by whom. */
export interface Summary extends BatchStats {
  readonly format: "nvu-lab-summary/1";
  readonly ruleset: {
    readonly id: string;
    readonly hash: string;
    readonly title: string;
    readonly base: { readonly rules: string; readonly cards: string };
    readonly cardListId: string;
    readonly rules: Readonly<Record<string, unknown>>;
    readonly overrides: number;
  };
  readonly player: { readonly name: string; readonly level: string | null; readonly policy: string };
  /** The commit the batch ran on, with "+dirty" when the working tree had changes. */
  readonly commit: string;
  /** The seed range or list, or the word "blind" when the seeds are not to be shown. */
  readonly seeds:
    | "blind"
    | { readonly from: number; readonly count: number }
    | { readonly list: readonly number[] };
  readonly finishedOnly: FinishedOnly;
  /** The feel meter's aggregate; null until it is plugged in. */
  readonly feel: unknown;
  readonly feelMeter: string;
  /** Wall-clock, so it differs between two runs of the same batch; nothing else in this file does. */
  readonly timing: { readonly msTotal: number; readonly msPerRun: number | null; readonly jobs: number };
}

/** Which runs to write out as run files: wins, losses and median-length runs in turn, up to `k`. */
export function pickRunsToSave(runs: readonly LabRun[], k: number): readonly LabRun[] {
  const picked: LabRun[] = [];
  const median = spread(runs.map((r) => r.turns)).median ?? 0;
  const free = (r: LabRun) => !picked.includes(r);
  const sources: (() => LabRun | undefined)[] = [
    () => runs.find((r) => free(r) && r.outcome === "Victory"),
    () => runs.find((r) => free(r) && r.outcome === "Defeat"),
    () =>
      runs
        .filter(free)
        .reduce<LabRun | undefined>(
          (best, r) => (best === undefined || Math.abs(r.turns - median) < Math.abs(best.turns - median) ? r : best),
          undefined,
        ),
  ];
  let misses = 0;
  for (let i = 0; picked.length < Math.min(k, runs.length) && misses < sources.length; i++) {
    const run = sources[i % sources.length]?.();
    if (run) {
      picked.push(run);
      misses = 0;
    } else {
      misses += 1;
    }
  }
  return picked;
}
