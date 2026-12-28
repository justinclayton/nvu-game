/* Answering a question the table asks: which room, which reward, which card.
 *
 * Each kind the player knows gets a rule of thumb a first-time pair could
 * say out loud. A kind it does not know is answered by trying each answer on
 * the copy of the table and keeping the one that leaves the pair best off.
 */

import type { Rng } from "../../rng";
import type { NoviceParams } from "./levels";
import { gaussian, uniform } from "./noise";
import {
  CHARACTERS,
  fleeEffectsOf,
  isStairwell,
  legal as legalOf,
  linesOf,
  poolOf,
  roomsInView,
  tryExecute,
  type Card,
  type Character,
  type Command,
  type GameState,
  type Room,
  type Stats,
} from "./port";
import { changeValue, effectsValue, holdingsOf, liveCards, sizeOf, VALUES } from "./value";

/* ------------------------------------------------------------ the rewards */

const RARITY_SHINE: Readonly<Record<string, number>> = { Fine: 0, Cool: 1, Woah: 2 };

/** A card's worth as the pair reads it off the face: its numbers, how dear it is to play, how grand it looks. */
export function cardAppeal(card: Card, params: NoviceParams, rng: Rng, label: string): number {
  const stats = card.oomph + card.scramble + (card.conditionalStat ? 3 : 0);
  const wordy = card.text.length > 0 ? 0.8 : 0;
  const fit = (2 * stats) / (1 + card.cost) + wordy;
  const flash = stats + (RARITY_SHINE[card.rarity ?? "Fine"] ?? 0) * 1.5 + wordy;
  const kindBonus = card.kind === "bad_stuff" ? -6 : 0;
  return (
    (1 - params.rewardGreed) * fit +
    params.rewardGreed * flash +
    kindBonus +
    params.rewardNoise * gaussian(rng, `${label}:${card.id}`)
  );
}

function bestBy<T>(items: readonly T[], score: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestScore = -Infinity;
  for (const item of items) {
    const s = score(item);
    if (s > bestScore) {
      best = item;
      bestScore = s;
    }
  }
  return best;
}

/* -------------------------------------------------------------- the rooms */

/**
 * What the team usually makes in a turn, as the pair would guess it from the
 * cards they own: five cards a hand, some of them spent paying for the rest.
 */
export function usualOutput(state: GameState): Stats {
  let oomph = 0;
  let scramble = 0;
  for (const c of CHARACTERS) {
    const cards = liveCards(state, c).filter((x) => x.kind !== "bad_stuff");
    if (cards.length === 0) continue;
    const mean = (f: (x: Card) => number) => cards.reduce((sum, x) => sum + f(x), 0) / cards.length;
    const plays = 5 / (1 + mean((x) => x.cost));
    oomph += plays * mean((x) => x.oomph);
    scramble += plays * mean((x) => x.scramble);
  }
  return { oomph, scramble };
}

/** The pair's guess at the chance of meeting a line: even odds when the usual output just covers it. */
function chanceOf(requires: Stats, usual: Stats): number {
  const ratios: number[] = [];
  if (requires.oomph > 0) ratios.push(usual.oomph / requires.oomph);
  if (requires.scramble > 0) ratios.push(usual.scramble / requires.scramble);
  if (ratios.length === 0) return 1;
  // Two stats at once take both hands at their best: a little harder than either alone.
  const ratio = Math.min(...ratios) * (ratios.length > 1 ? 0.9 : 1);
  return Math.max(0, Math.min(1, (ratio - 0.6) / 0.8));
}

export function roomAppeal(
  room: Room,
  state: GameState,
  params: NoviceParams,
  rng: Rng,
  /** What walking in and making nothing would cost, when the pair has worked it out; else the printed Flee line. */
  failing?: number,
): number {
  const noisy = 1 + params.roomNoise * gaussian(rng, `room:${room.id}`);
  const guess = usualOutput(state);
  const usual = { oomph: guess.oomph * noisy, scramble: guess.scramble * noisy };
  const healed = CHARACTERS.reduce((sum, c) => sum + holdingsOf(state, c).exhausted, 0);
  let best = -Infinity;
  let bestChance = 0;
  for (const line of linesOf(room)) {
    if (!line.clears && !line.ascends) continue;
    const chance = chanceOf(line.requires, usual);
    const prize =
      effectsValue(line.effects, state, params) +
      VALUES.clear +
      (line.ascends ? VALUES.ascend + healed * VALUES.exhaust * (0.5 + params.staminaCare) : 0);
    const worth = chance * prize * (0.6 + 0.8 * params.roomGreed);
    if (worth > best) {
      best = worth;
      bestChance = chance;
    }
  }
  if (best === -Infinity) {
    best = 0;
    bestChance = 0;
  }
  // The pair reads the Flee line off the card; working it through only ever makes it look worse
  // (a rule that ends the run on a failed Stairwell), never better (a pool that happens to be empty).
  const printed = effectsValue(fleeEffectsOf(room), state, params);
  const flee = failing === undefined ? printed : Math.min(printed, failing);
  let appeal = best + (1 - bestChance) * flee * (1.4 - 0.8 * params.roomGreed);
  // The way up is the point of the floor, but a pair who has been burned waits until it looks safe.
  if (isStairwell(room)) appeal -= params.stairsCaution * 20 * (1 - bestChance);
  return appeal;
}

