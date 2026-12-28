/* Where the feel meter plugs into a batch.
 *
 * The runner talks to the meter (app/src/lab/feel/) through this file only:
 * one recorder per run, fed every accepted command, and one aggregate over a
 * batch. `NO_FEEL` is the meter left out, for a caller that wants the run and
 * nothing else.
 *
 * The slack search is off here: it is by far the slowest thing the recorder
 * can do, and a batch is many runs. A caller that wants it for a handful of
 * runs builds its own plugin with `feelPlugin({ slackLimit })`.
 */

import type { Command, DomainEvent, GameState } from "@domain/types";

import { aggregate, createFeelRecorder, type FeelRecorderOptions, type RunFeel, type RunMeta } from "./feel";

export interface FeelRecorder {
  /** `legal` is the legal list for `before`, when the caller already holds it, so the meter does not ask the move generator again. */
  onStep(
    before: GameState,
    command: Command,
    after: GameState,
    events: readonly DomainEvent[],
    legal?: readonly Command[],
  ): void;
  /** JSON for one run: written into results.jsonl as the run's `feel`. `meta` says which run it was. */
  result(meta?: RunMeta): unknown;
}

export interface FeelPlugin {
  readonly name: string;
  createRecorder(): FeelRecorder;
  /** Every run's `result()`, in seed order, to JSON for summary.json. */
  aggregate(runs: readonly unknown[]): unknown;
}

export const NO_FEEL: FeelPlugin = {
  name: "none",
  createRecorder: () => ({ onStep: () => undefined, result: () => null }),
  aggregate: () => null,
};

/** The feel meter as a plugin. A run whose `feel` is null (recorded with `NO_FEEL`) is left out of the aggregate. */
export function feelPlugin(options: FeelRecorderOptions = {}): FeelPlugin {
  return {
    name: "feel",
    createRecorder: () => {
      // The runner hands over the legal list it already has; without one the meter counts for itself.
      const withList = createFeelRecorder({ ...options, countLegal: false });
      const counting = createFeelRecorder(options);
      let listed: boolean | null = null;
      return {
        onStep(before, command, after, events, legal) {
          listed ??= legal !== undefined;
          if (listed && legal !== undefined) withList.onStepWithLegal(before, legal, command, after, events);
          else if (listed) withList.onStep(before, command, after, events);
          else counting.onStep(before, command, after, events);
        },
        result: (meta) => (listed === false ? counting : withList).result(meta),
      };
    },
    aggregate: (runs) => aggregate(runs.filter((r): r is RunFeel => r !== null && typeof r === "object")),
  };
}

/** What a batch measures feel with: the meter, slack search off. */
export const FEEL: FeelPlugin = feelPlugin();
