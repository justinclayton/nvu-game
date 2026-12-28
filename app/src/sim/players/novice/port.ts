/* Everything the novice player asks of the engine, in one place.
 *
 * The player decides by executing commands on a copy of the table and by
 * reading what two people at the table can see. It reaches the rules only
 * through this file, so that the same player can be pointed at another build
 * of the engine (an older commit, for calibration against a recorded
 * playtest) by swapping this one module for an adapter.
 */

import { execute as engineExecute } from "@domain/engine";
import { allThresholds, statPool } from "@domain/queries";
import type { Card, Character, Command, DomainEvent, GameState, Room } from "@domain/types";
import { legalCommands } from "../../moves";

export type { Card, Character, Command, GameState, Room };

export const CHARACTERS: readonly Character[] = ["Red", "Gray"];

export interface Stats {
  readonly oomph: number;
  readonly scramble: number;
}

/** One printed line of a room, as far as the player reads it. */
export interface Line {
  readonly requires: Stats;
  readonly clears: boolean;
  readonly ascends: boolean;
  readonly effects: readonly PrintedEffect[];
}

/** A printed room effect, read loosely: the player only counts heads and amounts. */
export interface PrintedEffect {
  readonly type: string;
  readonly who?: string;
  readonly amount?: number;
  readonly count?: number;
}

export interface Step {
  readonly state: GameState;
  readonly events: readonly DomainEvent[];
}

/** Null when the rules refuse the command or the engine throws on the made-up copy. */
export function tryExecute(state: GameState, command: Command): Step | null {
  try {
    const result = engineExecute(state, command);
    return result.ok ? { state: result.state, events: result.events } : null;
  } catch {
    return null;
  }
}

export function legal(state: GameState): readonly Command[] {
  try {
    return legalCommands(state);
  } catch {
    return [];
  }
}

export const poolOf = (state: GameState): Stats => statPool(state);

export const linesOf = (room: Room): readonly Line[] => allThresholds(room);

export const fleeEffectsOf = (room: Room): readonly PrintedEffect[] => room.flee.effects;

export const isStairwell = (room: Room): boolean => room.kind === "stairwell";

/**
 * Every room lying face up that a move could name: the ones revealed for a
 * choice and any Stairwell set aside in view. A build of the rules without
 * one of these places simply has none there.
 */
export function roomsInView(state: GameState): readonly Room[] {
  const loose = state as { readonly stairwells?: readonly Room[] };
  const pending = state.pending as { readonly options?: readonly unknown[]; readonly stairwells?: readonly Room[] } | null;
  const isRoom = (x: unknown): x is Room => typeof x === "object" && x !== null && "flee" in x;
  return [...(pending?.options ?? []).filter(isRoom), ...(pending?.stairwells ?? []), ...(loose.stairwells ?? [])];
}

/** What a turn's events say happened to the room. */
export interface TurnDigest {
  readonly cleared: boolean;
  readonly fled: boolean;
  readonly ascended: boolean;
}

export function digest(events: readonly DomainEvent[]): TurnDigest {
  let cleared = false;
  let fled = false;
  let ascended = false;
  for (const e of events) {
    if (e.type === "ROOM_CLEARED") cleared = true;
    else if (e.type === "ROOM_FLED") fled = true;
    else if (e.type === "FLOOR_CLEARED") ascended = true;
  }
  return { cleared, fled, ascended };
}

/* ------------------------------------------------------- the hidden piles */

type Item = { readonly id: string };

interface HiddenPile {
  readonly get: (s: GameState) => readonly Item[];
  readonly set: (s: GameState, items: readonly Item[]) => GameState;
}

/**
 * Every pile whose order nobody at the table can see. The player re-deals all
 * of them before it looks at anything, so nothing it decides can depend on the
 * order the engine holds.
 */
const HIDDEN: readonly HiddenPile[] = [
  { get: (s) => s.Red.deck, set: (s, x) => ({ ...s, Red: { ...s.Red, deck: x as readonly Card[] } }) },
  { get: (s) => s.Gray.deck, set: (s, x) => ({ ...s, Gray: { ...s.Gray, deck: x as readonly Card[] } }) },
  { get: (s) => s.floorDeck, set: (s, x) => ({ ...s, floorDeck: x as readonly Room[] }) },
  { get: (s) => s.roomSupply, set: (s, x) => ({ ...s, roomSupply: x as readonly Room[] }) },
  { get: (s) => s.pools.Red, set: (s, x) => ({ ...s, pools: { ...s.pools, Red: x as readonly Card[] } }) },
  { get: (s) => s.pools.Gray, set: (s, x) => ({ ...s, pools: { ...s.pools, Gray: x as readonly Card[] } }) },
  {
    get: (s) => s.pools.goodStuff,
    set: (s, x) => ({ ...s, pools: { ...s.pools, goodStuff: x as readonly Card[] } }),
  },
  {
    get: (s) => s.pools.badStuff,
    set: (s, x) => ({ ...s, pools: { ...s.pools, badStuff: x as readonly Card[] } }),
  },
];

export const hiddenPiles = (): readonly HiddenPile[] => HIDDEN;

/** The parts of the state that hold cards turned face up for a choice still open. */
export const shownParts = (state: GameState): readonly unknown[] => [
  state.pending,
  state.resolution,
  state.thisTurn,
  state.unfinishedPlay,
];

/** The engine's own randomness, which the player must not read: replaced before any look ahead. */
export const withEngineSeed = (state: GameState, seed: number): GameState => ({ ...state, seed });