/** A move that walks into a room names it. */
const roomOf = (command: Command): string | undefined => {
  const id = (command as { readonly roomId?: unknown }).roomId;
  return typeof id === "string" ? id : undefined;
};

/**
 * What entering this way and then making nothing would cost: tried on the
 * copy of the table, so a rule that punishes a failed Stairwell harder than
 * the card's Flee line says is felt without being named here.
 */
function costOfFailing(state: GameState, enter: Command, params: NoviceParams, rng: Rng): number | undefined {
  const step = tryExecute(state, enter);
  if (!step) return undefined;
  let s = settle(step.state, params, rng);
  for (let i = 0; i < 12; i++) {
    if (s.outcome !== null || s.phase === "GameOver" || s.turn !== step.state.turn) break;
    const options = legalOf(s);
    if (options.length === 0) break;
    if (i > 0 && s.pending === null && s.phase === "Turn Start") break;
    const command =
      s.pending === null ? (options.find((c) => c.type === "END_PLAY") ?? options[0]) : answer(s, options, params, rng, true);
    if (!command || (s.pending === null && command.type !== "END_PLAY")) break;
    const next = tryExecute(s, command);
    if (!next) break;
    s = next.state;
  }
  return changeValue(state, s, { ...params, payCare: 0 }, false);
}

/**
 * Which room to walk into, whenever the moves on offer name rooms: three
 * revealed cards, a Stairwell set aside, or both. A move that names no room
 * (turning up the next cards) is weighed as "a room we have not seen".
 */
