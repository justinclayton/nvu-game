/* One measured run: a fold of `execute` over a player's choices, as
 * `simulate` in src/sim/run.ts is, started through the lab's engine adapter so
 * it runs under a rule set, and recorded as one row per turn.
 *
 * Everything in a row is read off the event log and the engine's own queries.
 * Nothing here knows what makes a room Clear or a run end.
 */

import { execute } from "@domain/engine";
import type { CardContent } from "@domain/printed";
import { allThresholds, statPool } from "@domain/queries";
import type { Command, DomainEvent, GameState, Result } from "@domain/types";
import { CHARACTERS, playerOf } from "@domain/verbs";
import { legalCommands } from "@sim/moves";
import type { Policy } from "@sim/policy";
import { policySeed } from "@sim/rng";
import type { RunOutcome, StopReason } from "@sim/run";
import { startGame } from "./engineAdapter";
import { FEEL, type FeelPlugin } from "./feelPlugin";
import type { RuleOptionsJson } from "./ruleset";

export interface TurnRow {
  readonly turn: number;
  readonly floor: number;
  readonly room: string;
  readonly kind: string;
  /**
   * How the room ended this turn; empty when the turn ended with none of them.
   * `Held` is a Stairwell that could not be Fled and stays the Active Room
   * (`rules.stairwellFlee: "forbidden"`, the engine's FLEE_FORBIDDEN and
   * ROOM_HELD): the team met no challenge, as on a Flee, and the room did not leave.
   */
  readonly result: "Clear" | "Flee" | "Held" | "";
  /** The names of the cards each character played, in order. */
  readonly red: readonly string[];
  readonly gray: readonly string[];
  /** The shared stat pool when the room resolved: [Oomph, Scramble]. */
  readonly pool: readonly [number, number];
  /** What each of the room's printed thresholds asks, [Oomph, Scramble], in printed order. */
  readonly need: readonly (readonly [number, number])[];
  /** How many thresholds were met. */
  readonly met: number;
  /**
   * The characters who were Down when the turn's Play phase began and so sat
   * it out (`rules.down: "outForFloor"`). Empty under the rulebook's rules,
   * where a character Down ends the run.
   */
  readonly out: readonly string[];
}

export interface LabRun {
  readonly seed: number;
  readonly outcome: RunOutcome;
  readonly stopped: StopReason;
  readonly rejection: string | null;
  /** The floor the run ended on. */
  readonly floor: number;
  readonly turns: number;
  readonly commands: number;
  /** Wall-clock time, from the caller's clock; 0 when none was given. Not part of what is measured. */
  readonly ms: number;
  readonly turnRows: readonly TurnRow[];
  readonly feel: unknown;
}

export interface RunOneOptions {
  readonly maxCommands?: number;
  readonly feel?: FeelPlugin;
  /** Milliseconds from anywhere; the lab itself has no clock. */
  readonly clock?: () => number;
  /** Handed the command log and every event, for a caller that writes a run file. */
  readonly onFinish?: (trace: RunTrace) => void;
}

export interface RunTrace {
  readonly commands: readonly Command[];
  readonly events: readonly DomainEvent[];
  readonly final: GameState;
}

const DEFAULT_MAX_COMMANDS = 5_000;

type Draft = { -readonly [K in keyof TurnRow]: TurnRow[K] } & { red: string[]; gray: string[]; out: string[]; resolved: boolean };

const draft = (turn: number, floor: number): Draft => ({
  turn,
  floor,
  room: "",
  kind: "",
  result: "",
  red: [],
  gray: [],
  pool: [0, 0],
  need: [],
  met: 0,
  out: [],
  resolved: false,
});

const finished = ({ resolved: _resolved, ...row }: Draft): TurnRow => row;

const began = (d: Draft): boolean => d.room !== "" || d.red.length > 0 || d.gray.length > 0;

/** The per-turn rows of a run, built one accepted command at a time. */
export class TurnRecorder {
  private readonly rows: TurnRow[] = [];
  private current: Draft;

  constructor(initial: GameState) {
    this.current = draft(Math.max(1, initial.turn), initial.floor);
  }

