/* How the pair sizes up the table: a count of what they have and what they lost.
 *
 * Nothing here knows a rule. It counts cards by pile and by printed kind, so
 * a rule the player has never seen is judged by what it does to these counts.
 */

import type { NoviceParams } from "./levels";
import { CHARACTERS, type Card, type Character, type GameState, type PrintedEffect, type Stats } from "./port";

export interface Holdings {
  /** Cards still in the cycle: deck, hand, discard pile and own side of the play zone. */
  readonly live: number;
  readonly exhausted: number;
  readonly bad: number;
  readonly good: number;
  /** Character cards that are not starters. */
  readonly rewards: number;
  readonly hand: number;
}

export function liveCards(state: GameState, c: Character): readonly Card[] {
  const p = state[c];
  return [...p.deck, ...p.hand, ...p.discard, ...state.playZone.filter((x) => x.owner === c).map((x) => x.card)];
}

export function holdingsOf(state: GameState, c: Character): Holdings {
  const cards = liveCards(state, c);
  return {
    live: cards.length,
    exhausted: state[c].exhaust.length,
    bad: cards.filter((x) => x.kind === "bad_stuff").length,
    good: cards.filter((x) => x.kind === "good_stuff").length,
    rewards: cards.filter((x) => x.kind === "player" && !x.starter).length,
    hand: state[c].hand.length,
  };
}

export const VALUES = {
  clear: 5,
  ascend: 14,
  victory: 1000,
  defeat: -200,
  /** A character Down while the run goes on, under a rule that allows it. */
  down: -60,
  /** What the pair expects of a room they have not seen yet. */
  unseen: 3,
  exhaust: 2,
  bad: 2.5,
  good: 3,
  reward: 4,
  scrap: 1,
  kept: 0.5,
  stale: 0.6,
  wasted: 1,
} as const;

/** What one lost card weighs for a character holding `live` cards. */
export const exhaustWeight = (live: number, params: NoviceParams): number =>
  VALUES.exhaust * (1 + (params.staminaCare * 8) / (live + 2));

/**
 * The change from `before` to `after` as one number: cards lost for good,
 * Stuff and rewards gained. Hand cards kept count a little, by `payCare`.
 */
export function changeValue(before: GameState, after: GameState, params: NoviceParams, healed: boolean): number {
  let value = 0;
  for (const c of CHARACTERS) {
    const a = holdingsOf(before, c);
    const b = holdingsOf(after, c);
    if (!healed) {
      value -= Math.max(0, b.exhausted - a.exhausted) * exhaustWeight(a.live, params);
      value += b.hand * VALUES.kept * params.payCare;
    }
    value -= (b.bad - a.bad) * VALUES.bad;
    value += (b.good - a.good) * VALUES.good;
    value += (b.rewards - a.rewards) * VALUES.reward;
  }
  if (after.outcome === "Victory") value += VALUES.victory;
  else if (after.outcome !== null) value += VALUES.defeat;
  else value += VALUES.down * CHARACTERS.filter((c) => after[c].down && !before[c].down).length;
  return value;
}

/** A printed outcome or Flee line as one number, read off the card before anything is played. */
export function effectsValue(effects: readonly PrintedEffect[], state: GameState, params: NoviceParams): number {
  let value = 0;
  for (const e of effects) {
    const heads = e.who === "both" ? 2 : 1;
    const n = e.amount ?? e.count ?? 1;
    const thinnest = Math.min(...CHARACTERS.map((c) => holdingsOf(state, c).live));
    if (e.type === "ExhaustFromDeck") value -= heads * n * exhaustWeight(thinnest, params);
    else if (e.type === "DealBadStuff") value -= heads * n * VALUES.bad;
    else if (e.type === "TakeGoodStuff") value += heads * n * VALUES.good;
    else if (e.type === "LevelUp") value += heads * VALUES.reward;
    else if (e.type === "ScrapFromHandOrDiscard") value += heads * VALUES.scrap;
  }
  return value;
}

export const shortfall = (pool: Stats, requires: Stats): Stats => ({
  oomph: Math.max(0, requires.oomph - pool.oomph),
  scramble: Math.max(0, requires.scramble - pool.scramble),
});

export const sizeOf = (s: Stats): number => s.oomph + s.scramble;

/** How much of a card's printed stats would close this shortfall. */
export const printedToward = (card: Card, need: Stats): number =>
  Math.min(card.oomph, need.oomph) + Math.min(card.scramble, need.scramble);
