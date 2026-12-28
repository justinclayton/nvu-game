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
 *   hand       cards carry over, so the same knapsack is run again with the
 *              cards now held as certain and only the empty slots drawn: the
 *              turn these hands lead to. Rooms on this floor are judged half
 *              by that. A hoarded hand shows as strength, a clogged one as a
 *              turn that Clears nothing, which is what stops a chain of Flees.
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
  /** Multipliers on what the deck and the pools say a Level Up, Good Stuff, a Scrap and Bad Stuff are worth. */
  readonly levelUp: number;
  readonly goodStuff: number;
  readonly scrap: number;
  readonly badStuff: number;
  /** Per card a room's line Exhausts. */
  readonly exhaust: number;
  /** Below this many live cards the stamina penalty starts. */
  readonly staminaFloor: number;
  readonly stamina: number;
  /** How much of a room's worth is judged by the hands now held, the rest by the decks' average turn. */
  readonly nearShare: number;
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
  floor: 1,
  levelUp: 1,
  goodStuff: 1,
  scrap: 1,
  badStuff: 1,
  exhaust: 0.35,
  staminaFloor: 10,
  stamina: 0.3,
  nearShare: 0.5,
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

const NONE: readonly Card[] = [];

interface Slot {
  readonly use: number;
  readonly value: number;
  readonly share: number;
}

/**
 * A turn toward one stat, as a fractional knapsack. `held` are the cards
 * already in hand, certain to be there; `rest` are the cards the hand is filled
 * from, each there with the same chance. Every card played takes one slot plus
 * its cost, a card that draws gives slots back (as far as there are cards left
 * to draw), and the best value per slot is played first. With `held` empty this
 * is the deck's average turn; with a hand it is the turn that hand leads to.
 */
function knapsack(held: readonly Profile[], rest: readonly Profile[], stat: "oomph" | "scramble", hand: number): number {
  if (held.length + rest.length === 0) return 0;
  const share = rest.length > 0 ? Math.min(1, Math.max(0, hand - held.length) / rest.length) : 0;
  let slots = held.length + share * rest.length;
  // Cards a draw could still find, against the draws the hand would ask for.
  const undrawn = rest.length * (1 - share);
  let wanted = 0;
  for (const p of held) wanted += Math.max(0, p.draws);
  for (const p of rest) wanted += share * Math.max(0, p.draws);
  const found = wanted > 0 ? Math.min(1, undrawn / wanted) : 1;

  let total = 0;
  const playable: Slot[] = [];
  const consider = (p: Profile, chance: number) => {
    if (chance <= 0) return;
    const holding = stat === "oomph" ? p.heldOomph : p.heldScramble;
    const played = stat === "oomph" ? p.oomph : p.scramble;
    if (p.dead) {
      // It sits in the hand, pays for nothing, and drags whatever it drags.
      slots -= chance;
      total += chance * Math.min(0, holding);
      return;
    }
    if (holding > 0 && holding >= played) {
      playable.push({ use: 1, value: holding, share: chance });
      return;
    }
    const draws = p.draws > 0 ? p.draws * found : p.draws;
    const use = 1 + p.cost - draws;
    if (use <= 0) {
      // It pays for itself in cards: playing it frees slots.
      slots += chance * -use;
      total += chance * played;
      return;
    }
    if (played > 0) playable.push({ use, value: played, share: chance });
  };
  for (const p of held) consider(p, 1);
  for (const p of rest) consider(p, share);
  playable.sort((a, b) => b.value / b.use - a.value / a.use);
  for (const item of playable) {
    if (slots <= 0) break;
    const take = Math.min(item.share * item.use, slots);
    total += (take / item.use) * item.value;
    slots -= take;
  }
  return Math.max(0, total);
}

/** The turn a hand and the cards behind it lead to. An empty hand gives the deck's average turn. */
export function outputOf(
  state: GameState,
  profiles: Profiles,
  held: readonly Card[],
  rest: readonly Card[],
  key: string = `${heapKey(held)}/${heapKey(rest)}`,
): Output {
  const found = profiles.outputs.get(key);
  if (found) return found;
  const h = held.map((card) => profiles.of(state, card));
  const r = rest.map((card) => profiles.of(state, card));
  // The hand size is a rule the run carries; the rulebook's own number when it carries none.
  const size = (state as unknown as { readonly rules?: { readonly handSize?: number } }).rules?.handSize ?? HAND_CAP;
  const output = { oomph: knapsack(h, r, "oomph", size), scramble: knapsack(h, r, "scramble", size) };
  profiles.outputs.set(key, output);
  return output;
}

const add = (a: Output, b: Output): Output => ({ oomph: a.oomph + b.oomph, scramble: a.scramble + b.scramble });

/* ---------------------------------------------- what a reward is worth */

/**
 * What one more of each kind of reward would do for one character's deck,
 * worked out from the deck and from what is printed in each pool: the same
 * knapsack, run with the card added. A Level Up is worth what the better
 * third of the reward pool would add, plus what Scrapping the deck's worst
 * card adds; Bad Stuff is worth what an average piece of it takes away. An
 * empty pool hands out nothing, so it is worth nothing, good or bad. This is
 * what keeps a room's promise in line with what Clearing it then delivers.
 */