  onStep(before: GameState, _command: Command, after: GameState, events: readonly DomainEvent[]): void {
    for (const event of events) {
      const row = this.current;
      switch (event.type) {
        case "ROOM_FLIPPED":
          row.room = event.room.name;
          row.kind = event.room.kind;
          row.floor = before.floor;
          row.need = allThresholds(event.room).map((t) => [t.requires.oomph, t.requires.scramble] as const);
          // Who sits this room out: Down before it was faced. A held Stairwell is flipped again each turn, so this is per turn.
          row.out = CHARACTERS.filter((c) => playerOf(before, c).down);
          break;
        case "CARD_PLAYED":
          (event.character === "Red" ? row.red : row.gray).push(event.card.name);
          break;
        case "THRESHOLD_MET":
          this.resolve(before);
          row.met += 1;
          break;
        case "ROOM_CLEARED":
          this.resolve(before);
          row.result = "Clear";
          break;
        case "ROOM_FLED":
          this.resolve(before);
          row.result = "Flee";
          break;
        case "FLEE_FORBIDDEN":
          // No challenge met on a Stairwell that cannot be Fled. Under `stairwellStand: runLost` the run ends here; otherwise ROOM_HELD follows at Cleanup.
          this.resolve(before);
          row.result = "Held";
          break;
        case "TURN_ENDED":
          row.turn = event.turn;
          this.rows.push(finished(row));
          this.current = draft(event.turn + 1, after.floor);
          break;
        default:
          break;
      }
    }
  }

  /** The pool is read once, off the state the resolving command was given: the play zone is still full there. */
  private resolve(before: GameState): void {
    if (this.current.resolved) return;
    const pool = statPool(before);
    this.current.pool = [pool.oomph, pool.scramble];
    this.current.resolved = true;
  }

  result(): readonly TurnRow[] {
    return began(this.current) ? [...this.rows, finished(this.current)] : this.rows;
  }
}

export function runOne(
  seed: number,
  policy: Policy,
  content: CardContent,
  rules: RuleOptionsJson,
  options: RunOneOptions = {},
): LabRun {
  const maxCommands = options.maxCommands ?? DEFAULT_MAX_COMMANDS;
  const startedAt = options.clock?.() ?? 0;
  const [initial, initialEvents] = startGame(seed, content, rules);
  const turns = new TurnRecorder(initial);
  const feel = (options.feel ?? FEEL).createRecorder();
  const events: DomainEvent[] = options.onFinish ? [...initialEvents] : [];
  const commands: Command[] = [];

  let state = initial;
  let rng = policySeed(seed);
  let count = 0;
  let stopped: StopReason = "Budget";
  let rejection: string | null = null;
  const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

  while (count < maxCommands) {
    if (state.phase === "GameOver") break;
    let legal: readonly Command[];
    try {
      legal = legalCommands(state);
    } catch (error) {
      stopped = "Threw";
      rejection = messageOf(error);
      break;
    }
    if (legal.length === 0) {
      stopped = "NoLegalMove";
      break;
    }
    let command: Command;
    let result: Result;
    try {
      const [chosen, next] = policy.choose(state, legal, rng);
      command = chosen;
      rng = next;
      result = execute(state, command);
    } catch (error) {
      stopped = "Threw";
      rejection = messageOf(error);
      break;
    }
    if (!result.ok) {
      stopped = "Rejected";
      rejection = `${command.type}: ${result.reason.message}`;
      break;
    }
    count += 1;
    turns.onStep(state, command, result.state, result.events);
    feel.onStep(state, command, result.state, result.events, legal);
    if (options.onFinish) {
      commands.push(command);
      events.push(...result.events);
    }
    state = result.state;
  }
  if (state.phase === "GameOver") stopped = "GameOver";
  options.onFinish?.({ commands, events, final: state });
  const outcome = state.outcome ?? "Unfinished";

  return {
    seed,
    outcome,
    stopped,
    rejection,
    floor: state.floor,
    turns: state.turn,
    commands: count,
    ms: options.clock ? Math.round(options.clock() - startedAt) : 0,
    turnRows: turns.result(),
    feel: feel.result({ seed, policy: policy.name, stopped }),
  };
}
