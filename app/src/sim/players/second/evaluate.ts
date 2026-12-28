/* The judgement: one number for how well the team stands.
 *
 * Nothing here looks ahead. The planner and the chooser call `execute` to see
 * where a command leads; this file says how good the place is. It reads piles
 * as heaps of cards, never as orders, and it reads rooms as printed.
 *
 * The number is built from five things a person at the table weighs:
 *
 *   power      what the two decks can put in the pool on an average turn,
 *              worked out as a fractional knapsack over each deck: five hand
 *              slots, each card taking one slot plus its cost, best stats per
 *              slot first. Thinning the deck and taking a better card both
 *              show up here, which is the whole reward-drafting model.
 *   rooms      what is still to be had on this floor and the next: for every
 *              room in the floor deck, the chance the decks can Clear it times
 *              what its outcome is worth. Ascending gives these up, so the
 *              team stays to farm a floor it can farm and leaves one it cannot.
 *   stamina    the deck is the HP. A short deck is punished steeply.
 *   hand       cards carry over, so a strong card held is worth more than the
 *              same card in the discard pile.
 *   floor      each Ascend, and the run's end.
 */

import type { RoomEffect } from "@domain/printed";
import { HAND_CAP, tierOf } from "@domain/setup";
import type { Card, Character, GameState, Room, Threshold } from "@domain/types";
import { CHARACTERS } from "@domain/verbs";
import { addSums, heapKey, heapSum, sumKey } from "./hash";
import type { Profile, Profiles } from "./profile";

export interface Weights {
  /** Per point of team Oomph or Scramble a turn, counting every card owned. */
  readonly power: number;
  /** Extra per point both stats reach together. */
  readonly balance: number;
  /** Per floor climbed. */
  readonly floor: number;
  /** What one Level Up is expected to be worth. */
  readonly levelUp: number;
  readonly goodStuff: number;
  readonly scrap: number;
  readonly badStuff: number;
  /** Per card a room's line Exhausts. */
  readonly exhaust: number;
  /** Below this many live cards the stamina penalty starts. */
  readonly staminaFloor: number;
  readonly stamina: number;
  /** Per point of a held card's stats-per-slot above its deck's average. */
  readonly hand: number;
  /** How sharply the chance to Clear falls once a line asks for more than the decks average. */
  readonly sharpness: number;
  /** Each room keyword is taken to cost this share of the team's output. */
  readonly keyword: number;
  /** The share of a next-floor room's worth counted today. */
  readonly nextFloor: number;
}

export const DEFAULT_WEIGHTS: Weights = {
  power: 1,
  balance: 0.5,
  floor: 3,
  levelUp: 1.2,
  goodStuff: 1.2,
  scrap: 0.6,
  badStuff: 0.8,
  exhaust: 0.35,
  staminaFloor: 7,
  stamina: 0.6,
  hand: 0.25,
  sharpness: 6,
  keyword: 0.1,
  nextFloor: 1,
};

const WIN = 1e6;

/* ----------------------------------------------------------- the cards */

/** Cards a pending choice has handed over that have not reached a pile yet. */
function inLimbo(state: GameState, c: Character): readonly Card[] {
  const pending = state.pending as unknown as {
    readonly levelUp?: { readonly character?: Character; readonly taken?: Card | null };
    readonly goodStuff?: { readonly spreads?: readonly { readonly character: Character }[]; readonly picked?: readonly (Card | null)[] };
    readonly spreads?: readonly { readonly character: Character }[];
    readonly picked?: readonly (Card | null)[];
  } | null;
  if (!pending) return [];
  const out: Card[] = [];
  const taken = pending.levelUp?.taken;
  if (taken && pending.levelUp?.character === c) out.push(taken);
  const spreads = pending.spreads ?? pending.goodStuff?.spreads ?? [];
  const picked = pending.picked ?? pending.goodStuff?.picked ?? [];
  picked.forEach((card, i) => {
    if (card && spreads[i]?.character === c) out.push(card);
  });
  return out;
}

/** The cards a character can still draw and play this floor. */
export function liveCards(state: GameState, c: Character): readonly Card[] {
  const p = state[c];
  if (p.down) return [];
  return [...p.hand, ...p.deck, ...p.discard, ...state.playZone.filter((x) => x.owner === c).map((x) => x.card), ...inLimbo(state, c)];
}

