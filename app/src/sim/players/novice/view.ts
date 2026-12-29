/* What the pair can see: the table with every face-down pile re-dealt.
 *
 * The player never looks at the engine's state directly. It looks at a copy
 * in which each hidden pile has been put in a fixed order and then shuffled
 * with the player's own seed, and the engine's seed has been replaced. Two
 * states that differ only in the order of hidden piles give the same copy,
 * so no choice can lean on an order nobody at the table could know.
 *
 * Cards turned face up for a choice that is still open (three revealed rooms,
 * a Level Up's three cards) stay where they are: the engine reads them from
 * their pile, and they are not hidden.
 */

import { shuffle } from "@domain/rng";
import type { Rng } from "../../rng";
import { mix } from "./noise";
import { hiddenPiles, shownParts, withEngineSeed, type GameState } from "./port";

function collectIds(value: unknown, into: Set<string>, depth = 0): void {
  if (value === null || typeof value !== "object" || depth > 8) return;
  if (Array.isArray(value)) {
    for (const v of value) collectIds(v, into, depth + 1);
    return;
  }
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (key === "id" && typeof v === "string") into.add(v);
    else collectIds(v, into, depth + 1);
  }
}

export function tableView(state: GameState, rng: Rng): GameState {
  const shown = new Set<string>();
  for (const part of shownParts(state)) collectIds(part, shown);

  let view = state;
  let seed = mix(rng, "deal");
  for (const pile of hiddenPiles()) {
    const items = pile.get(view);
    if (items.length < 2) continue;
    const loose = items.filter((x) => !shown.has(x.id)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const [dealt, next] = shuffle(loose, seed);
    seed = next;
    let i = 0;
    view = pile.set(
      view,
      items.map((x) => (shown.has(x.id) ? x : (dealt[i++] as typeof x))),
    );
  }
  return withEngineSeed(view, mix(rng, "engine"));
}
