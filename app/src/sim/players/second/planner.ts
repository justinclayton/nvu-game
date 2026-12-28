/* The turn planner: every line of play the two hands allow, counted exactly.
 *
 * From a Play-phase state in one determinized world, walk `legalCommands` and
 * `execute` depth first. Two lines that reach the same table (same hands, same
 * piles, same pool) are one node, and two copies of a card are one card, so the
 * walk is over sets of cards played and paid, not over orders: the subset
 * search a person does when they ask "what is the cheapest way to Clear this".
 *
 * Every way the Play phase can end is a candidate. Each is scored where it
 * lands (`worth`, which counts what the outcome still owes), and the best few
 * are then played out through the outcome's own choices to the next Turn
 * Start and scored again there. The best one's commands are the plan.
 *
 * Nothing here knows a command by name except that the Play phase is where a
 * turn is planned: a command type the planner has never seen is one more edge.
 */

import { execute } from "@domain/engine";
import type { Command, GameState, PlayerState } from "@domain/types";
import { legalCommands } from "../../moves";
import { heapKey, orderKey } from "./hash";

export interface Plan {
  readonly value: number;
  /** The commands from the planned state to the end of the Play phase, in order. */
  readonly commands: readonly Command[];
  /** The table expected after each command, hidden piles as heaps. */
  readonly expected: readonly string[];
  /** Engine calls spent. */
  readonly calls: number;
}

export interface PlannerOptions {
  /** Engine calls the walk may spend. */
  readonly budget: number;
  /** Candidates played out to the next Turn Start. */
  readonly finalists: number;
}

/**
 * Where a command leads, or null when the engine refuses it or cannot read it.
 * A rule switch may put a command on the legal list that this engine build
 * does not know; the player treats it as not on offer rather than fall over.
 */