/* ------------------------------------------------------------ the power */

export interface Output {
  readonly oomph: number;
  readonly scramble: number;
}

interface Slot {
  readonly use: number;
  readonly value: number;
}

/** A deck's average turn toward one stat: fill the hand's slots, best value per slot first. */
function knapsack(profiles: readonly Profile[], stat: "oomph" | "scramble", hand: number): number {
  const n = profiles.length;
  if (n === 0) return 0;
  const share = Math.min(1, hand / n);
  let slots = hand;
  let total = 0;
  const playable: Slot[] = [];
  for (const p of profiles) {
    const held = stat === "oomph" ? p.heldOomph : p.heldScramble;
    const played = stat === "oomph" ? p.oomph : p.scramble;
    if (p.dead) {
      // It sits in the hand, pays for nothing, and drags whatever it drags.
      slots -= share;
      total += share * Math.min(0, held);
      continue;
    }
    if (held > 0 && held >= played) {
      playable.push({ use: 1, value: held });
      continue;
    }
    const use = 1 + p.cost - p.draws;
    if (use <= 0) {
      // It pays for itself in cards: playing it frees slots.
      slots += share * -use;
      total += share * played;
      continue;
    }
    if (played > 0) playable.push({ use, value: played });
  }
  playable.sort((a, b) => b.value / b.use - a.value / a.use);
  for (const item of playable) {
    if (slots <= 0) break;
    const want = share * item.use;
    const take = Math.min(want, slots);
    total += (take / item.use) * item.value;
    slots -= take;
  }
  return Math.max(0, total);
}

export function outputOf(state: GameState, profiles: Profiles, cards: readonly Card[], key: string = heapKey(cards)): Output {
  const found = profiles.outputs.get(key);
  if (found) return found;
  const ps = cards.map((card) => profiles.of(state, card));
  const output = { oomph: knapsack(ps, "oomph", HAND_CAP), scramble: knapsack(ps, "scramble", HAND_CAP) };
  profiles.outputs.set(key, output);
  return output;
}

const add = (a: Output, b: Output): Output => ({ oomph: a.oomph + b.oomph, scramble: a.scramble + b.scramble });

/* ------------------------------------------------------------ the rooms */

/** A room line's printed consequences as one number. */
export function effectsWorth(effects: readonly RoomEffect[], w: Weights): number {
  let value = 0;
  for (const e of effects) {
    const heads = e.who === "both" ? 2 : 1;
    switch (e.type) {
      case "ExhaustFromDeck":
        value -= heads * e.amount * w.exhaust;
        break;
      case "DealBadStuff":
        value -= heads * e.count * w.badStuff;
        break;
      case "TakeGoodStuff":
        value += heads * e.count * w.goodStuff;
        break;
      case "LevelUp":
        value += heads * w.levelUp;
        break;
      case "ScrapFromHandOrDiscard":
        value += heads * w.scrap;
        break;
      default:
        break;
    }
  }
  return value;
}

/** The chance the decks meet a line on a turn they try: 1/2 when it asks exactly their average. */
function chanceOf(t: Threshold, team: Output, w: Weights, keywords: number): number {
  const scale = Math.max(0.1, 1 - w.keyword * keywords);
  const ask =
    (t.requires.oomph > 0 ? t.requires.oomph / Math.max(0.5, team.oomph * scale) : 0) +
    (t.requires.scramble > 0 ? t.requires.scramble / Math.max(0.5, team.scramble * scale) : 0);
  return 1 / (1 + Math.exp((ask - 1) * w.sharpness));
}

/** What a room still in a floor deck is worth to these decks. */
export function roomWorth(room: Room, team: Output, w: Weights): number {
  let best = 0;
  for (const challenge of room.challenges) {
    for (const t of challenge.thresholds) {
      if (!t.clears && !t.ascends) continue;
      const worth = effectsWorth(t.effects, w) + (t.ascends ? w.floor : 0);
      best = Math.max(best, chanceOf(t, team, w, room.keywords.length) * worth);
    }
  }
  return best;
}

/* -------------------------------------------------------- what is owed */