export interface Worths {
  readonly levelUp: number;
  readonly goodStuff: number;
  readonly scrap: number;
  readonly badStuff: number;
}

/** One of each card name in a pile, with how many copies it has. */
function faces(cards: readonly Card[]): readonly { readonly card: Card; readonly copies: number }[] {
  const seen = new Map<string, { card: Card; copies: number }>();
  for (const card of cards) {
    const found = seen.get(card.name);
    if (found) found.copies++;
    else seen.set(card.name, { card, copies: 1 });
  }
  return [...seen.values()];
}

function worthsOf(state: GameState, profiles: Profiles, c: Character, owned: readonly Card[], ownedKey: string, w: Weights): Worths {
  const pools = state.pools;
  const key = `${c}|${ownedKey}|${heapKey(pools[c])}|${heapKey(pools.goodStuff)}|${heapKey(pools.badStuff)}`;
  const found = profiles.worths.get(key);
  if (found) return found;

  const cap = (cards: readonly Card[]): number => {
    const o = outputOf(state, profiles, NONE, cards);
    return o.oomph + o.scramble;
  };
  const base = cap(owned);
  /** What each card of a pile would add, one entry per copy, best first. */
  const gains = (pile: readonly Card[]): number[] => {
    const out: number[] = [];
    for (const { card, copies } of faces(pile)) {
      const gain = cap([...owned, card]) - base;
      for (let i = 0; i < copies; i++) out.push(gain);
    }
    return out.sort((a, b) => b - a);
  };
  const mean = (values: readonly number[]): number => (values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length);
  /** Three are shown and one is kept: about the mean of the better third. */
  const bestOfThree = (pile: readonly Card[]): number => {
    const all = gains(pile);
    return Math.max(0, mean(all.slice(0, Math.max(1, Math.ceil(all.length / 3)))));
  };

  let scrap = 0;
  for (const { card } of faces(owned)) {
    const at = owned.indexOf(card);
    scrap = Math.max(scrap, cap([...owned.slice(0, at), ...owned.slice(at + 1)]) - base);
  }
  const reward = bestOfThree(pools[c]);
  const worths: Worths = {
    levelUp: w.power * w.levelUp * (pools[c].length === 0 ? 0 : reward + (reward > 0 ? scrap : 0)),
    goodStuff: w.power * w.goodStuff * bestOfThree(pools.goodStuff),
    scrap: w.power * w.scrap * scrap,
    badStuff: pools.badStuff.length === 0 ? 0 : w.power * w.badStuff * (0.3 - Math.min(0, mean(gains(pools.badStuff)))),
  };
  profiles.worths.set(key, worths);
  return worths;
}

export type TeamWorths = Readonly<Record<Character, Worths>>;

/* ------------------------------------------------------------ the rooms */

