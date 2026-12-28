/* Honest information: what two people at the table can see, and nothing else.
 *
 * The engine's state holds every face-down pile in its true order and the seed
 * the next shuffle will use. This player never plans on either. Before it looks
 * at anything, `canonical` puts every face-down pile into an order that depends
 * only on which cards are in it (sorted by id) and overwrites the seed, so two
 * states that differ only in hidden order become the same value. `determinize`
 * then deals those piles out again with the player's own rng: one world the
 * table cannot rule out, in which the planner may call `execute` freely.
 *
 * Cards a pending choice is showing (the revealed rooms, a Level Up's three,
 * a Good Stuff spread, a Peek) are face up while they still sit in their pile;
 * they keep their places and only the cards around them are re-dealt.
 */

import { shuffle } from "@domain/rng";
import type { Card, GameState, Room } from "@domain/types";
import type { Rng } from "../../rng";

/** Every id a pending choice shows: those cards are face up, wherever they lie. */
function shownIds(value: unknown, out: Set<string>, depth = 0): void {
  if (depth > 8 || value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) shownIds(item, out, depth + 1);
    return;
  }
  const record = value as Record<string, unknown>;
  if (typeof record["id"] === "string") out.add(record["id"]);
  for (const key of Object.keys(record)) shownIds(record[key], out, depth + 1);
}

type Dealer = <T extends { readonly id: string }>(hidden: readonly T[]) => readonly T[];

/** Re-deal the face-down cards of a pile, leaving the shown ones where they are. */
function redeal<T extends { readonly id: string }>(
  pile: readonly T[],
  shown: ReadonlySet<string>,
  deal: Dealer,
): readonly T[] {
  if (pile.length < 2) return pile;
  const hidden = deal(pile.filter((c) => !shown.has(c.id)));
  let next = 0;
  return pile.map((c) => (shown.has(c.id) ? c : (hidden[next++] as T)));
}

function remap(state: GameState, deal: Dealer, seed: number): GameState {
  const shown = new Set<string>();
  shownIds(state.pending, shown);
  return {
    ...state,
    seed,
    floorDeck: redeal<Room>(state.floorDeck, shown, deal),
    Red: { ...state.Red, deck: redeal<Card>(state.Red.deck, shown, deal) },
    Gray: { ...state.Gray, deck: redeal<Card>(state.Gray.deck, shown, deal) },
    pools: {
      Red: redeal<Card>(state.pools.Red, shown, deal),
      Gray: redeal<Card>(state.pools.Gray, shown, deal),
      goodStuff: redeal<Card>(state.pools.goodStuff, shown, deal),
      badStuff: redeal<Card>(state.pools.badStuff, shown, deal),
    },
  };
}

const byId = <T extends { readonly id: string }>(items: readonly T[]): readonly T[] =>
  [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/**
 * The state with everything hidden forgotten: face-down piles sorted by id, the
 * seed zeroed. Any two states the table cannot tell apart map to the same value.
 */
export function canonical(state: GameState): GameState {
  return remap(state, byId, 0);
}

/** One world the table cannot rule out: the canonical state's hidden piles dealt with the player's rng. */
export function determinize(canon: GameState, rng: Rng): readonly [GameState, Rng] {
  let seed = rng;
  const deal: Dealer = (hidden) => {
    const [dealt, next] = shuffle(hidden, seed);
    seed = next;
    return dealt;
  };
  const world = remap(canon, deal, 0);
  // The world's own seed is the player's too: what the engine shuffles next is unknown.
  const [, after] = shuffle([0, 1, 2], seed);
  return [{ ...world, seed: after }, after];
}
