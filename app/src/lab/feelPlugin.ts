/* Where the feel meter plugs into a batch.
 *
 * The meter (app/src/lab/feel/) is built on another branch. The runner talks to
 * it through this file only: one recorder per run, fed every accepted command,
 * and one aggregate over a batch. Until it lands the recorder records nothing
 * and the summary's `feel` is null.
 */

import type { Command, DomainEvent, GameState } from "@domain/types";

export interface FeelRecorder {
  onStep(before: GameState, command: Command, after: GameState, events: readonly DomainEvent[]): void;
  /** JSON for one run: written into results.jsonl as the run's `feel`. */
  result(): unknown;
}

export interface FeelPlugin {
  readonly name: string;
  createRecorder(): FeelRecorder;
  /** Every run's `result()`, in seed order, to JSON for summary.json. */
  aggregate(runs: readonly unknown[]): unknown;
}

const NO_FEEL: FeelPlugin = {
  name: "none",
  createRecorder: () => ({ onStep: () => undefined, result: () => null }),
  aggregate: () => null,
};

// MERGE (feel branch): import { createFeelRecorder, aggregate } from "./feel"; and
//   export const FEEL: FeelPlugin = { name: "feel", createRecorder: createFeelRecorder, aggregate };
export const FEEL: FeelPlugin = NO_FEEL;