export function attempt(s: GameState, command: Command): GameState | null {
  try {
    const result = execute(s, command);
    return result.ok ? result.state : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------- the keys */

const playerKey = (p: PlayerState, deckOrder: boolean): string =>
  `${heapKey(p.hand)}|${deckOrder ? orderKey(p.deck) : heapKey(p.deck)}|${heapKey(p.discard)}|${heapKey(p.exhaust)}|${p.down ? "d" : ""}${String(p.drewThisTurn)}`;

/**
 * A table as a string. With `deckOrder` off, face-down piles are heaps, which
 * is all the real table shows; with it on, a world's own deck order counts.
 */
export function tableKey(s: GameState, deckOrder: boolean): string {
  const red: { readonly name: string }[] = [];
  const gray: { readonly name: string }[] = [];
  for (const p of s.playZone) (p.owner === "Red" ? red : gray).push(p.card);
  return [
    s.phase,
    String(s.floor),
    String(s.turn),
    playerKey(s.Red, deckOrder),
    playerKey(s.Gray, deckOrder),
    heapKey(red),
    heapKey(gray),
    String(s.scrapyard.length),
    s.activeRoom?.id ?? "",
    String(s.pools.goodStuff.length),
    String(s.pools.badStuff.length),
    s.pending ? JSON.stringify(s.pending) : "",
    JSON.stringify(s.thisTurn),
    s.unfinishedPlay ? "u" : "",
  ].join("#");
}

/* -------------------------------------------------------- equal commands */

/** Card id to card name, for telling two copies of a card apart from two cards. */
export function nameIndex(s: GameState): ReadonlyMap<string, string> {
  const index = new Map<string, string>();
  const note = (cards: readonly { readonly id: string; readonly name: string }[]) => {
    for (const c of cards) index.set(c.id, c.name);
  };
  for (const p of [s.Red, s.Gray]) {
    note(p.hand);
    note(p.deck);
    note(p.discard);
    note(p.exhaust);
  }
  note(s.playZone.map((p) => p.card));
  note(s.pools.Red);
  note(s.pools.Gray);
  note(s.pools.goodStuff);
  note(s.pools.badStuff);
  note(s.floorDeck);
  return index;
}

/** A command with every card id replaced by the card's name: equal for two copies of one card. */
export function commandShape(command: Command, index: ReadonlyMap<string, string>): string {
  return JSON.stringify(command, (_key, value: unknown) => {
    if (typeof value === "string") return index.get(value) ?? value;
    if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
      return (value as string[]).map((v) => index.get(v) ?? v).sort();
    }
    return value;
  });
}

/** The legal commands with copies of the same choice folded into one. */
export function distinct(s: GameState, legal: readonly Command[]): readonly Command[] {
  if (legal.length < 2) return legal;
  let index: ReadonlyMap<string, string> | null = null;
  let hands: Map<string, string> | null = null;
  const seen = new Set<string>();
  const out: Command[] = [];
  for (const command of legal) {
    let shape: string;
    if (command.type === "PLAY_CARD") {
      if (!hands) {
        hands = new Map();
        for (const card of s.Red.hand) hands.set(card.id, card.name);
        for (const card of s.Gray.hand) hands.set(card.id, card.name);
      }
      const held = hands;
      const pay = command.payWith.map((id) => held.get(id) ?? id);
      if (pay.length > 1) pay.sort();
      shape = `P|${command.character}|${held.get(command.cardId) ?? command.cardId}|${pay.join(",")}`;
    } else if (command.type === "ORDER_CARDS" || command.type === "CHOOSE_ROOM" || command.type === "END_PLAY") {
      // The order rooms go under the floor deck is a real choice; keep those apart.
      shape = JSON.stringify(command);
    } else {
      index ??= nameIndex(s);
      shape = commandShape(command, index);
    }
    if (seen.has(shape)) continue;
    seen.add(shape);
    out.push(command);
  }
  return out;
}

/**
 * The plays most likely to matter first, so a walk cut short by its budget has
 * already seen them: the most printed stats played for the least printed stats
 * paid. Only the order changes; nothing is dropped.
 */
function promising(s: GameState, legal: readonly Command[]): readonly Command[] {
  if (legal.length < 3) return legal;
  const stats = new Map<string, number>();
  for (const card of s.Red.hand) stats.set(card.id, card.oomph + card.scramble);
  for (const card of s.Gray.hand) stats.set(card.id, card.oomph + card.scramble);
  const rank = (command: Command): number => {
    if (command.type !== "PLAY_CARD") return 0;
    let paid = 0;
    for (const id of command.payWith) paid += 1 + (stats.get(id) ?? 0);
    return (stats.get(command.cardId) ?? 0) - 0.75 * paid;
  };
  return legal
    .map((command, i) => ({ command, i, rank: rank(command) }))
    .sort((a, b) => b.rank - a.rank || a.i - b.i)
    .map((x) => x.command);
}

/* -------------------------------------------------------------- the walk */

/** One step of a line of play, linked back to the step before it. */
interface Step {
  readonly command: Command;
  readonly state: GameState;
  readonly before: Step | null;
}

interface Candidate {
  readonly last: Step;
  readonly length: number;
  readonly score: number;
}

export interface PlannerHooks {
  readonly worth: (s: GameState) => number;
  /** Play a state's pending choices out to the next Turn Start and score it there. */
  readonly settle: (s: GameState) => number;
}

export function plan(start: GameState, options: PlannerOptions, hooks: PlannerHooks): Plan {
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  let calls = 0;

  const visit = (s: GameState, before: Step | null, length: number): void => {
    const key = tableKey(s, true);
    if (seen.has(key)) return;
    seen.add(key);
    const legal = promising(s, distinct(s, legalCommands(s)));
    // Ending the phase first: every node offers a candidate before the budget can run out.
    for (const pass of [0, 1]) {
      for (const command of legal) {
        if ((command.type === "END_PLAY") !== (pass === 0)) continue;
        if (pass === 1 && calls >= options.budget) return;
        const next = attempt(s, command);
        calls++;
        if (!next) continue;
        const step: Step = { command, state: next, before };
        if (next.phase === "Play") visit(next, step, length + 1);
        else candidates.push({ last: step, length: length + 1, score: hooks.worth(next) });
      }
    }
  };
  visit(start, null, 0);

  if (candidates.length === 0) return { value: hooks.worth(start), commands: [], expected: [], calls };

  // Fewer commands first on a tie: the same result with less spent.
  candidates.sort((a, b) => b.score - a.score || a.length - b.length);
  let best: Candidate | null = null;
  let bestValue = -Infinity;
  for (const candidate of candidates.slice(0, Math.max(1, options.finalists))) {
    const value = options.finalists > 0 ? hooks.settle(candidate.last.state) : candidate.score;
    if (value > bestValue) {
      best = candidate;
      bestValue = value;
    }
  }
  const chosen = best ?? (candidates[0] as Candidate);
  const steps: Step[] = [];
  for (let step: Step | null = chosen.last; step; step = step.before) steps.unshift(step);
  return {
    value: bestValue,
    commands: steps.map((x) => x.command),
    expected: steps.map((x) => tableKey(x.state, false)),
    calls,
  };
}
