/* Where in a run the close turns sit.
 *
 * A share of all turns dilutes: twenty-five easy turns and five exact fits in
 * the last two floors read as "17% close", and the playtest notes call that
 * run a scramble. These measures look at the stretch a player remembers
 * instead: the tightest window of consecutive turns, the last floors reached,
 * turns weighted by floor, and peak-and-end. Each takes the test for "a close
 * turn the players fought" as an argument, so the same four exist on the slack
 * search and on the played pool alone.
 */

import type { RunFeel, TurnFeel } from "./measure";

export type TurnTest = (t: TurnFeel) => boolean;

/** Turns in the tightest stretch a window measure looks at. */
export const WINDOW = 5;
/** Floors, counted back from the last one reached, that "late" means. */
export const LATE_FLOORS = 2;

const rooms = (run: RunFeel): readonly TurnFeel[] => run.turns.filter((t) => t.result !== "None");
const share = (turns: readonly TurnFeel[], test: TurnTest): number | null =>
  turns.length > 0 ? turns.filter(test).length / turns.length : null;

/** The highest share of turns passing `test` in any `size` room-ending turns in a row; over the whole run when it is shorter. */
export function bestWindow(run: RunFeel, test: TurnTest, size: number = WINDOW): number | null {
  const all = rooms(run);
  if (all.length <= size) return share(all, test);
  let best = 0;
  for (let i = 0; i + size <= all.length; i += 1) best = Math.max(best, share(all.slice(i, i + size), test) ?? 0);
  return best;
}

/** The share of turns passing `test` on the last `floors` floors the run played. */
export function lateFloors(run: RunFeel, test: TurnTest, floors: number = LATE_FLOORS): number | null {
  const all = rooms(run);
  const reached = [...new Set(all.map((t) => t.floor))].sort((a, b) => a - b).slice(-floors);
  return share(all.filter((t) => reached.includes(t.floor)), test);
}

/** The share of turns passing `test`, each turn weighted by its floor number. */
export function floorWeighted(run: RunFeel, test: TurnTest): number | null {
  const all = rooms(run);
  const weight = all.reduce((a, t) => a + t.floor, 0);
  return weight > 0 ? all.filter(test).reduce((a, t) => a + t.floor, 0) / weight : null;
}

/** Peak and end: the mean of the best window and the run's last `size` room-ending turns. */
export function peakEnd(run: RunFeel, test: TurnTest, size: number = WINDOW): number | null {
  const peak = bestWindow(run, test, size);
  const end = share(rooms(run).slice(-size), test);
  return peak === null || end === null ? null : (peak + end) / 2;
}

/** The mean of a per-run measure over the runs that have one. */
export function meanOverRuns(runs: readonly RunFeel[], f: (run: RunFeel) => number | null): { value: number | null; n: number } {
  const values = runs.map(f).filter((x): x is number => x !== null);
  return { value: values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : null, n: values.length };
}