/** What the turn's outcome has promised and not yet handed over. */
function owed(state: GameState, w: Weights): number {
  let value = 0;
  const resolution = state.resolution;
  if (resolution && state.phase !== "GameOver") {
    value += effectsWorth(resolution.effects, w);
    for (const t of resolution.waiting) value += effectsWorth(t.effects, w);
    if (resolution.ascends) value += w.floor;
  }
  const pending = state.pending as unknown as {
    readonly kind?: string;
    readonly queue?: readonly unknown[];
    readonly levelUp?: { readonly queue?: readonly unknown[] };
    readonly spreads?: readonly unknown[];
    readonly picked?: readonly unknown[];
  } | null;
  if (pending) {
    if (pending.kind === "TakeReward") value += w.levelUp * (1 + (pending.queue?.length ?? 0));
    value += w.levelUp * (pending.levelUp?.queue?.length ?? 0);
    if (pending.kind === "ChooseGoodStuff") {
      value += w.goodStuff * Math.max(0, (pending.spreads?.length ?? 0) - (pending.picked?.length ?? 0));
    }
  }
  const turn = state.thisTurn;
  value += w.goodStuff * (turn.goodStuffOwed.Red + turn.goodStuffOwed.Gray);
  for (const e of turn.exhaustOwed) value -= w.exhaust * e.amount;
  return value;
}

/* -------------------------------------------------------------- the sum */

export interface Standing {
  readonly total: number;
  readonly team: Output;
  readonly owned: Output;
}

const density = (p: Profile): number => {
  if (p.dead) return Math.min(0, p.heldOomph + p.heldScramble) - 1;
  const held = Math.max(0, p.heldOomph) + Math.max(0, p.heldScramble);
  const played = (p.oomph + p.scramble) / Math.max(0.5, 1 + p.cost - p.draws);
  return Math.max(held, played);
};

export function standing(state: GameState, profiles: Profiles, w: Weights): Standing {
  let team: Output = { oomph: 0, scramble: 0 };
  let owned: Output = { oomph: 0, scramble: 0 };
  let stamina = 0;
  let hand = 0;
  for (const c of CHARACTERS) {
    const live = liveCards(state, c);
    const p = state[c];
    const extra = live.length - p.hand.length - p.deck.length - p.discard.length;
    let sum = addSums(addSums(heapSum(p.hand), heapSum(p.deck)), heapSum(p.discard));
    if (p.down) sum = { n: 0, a: 0, b: 0 };
    else if (extra > 0) sum = addSums(sum, heapSum(live.slice(live.length - extra)));
    team = add(team, outputOf(state, profiles, live, sumKey(sum)));
    owned = add(owned, p.exhaust.length === 0 ? outputOf(state, profiles, live, sumKey(sum)) : outputOf(state, profiles, [...live, ...p.exhaust], sumKey(addSums(sum, heapSum(p.exhaust)))));
    const short = Math.max(0, w.staminaFloor - live.length);
    stamina -= w.stamina * short * short;
    if (live.length > 0) {
      const mean = live.reduce((sum, card) => sum + density(profiles.of(state, card)), 0) / live.length;
      for (const card of state[c].hand) hand += density(profiles.of(state, card)) - mean;
    }
  }

  if (state.outcome === "Victory") return { total: WIN, team, owned };
  if (state.outcome !== null) return { total: -WIN + state.floor * 1000 + state.turn, team, owned };

  let rooms = 0;
  const here = [...state.floorDeck, ...(state.activeRoom ? [state.activeRoom] : [])];
  for (const room of here) rooms += roomWorth(room, team, w);
  const tier = tierOf(state.floor);
  if (tier !== null) {
    // Floors above: the same rooms whether the team Ascends now or later, so they
    // do not pull it up the tower, but they do make a stronger deck worth more.
    for (const room of state.roomSupply) {
      if (room.tier === null || room.tier > tier) rooms += w.nextFloor * roomWorth(room, owned, w);
    }
  }

  const total =
    w.floor * state.floor +
    w.power * (owned.oomph + owned.scramble) +
    w.balance * Math.min(owned.oomph, owned.scramble) +
    rooms +
    stamina +
    w.hand * hand +
    owed(state, w);
  return { total, team, owned };
}

export const worth = (state: GameState, profiles: Profiles, w: Weights): number => standing(state, profiles, w).total;
