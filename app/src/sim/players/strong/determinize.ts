/* Honest information: what a search may look at.
 *
 * Two people at the table see both hands, the discard and Exhaust piles, the
 * play zone, the rooms pile, every revealed card and how many cards each pile
 * holds. They do not see the order of a face-down pile, and they cannot predict
 * a shuffle. `determinize` makes a copy of the state that carries exactly that
 * much: every face-down pile is put in a canonical order (sorted by id, so the
 * order it really lies in leaves no trace) and then shuffled with the player's
 * own rng, and the engine's seed is replaced. A search runs on the copy.
 *
 * `visibleKey` is the same promise as a string: two states that differ only in
 * what is hidden have the same key.
 */

import { nextRandom } from "@domain/rng";
import type { GameState, PlayerState } from "@domain/types";
import type { Rng } from "../../rng";

interface HasId {
  readonly id: string;
}

function shuffled<T extends HasId>(items: readonly T[], rng: Rng): readonly [T[], Rng] {
  const out = [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let s = rng;
  for (let i = out.length - 1; i > 0; i--) {
    const [v, next] = nextRandom(s);
    s = next;
    const j = Math.floor(v * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return [out, s];
}

/** The ids of everything a question on the table is showing: those cards are face up where they lie. */
function shown(state: GameState): Set<string> {
  const out = new Set<string>();
  const walk = (value: unknown, depth: number): void => {
    if (value === null || typeof value !== "object" || depth > 8) return;
    if (Array.isArray(value)) {
      for (const item of value) walk(item, depth + 1);
      return;
    }
    const record = value as Record<string, unknown>;
    if (typeof record["id"] === "string") out.add(record["id"]);
    for (const key of Object.keys(record)) walk(record[key], depth + 1);
  };
  walk(state.pending, 0);
  walk(state.thisTurn.questions, 0);
  walk(state.unfinishedPlay, 0);
  return out;
}

/**
 * A copy with every hidden order replaced by one drawn from `rng`. A card a
 * pending question has turned face up (revealed rooms, a Level Up's three, a
 * Peek) stays where it lies: the table can see it there.
 */
export function determinize(state: GameState, rng: Rng): readonly [GameState, Rng] {
  let s = rng;
  const faceUp = shown(state);
  const pile = <T extends HasId>(items: readonly T[]): T[] => {
    const hidden = items.filter((x) => !faceUp.has(x.id));
    const [mixed, next] = shuffled(hidden, s);
    s = next;
    if (hidden.length === items.length) return mixed;
    let at = 0;
    return items.map((x) => (faceUp.has(x.id) ? x : (mixed[at++] as T)));
  };
  const player = (p: PlayerState): PlayerState => ({ ...p, deck: pile(p.deck) });
  const Red = player(state.Red);
  const Gray = player(state.Gray);
  const floorDeck = pile(state.floorDeck);
  const pools = {
    ...state.pools,
    Red: pile(state.pools.Red),
    Gray: pile(state.pools.Gray),
    goodStuff: pile(state.pools.goodStuff),
    badStuff: pile(state.pools.badStuff),
  };
  // The supply is printed, not hidden, but its order feeds the next floor's shuffle.
  const roomSupply = [...state.roomSupply].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const [v, next] = nextRandom(s);
  const seed = Math.floor(v * 0x7fffffff) | 0;
  return [{ ...state, Red, Gray, floorDeck, pools, roomSupply, seed }, next];
}

const names = (cards: readonly { readonly name: string }[]): string =>
  cards
    .map((c) => c.name)
    .sort()
    .join(",");

const ids = (cards: readonly HasId[]): string =>
  cards
    .map((c) => c.id)
    .sort()
    .join(",");

function playerKey(p: PlayerState): string {
  return `${ids(p.hand)}|${String(p.deck.length)}|${ids(p.discard)}|${ids(p.exhaust)}|${String(p.down)}|${String(p.drewThisTurn)}`;
}

/** Everything the table can see, and nothing it cannot. */
export function visibleKey(s: GameState): string {
  return [
    s.phase,
    String(s.floor),
    String(s.turn),
    playerKey(s.Red),
    playerKey(s.Gray),
    s.playZone.map((p) => `${p.owner}:${p.card.id}`).join(","),
    String(s.scrapyard.length),
    s.activeRoom?.id ?? "",
    ids(s.floorDeck),
    ids(s.cleared),
    `${String(s.pools.Red.length)},${String(s.pools.Gray.length)},${String(s.pools.goodStuff.length)},${String(s.pools.badStuff.length)}`,
    JSON.stringify([s.pending, s.resolution, s.thisTurn, s.outcome]),
    openFields(s),
  ].join("#");
}

/** Fields a rule switch has added to the state: all of them are on the table, face up. */
const KNOWN = new Set([
  "seed", "simplified", "floor", "turn", "phase", "floorDeck", "activeRoom", "cleared", "roomSupply", "Red", "Gray",
  "playZone", "scrapyard", "pools", "pending", "unfinishedPlay", "resolution", "thisTurn", "outcome", "rules",
]);

function openFields(s: GameState): string {
  const record = s as unknown as Record<string, unknown>;
  let out = "";
  for (const key of Object.keys(record).sort()) {
    if (!KNOWN.has(key)) out += `${key}=${JSON.stringify(record[key])};`;
  }
  return out;
}

function searchPlayerKey(p: PlayerState): string {
  return `${names(p.hand)}|${p.deck.map((c) => c.name).join(",")}|${names(p.discard)}|${names(p.exhaust)}|${String(p.down)}|${String(p.drewThisTurn)}`;
}

/**
 * The key a search dedupes on inside one determinized world: card copies of
 * the same name are interchangeable, so they are keyed by name, and the deck
 * order (the world's own guess) is part of it.
 */
export function searchKey(s: GameState): string {
  return [
    s.phase,
    String(s.seed),
    searchPlayerKey(s.Red),
    searchPlayerKey(s.Gray),
    s.playZone
      .map((p) => `${p.owner}:${p.card.name}`)
      .sort()
      .join(","),
    names(s.scrapyard),
    s.activeRoom?.id ?? "",
    `${String(s.pools.goodStuff.length)},${String(s.pools.badStuff.length)}`,
    JSON.stringify([s.pending, s.thisTurn]),
    openFields(s),
  ].join("#");
}