function chooseRoomMove(
  state: GameState,
  legal: readonly Command[],
  params: NoviceParams,
  rng: Rng,
  quick: boolean,
): Command | undefined {
  const rooms = new Map(roomsInView(state).map((r) => [r.id as string, r]));
  let best: Command | undefined;
  let bestScore = -Infinity;
  const seen = new Set<string>();
  for (const command of legal) {
    const id = roomOf(command);
    const key = id === undefined ? `${command.type}` : `${command.type}:${id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const room = id === undefined ? undefined : rooms.get(id);
    if (!room && !tryExecute(state, command)) continue;
    const score = room
      ? roomAppeal(room, state, params, rng, quick ? undefined : costOfFailing(state, command, params, rng))
      : VALUES.unseen + 0.3 * params.evalNoise * gaussian(rng, `unseen:${command.type}`);
    if (score > bestScore + 1e-9) {
      best = command;
      bestScore = score;
    }
  }
  return best;
}

/* ------------------------------------------------------- the known kinds */

type Pending = NonNullable<GameState["pending"]>;

const sameIds = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);

function weakest(cards: readonly Card[]): Card | undefined {
  return bestBy(cards, (c) => (c.kind === "bad_stuff" ? 100 : 0) - (c.oomph + c.scramble) + 0.3 * c.cost - (c.text ? 0.5 : 0));
}

function knownAnswer(
  state: GameState,
  pending: Pending,
  legal: readonly Command[],
  params: NoviceParams,
  rng: Rng,
): Command | undefined {
  switch (pending.kind) {
    case "TakeReward": {
      const card = bestBy(pending.cards, (c) => cardAppeal(c, params, rng, "reward"));
      return legal.find((c) => c.type === "TAKE_REWARD" && c.cardId === (card?.id ?? null));
    }
    case "ChooseGoodStuff": {
      const card = bestBy(pending.options, (c) => cardAppeal(c, params, rng, "stuff"));
      return legal.find((c) => c.type === "CHOOSE_CARDS" && sameIds(c.cardIds, card ? [card.id] : []));
    }
    case "ChooseExhaust": {
      const bad = pending.options.find((c) => c.kind === "bad_stuff");
      if (bad) return legal.find((c) => c.type === "EXHAUST_CARD" && c.cardId === bad.id);
      const top = legal.find((c) => c.type === "EXHAUST_CARD" && c.cardId === null);
      if (top) return top;
      const card = weakest(pending.options);
      return legal.find((c) => c.type === "EXHAUST_CARD" && c.cardId === card?.id);
    }
    case "ChooseDraw": {
      const safe = pending.options
        .filter((o) => o.count < state[o.character].deck.length + state[o.character].discard.length)
        .sort((a, b) => b.count - a.count);
      const want = safe[0];
      return legal.find(
        (c) => c.type === "CHOOSE_DRAW" && c.character === (want?.character ?? null) && c.count === (want?.count ?? 0),
      );
    }
    case "ChooseCards": {
      const none = legal.find((c) => c.type === "CHOOSE_CARDS" && c.cardIds.length === 0);
      const pickOne = (card: Card | undefined) =>
        card ? legal.find((c) => c.type === "CHOOSE_CARDS" && sameIds(c.cardIds, [card.id])) : undefined;
      if (pending.heldOrder) return undefined;
      if (pending.levelUp || (pending.optional && pending.source === null)) {
        // A free Scrap: Bad Stuff if any, else the weakest starter, when the pair thinks of it.
        const bad = pending.options.find((c) => c.kind === "bad_stuff");
        if (bad) return pickOne(bad) ?? none;
        const useIt = uniform(rng, "scrap") < params.scrapSense;
        const starter = weakest(pending.options.filter((c) => c.starter));
        return (useIt ? pickOne(starter) : undefined) ?? none;
      }
      if (pending.optional) return undefined;
      // A forced pick (a discard, a payment): give up the cards worth least.
      const count = Math.min(pending.count, pending.options.length);
      const ranked = [...pending.options].sort(
        (a, b) =>
          Number(b.kind === "bad_stuff") - Number(a.kind === "bad_stuff") ||
          a.oomph + a.scramble - (b.oomph + b.scramble) ||
          (a.id < b.id ? -1 : 1),
      );
      const chosen = new Set(ranked.slice(0, count).map((c) => c.id));
      const want = pending.options.filter((c) => chosen.has(c.id)).map((c) => c.id);
      return legal.find((c) => c.type === "CHOOSE_CARDS" && sameIds(c.cardIds, want));
    }
    default:
      return undefined;
  }
}

/* ---------------------------------------------------- anything unknown */

/** How many answers to an unknown question the pair weighs before picking. */
const TRY_AT_MOST = 12;

/** Try each answer on the copy and keep the one that leaves the pair best off; ties go to the first offered. */
export function tryEach(state: GameState, legal: readonly Command[], params: NoviceParams, rng: Rng): Command {
  const first = legal[0];
  if (!first) throw new Error("novice: nothing legal to choose from");
  if (legal.length === 1) return first;
  let best = first;
  let bestScore = -Infinity;
  const before = sizeOf(poolOf(state));
  legal.slice(0, TRY_AT_MOST).forEach((command, i) => {
    const step = tryExecute(state, command);
    if (!step) return;
    const score =
      changeValue(state, step.state, params, false) +
      (sizeOf(poolOf(step.state)) - before) +
      0.2 * params.evalNoise * gaussian(rng, `try:${i}`);
    if (score > bestScore + 1e-9) {
      best = command;
      bestScore = score;
    }
  });
  return best;
}

/**
 * Answer the open question. `quick` is for thinking ahead inside a line: a
 * kind with no rule of thumb takes the first answer offered instead of being
 * tried out.
 */
export function answer(
  state: GameState,
  legal: readonly Command[],
  params: NoviceParams,
  rng: Rng,
  quick = false,
): Command {
  const first = legal[0];
  if (!first) throw new Error("novice: nothing legal to choose from");
  if (legal.some((c) => roomOf(c) !== undefined)) {
    const enter = chooseRoomMove(state, legal, params, rng, quick);
    if (enter) return enter;
  }
  const pending = state.pending;
  if (pending) {
    // A question whose shape has changed under a rule this player has not met is treated as unknown.
    let known: Command | undefined;
    try {
      known = knownAnswer(state, pending, legal, params, rng);
    } catch {
      known = undefined;
    }
    if (known) return known;
  }
  return quick ? first : tryEach(state, legal, params, rng);
}

/** Answer questions on the copy until none is open, for a few steps at most. */
export function settle(state: GameState, params: NoviceParams, rng: Rng, limit = 6): GameState {
  let s = state;
  for (let i = 0; i < limit && s.pending; i++) {
    const options = legalOf(s);
    if (options.length === 0) break;
    const step = tryExecute(s, answer(s, options, params, rng, true));
    if (!step) break;
    s = step.state;
  }
  return s;
}

export type { Character };