/** A room line's printed consequences as one number. */
export function effectsWorth(effects: readonly RoomEffect[], w: Weights, worths: TeamWorths): number {
  let value = 0;
  for (const e of effects) {
    /** What the effect is worth to whoever it lands on: both, a named one, or the one the team would pick. */
    const of = (pick: (x: Worths) => number, best: boolean): number => {
      if (e.who === "both") return pick(worths.Red) + pick(worths.Gray);
      if (e.who === "Red" || e.who === "Gray") return pick(worths[e.who]);
      const red = pick(worths.Red);
      const gray = pick(worths.Gray);
      return best ? Math.max(red, gray) : (red + gray) / 2;
    };
    switch (e.type) {
      case "ExhaustFromDeck":
        value -= (e.who === "both" ? 2 : 1) * e.amount * w.exhaust;
        break;
      case "DealBadStuff":
        value -= e.count * of((x) => x.badStuff, false);
        break;
      case "TakeGoodStuff":
        value += e.count * of((x) => x.goodStuff, true);
        break;
      case "LevelUp":
        value += of((x) => x.levelUp, true);
        break;
      case "ScrapFromHandOrDiscard":
        value += of((x) => x.scrap, true);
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
export function roomWorth(room: Room, team: Output, w: Weights, worths: TeamWorths): number {
  let best = 0;
  for (const challenge of room.challenges) {
    for (const t of challenge.thresholds) {
      if (!t.clears && !t.ascends) continue;
      const worth = effectsWorth(t.effects, w, worths) + (t.ascends ? w.floor : 0);
      best = Math.max(best, chanceOf(t, team, w, room.keywords.length) * worth);
    }
  }
  return best;
}

/* -------------------------------------------------------- what is owed */

/** What the turn's outcome has promised and not yet handed over. */
function owed(state: GameState, w: Weights, worths: TeamWorths): number {
  let value = 0;
  const resolution = state.resolution;
  if (resolution && state.phase !== "GameOver") {
    value += effectsWorth(resolution.effects, w, worths);
    for (const t of resolution.waiting) value += effectsWorth(t.effects, w, worths);
    if (resolution.ascends) value += w.floor;
  }
  type Waiting = { readonly character?: Character };
  const pending = state.pending as unknown as {
    readonly kind?: string;
    readonly character?: Character;
    readonly queue?: readonly Waiting[];
    readonly levelUp?: { readonly queue?: readonly Waiting[] };
    readonly spreads?: readonly Waiting[];
    readonly picked?: readonly unknown[];
  } | null;
  const levelUp = (x: Waiting): number => (x.character ? worths[x.character].levelUp : 0);
  if (pending) {
    if (pending.kind === "TakeReward") value += levelUp(pending);
    for (const x of pending.queue ?? []) value += levelUp(x);
    for (const x of pending.levelUp?.queue ?? []) value += levelUp(x);
    if (pending.kind === "ChooseGoodStuff") {
      for (const x of (pending.spreads ?? []).slice(pending.picked?.length ?? 0)) {
        if (x.character) value += worths[x.character].goodStuff;
      }
    }
  }
  const turn = state.thisTurn;
  for (const c of CHARACTERS) value += worths[c].goodStuff * turn.goodStuffOwed[c];
  for (const e of turn.exhaustOwed) value -= w.exhaust * e.amount;
  return value;
}

/* -------------------------------------------------------------- the sum */

export interface Standing {
  readonly total: number;
  /** The decks' average turn, from the cards still live this floor. */
  readonly team: Output;
  /** The same, counting the Exhaust piles: what the decks are once healed. */
  readonly owned: Output;
  /** The turn the hands now held lead to. */
  readonly near: Output;
}

export function standing(state: GameState, profiles: Profiles, w: Weights): Standing {
  let team: Output = { oomph: 0, scramble: 0 };
  let owned: Output = { oomph: 0, scramble: 0 };
  let near: Output = { oomph: 0, scramble: 0 };
  let stamina = 0;
  const each: Partial<Record<Character, Worths>> = {};
  for (const c of CHARACTERS) {
    const p = state[c];
    const live = liveCards(state, c);
    const hand = p.down ? NONE : p.hand;
    const rest = live.slice(hand.length);
    const handSum = heapSum(hand);
    let restSum = p.down ? heapSum(NONE) : addSums(heapSum(p.deck), heapSum(p.discard));
    const extra = rest.length - restSum.n;
    if (extra > 0) restSum = addSums(restSum, heapSum(rest.slice(rest.length - extra)));
    const liveSum = addSums(handSum, restSum);
    team = add(team, outputOf(state, profiles, NONE, live, `/${sumKey(liveSum)}`));
    const all = p.exhaust.length === 0 ? live : [...live, ...p.exhaust];
    const allKey = sumKey(p.exhaust.length === 0 ? liveSum : addSums(liveSum, heapSum(p.exhaust)));
    owned = add(owned, outputOf(state, profiles, NONE, all, `/${allKey}`));
    each[c] = worthsOf(state, profiles, c, all, allKey, w);
    near = add(near, outputOf(state, profiles, hand, rest, `${sumKey(handSum)}/${sumKey(restSum)}`));
    const short = Math.max(0, w.staminaFloor - live.length);
    stamina -= w.stamina * short * short;
  }

  const zero: Worths = { levelUp: 0, goodStuff: 0, scrap: 0, badStuff: 0 };
  const worths: TeamWorths = { Red: each.Red ?? zero, Gray: each.Gray ?? zero };

  if (state.outcome === "Victory") return { total: WIN, team, owned, near };
  if (state.outcome !== null) return { total: -WIN + state.floor * 1000 + state.turn, team, owned, near };

  let rooms = 0;
  // Every room the team can still meet on this floor, wherever a rule switch keeps it:
  // the floor deck, the room being fought, a Stairwell set aside or one that is being held.
  const elsewhere = state as unknown as { readonly stairwells?: readonly Room[]; readonly heldRoom?: Room | null };
  const here = new Map<string, Room>();
  for (const room of [
    ...state.floorDeck,
    ...(state.activeRoom ? [state.activeRoom] : []),
    ...(elsewhere.stairwells ?? []),
    ...(elsewhere.heldRoom ? [elsewhere.heldRoom] : []),
  ]) {
    here.set(room.id, room);
  }
  // The next turn is played with the hands now held; the turns after it with the decks' average.
  for (const room of here.values()) rooms += w.nearShare * roomWorth(room, near, w, worths) + (1 - w.nearShare) * roomWorth(room, team, w, worths);
  const tier = tierOf(state.floor);
  if (tier !== null) {
    // Floors above: the same rooms whether the team Ascends now or later, so they
    // do not pull it up the tower, but they do make a stronger deck worth more.
    for (const room of state.roomSupply) {
      if (room.tier === null || room.tier > tier) rooms += w.nextFloor * roomWorth(room, owned, w, worths);
    }
  }

  const total =
    w.floor * state.floor +
    w.power * (owned.oomph + owned.scramble) +
    w.balance * Math.min(owned.oomph, owned.scramble) +
    rooms +
    stamina +
    owed(state, w, worths);
  return { total, team, owned, near };
}

export const worth = (state: GameState, profiles: Profiles, w: Weights): number => standing(state, profiles, w).total;
