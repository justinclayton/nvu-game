/* The feel meter on a live run: hand `onStep` to `simulate` (or to any fold of
 * `execute`), then ask for the run's feel.
 *
 * This is the only file of the meter that touches the engine, and it only asks
 * it questions: the stat pool, which thresholds are met, what is legal. It
 * never decides a rule itself, so a rule switch changes what it records without
 * a change here.
 */

import { execute } from "@domain/engine";
import { allThresholds, statPool } from "@domain/queries";
import type { Command, DomainEvent, GameState } from "@domain/types";
import { legalCommands } from "@sim/moves";
import { measureRun, type RunFeel, type RunMeta } from "./measure";
import { searchSlack, stateKey, type Slack, type SlackEngine } from "./slack";
import { distinctChoices, toFeelStep, type FeelRequirement, type FeelStep, type StepExtras } from "./steps";

export interface FeelRecorderOptions {
  /**
   * Count the legal commands at every step (decision load). On by default; it
   * asks the move generator once more per step, so a caller that already holds
   * the list can turn it off and pass counts through `onStepWithLegal`.
   */
  readonly countLegal?: boolean;
  /**
   * Search every turn for its slack (`slack.ts`), spending at most this many
   * engine calls a turn. Off by default: it is by far the slowest thing the
   * recorder can do. With it the report can say how many turns no line of
   * play could Clear, and how many were tight, whatever the player did.
   */
  readonly slackLimit?: number;
}

export interface FeelRecorder {
  readonly onStep: (before: GameState, command: Command, after: GameState, events: readonly DomainEvent[]) => void;
  /** As `onStep`, for a caller that already has the legal list for `before`. */
  readonly onStepWithLegal: (
    before: GameState,
    legal: readonly Command[],
    command: Command,
    after: GameState,
    events: readonly DomainEvent[],
  ) => void;
  readonly steps: () => readonly FeelStep[];
  readonly result: (meta?: RunMeta) => RunFeel;
}

/** The active room's clearing thresholds, as the engine holds the pool to them. */
export function clearingThresholds(state: GameState): readonly FeelRequirement[] {
  const room = state.activeRoom;
  if (!room) return [];
  return allThresholds(room)
    .filter((t) => t.clears && !t.fleeFree)
    .map((t) => ({ oomph: t.requires.oomph, scramble: t.requires.scramble }));
}

const POOL_SIZES = (state: GameState): readonly number[] => [
  state.pools.Red.length,
  state.pools.Gray.length,
  state.pools.goodStuff.length,
  state.pools.badStuff.length,
];

const ENGINE: SlackEngine<GameState, Command> = {
  legal: legalCommands,
  apply: (state, command) => {
    const result = execute(state, command);
    return result.ok ? result.state : null;
  },
  inPlay: (state) => state.phase === "Play",
  resting: (state) => state.pending === null,
  pool: (state) => {
    const pool = statPool(state);
    return { oomph: pool.oomph, scramble: pool.scramble };
  },
  thresholds: clearingThresholds,
  endsPlay: (command) => command.type === "END_PLAY",
  // The generic key, minus the piles no Play phase reads card by card.
  key: (state) => stateKey({ ...state, pools: POOL_SIZES(state), scrapyard: state.scrapyard.length }),
};

/** The slack of the turn whose Play phase `playStart` opens, on today's engine. */
export const turnSlack = (playStart: GameState, limit: number): Slack | null => searchSlack(playStart, ENGINE, limit);

export function createFeelRecorder(options: FeelRecorderOptions = {}): FeelRecorder {
  const countLegal = options.countLegal ?? true;
  const steps: FeelStep[] = [];

  const record = (
    before: GameState,
    legal: readonly Command[] | null,
    command: Command,
    after: GameState,
    events: readonly DomainEvent[],
  ): void => {
    const endsRoom = events.some((e) => e.type === "ROOM_CLEARED" || e.type === "ROOM_FLED");
    const opensPlay = before.phase !== "Play" && after.phase === "Play";
    const pool = endsRoom ? statPool(before) : null;
    const extras: StepExtras = {
      legal: legal ? legal.length : null,
      distinct: legal ? distinctChoices(legal) : null,
      pool: pool ? { oomph: pool.oomph, scramble: pool.scramble } : null,
      thresholds: endsRoom ? clearingThresholds(before) : null,
      ...(opensPlay && options.slackLimit !== undefined ? { slack: turnSlack(after, options.slackLimit) } : {}),
    };
    steps.push(toFeelStep(before, command, after, events, extras));
  };

  return {
    onStep: (before, command, after, events) => {
      record(before, countLegal ? legalCommands(before) : null, command, after, events);
    },
    onStepWithLegal: (before, legal, command, after, events) => {
      record(before, legal, command, after, events);
    },
    steps: () => steps,
    result: (meta = {}) => measureRun(steps, meta),
  };
}
