/* Two policies: a uniform pick over the legal list, and a fixed greedy bot.
 *
 * Random play is what fuzz uses to shake the engine, and an agent playtester
 * stands in for anything smarter about how a person plays. The greedy policy
 * is neither: it is fixed, simple, and deterministic, built to produce
 * balance volume across many seeds for `nvu sim`, not to play well.
 * design/cli-sim/spec.md's "there is no bot" ruling no longer holds; the
 * spec is updated alongside this file.
 */

import { behaviourOf } from "@domain/cards/behaviours";
import {
  allThresholds,
  contributionOf,
  costOf,
  enterableRooms,
  exhaustXPreventedBy,
  metThresholds,
  ownedPlayerCards,
  statPool,
  thresholdIsMet,
  type StatTotals,
} from "@domain/queries";
import type {
  Card,
  CardId,
  Character,
  Command,
  GameState,
  Pending,
  Room,
  RoomEffect,
  RoomId,
  Stat,
  Threshold,
} from "@domain/types";
import { CHARACTERS, playerOf } from "@domain/verbs";
import { pick, type Rng } from "./rng";

export interface Policy {
  readonly name: string;
  /** One of `legal`, or any other command the policy is sure of. */
  choose(state: GameState, legal: readonly Command[], rng: Rng): readonly [Command, Rng];
}

/** A uniform pick over the legal list: the floor any real player stands above. */
export const randomPolicy: Policy = {
  name: "random",
  choose(_state, legal, rng) {
    return pick(legal, rng);
  },
};

/* --------------------------------------------------------------- greedy */

const statValue = (totals: StatTotals, stat: Stat): number =>
  stat === "Oomph" ? totals.oomph : totals.scramble;

/** Has the room already been Cleared by something the pool now meets? */
function roomIsCleared(state: GameState): boolean {
  return metThresholds(state).some((t) => t.clears);
}

/** What the pool still lacks to meet this line, per stat, never below zero. */
function deficitOf(state: GameState, t: Threshold): StatTotals {
  const pool = statPool(state);
  const req = t.requires;
  return { oomph: Math.max(0, req.oomph - pool.oomph), scramble: Math.max(0, req.scramble - pool.scramble) };
}

/** How much of `gain` closes `deficit`: a stat the line does not ask for counts for nothing. */
const towards = (gain: StatTotals, deficit: StatTotals): number =>
  Math.min(gain.oomph, deficit.oomph) + Math.min(gain.scramble, deficit.scramble);

const lessDeficit = (deficit: StatTotals, gain: StatTotals): StatTotals => ({
  oomph: Math.max(0, deficit.oomph - gain.oomph),
  scramble: Math.max(0, deficit.scramble - gain.scramble),
});

/**
 * A room line's printed consequences as one number: Stuff gained and a
 * reward revealed count up, cards Exhausted and Bad Stuff dealt count down.
 * Only what is permanent is counted — paying and discarding are not.
 */
function effectsValue(effects: readonly RoomEffect[]): number {
  let value = 0;
  for (const e of effects) {
    const heads = e.who === "both" ? 2 : 1;
    switch (e.type) {
      case "ExhaustFromDeck":
        value -= heads * e.amount;
        break;
      case "DealBadStuff":
        value -= heads * e.count;
        break;
      case "TakeGoodStuff":
        value += heads * e.count;
        break;
      case "LevelUp":
      case "ScrapFromHandOrDiscard":
        value += 1;
        break;
    }
  }
  return value;
}

/**
 * The permanent loss this card's own printed text would cost right now: a
 * bare `Exhaust X` line (Overdrive, Reckless Swing, Panic), unless
 * this character holds something that stops it (Zen Mode). Payment cost is
 * not part of this: the payers are chosen by `keepValue`, not charged to the card.
 */
function exhaustCost(state: GameState, character: Character, card: Card): number {
  const x = behaviourOf(card.name)?.exhaustX ?? 0;
  if (x === 0) return 0;
  return exhaustXPreventedBy(state, character) ? 0 : x;
}

/**
 * How much a card in hand is worth keeping while the turn still needs
 * `deficit`: a card counts by what it would add toward the line, then by its
 * raw stats, and a card that needs payers itself is worth a little less than
 * one that plays free.
 */
function keepValue(state: GameState, character: Character, card: Card, deficit: StatTotals): number {
  const gain = contributionOf(state, { owner: character, card });
  return towards(gain, deficit) * 10 + gain.oomph + gain.scramble - costOf(state, character, card);
}

interface Step {
  readonly character: Character;
  readonly card: Card;
}

interface Plan {
  readonly steps: readonly Step[];
  /** Cards played and paid, both hands together. */
  readonly spent: number;
  /** Cards the plan's own plays would Exhaust. */
  readonly harm: number;
}

/**
 * The plays that would close this line's deficit before the turn ends, by a
 * rule a person at the table could follow: play the card that closes the most
 * of what is still missing (a card's Scramble is no help toward an Oomph
 * line), pay for it with the cards worth least, and repeat. Both hands are
 * walked together, so Red's Oomph and Gray's Scramble stack on the one line
 * a dual-stat threshold asks for. Null when the hands cannot get there, which
 * is the moment to stop rather than pour cards into a room getting Fled anyway.
 */
function planFor(state: GameState, target: Threshold): Plan | null {
  let deficit = deficitOf(state, target);
  const hands: Record<Character, readonly Card[]> = {
    Red: playerOf(state, "Red").down ? [] : playerOf(state, "Red").hand,
    Gray: playerOf(state, "Gray").down ? [] : playerOf(state, "Gray").hand,
  };
  const steps: Step[] = [];
  let spent = 0;
  let harm = 0;
  while (deficit.oomph > 0 || deficit.scramble > 0) {
    let best: { character: Character; card: Card; gain: number; harm: number; cost: number } | null = null;
    for (const character of CHARACTERS) {
      for (const card of hands[character]) {
        const cost = costOf(state, character, card);
        if (cost > hands[character].length - 1) continue;
        const gain = towards(contributionOf(state, { owner: character, card }), deficit);
        if (gain === 0) continue;
        const h = exhaustCost(state, character, card);
        const better =
          best === null ||
          gain > best.gain ||
          (gain === best.gain && h < best.harm) ||
          (gain === best.gain && h === best.harm && cost < best.cost) ||
          (gain === best.gain && h === best.harm && cost === best.cost && card.id < best.card.id);
        if (better) best = { character, card, gain, harm: h, cost };
      }
    }
    if (best === null) return null;
    const chosen = best;
    const rest = hands[chosen.character].filter((c) => c.id !== chosen.card.id);
    const stuck = rest.filter((c) => c.kind === "bad_stuff");
    const others = rest
      .filter((c) => c.kind !== "bad_stuff")
      .sort((a, b) => keepValue(state, chosen.character, a, deficit) - keepValue(state, chosen.character, b, deficit) || a.id.localeCompare(b.id));
    hands[chosen.character] = [...others.slice(chosen.cost), ...stuck];
    deficit = lessDeficit(deficit, contributionOf(state, { owner: chosen.character, card: chosen.card }));
    steps.push({ character: chosen.character, card: chosen.card });
    spent += 1 + chosen.cost;
    harm += chosen.harm;
  }
  return { steps, spent, harm };
}

interface Target {
  readonly threshold: Threshold;
  readonly plan: Plan;
  /** The line's printed outcome, less what reaching it would Exhaust. */
  readonly value: number;
}

/**
 * Which line to go for this turn, if any: the reachable Clearing line the
 * team comes out of best — an Ascend above all, then the outcome worth most
 * once the plan's own Exhaust is taken off, then the fewest cards spent,
 * then printed order. Null when Fleeing costs less than any reachable line
 * (the room only goes to the bottom of the Floor deck, while an Exhaust is for
 * good), or, once the room is already Cleared, when no further line would
 * add anything.
 */
function chooseTarget(state: GameState): Target | null {
  const room = state.activeRoom;
  if (!room) return null;
  let best: Target | null = null;
  for (const threshold of allThresholds(room)) {
    if (!threshold.clears || thresholdIsMet(state, threshold)) continue;
    const plan = planFor(state, threshold);
    if (!plan) continue;
    const value = effectsValue(threshold.effects) - plan.harm;
    const better =
      best === null ||
      (threshold.ascends && !best.threshold.ascends) ||
      (threshold.ascends === best.threshold.ascends &&
        (value > best.value || (value === best.value && plan.spent < best.plan.spent)));
    if (better) best = { threshold, plan, value };
  }
  if (!best || best.threshold.ascends) return best;
  const floor = roomIsCleared(state) ? 0 : effectsValue(room.flee.effects);
  const worthIt = roomIsCleared(state) ? best.value > floor : best.value >= floor;
  return worthIt ? best : null;
}

function findInHand(state: GameState, character: Character, id: CardId): Card | undefined {
  return playerOf(state, character).hand.find((c) => c.id === id);
}

function tieBreak(payWith: readonly CardId[]): string {
  return [...payWith].sort().join(",");
}

/** Pick a line, play the first card of the plan that reaches it, and pay with what is worth least. */
function choosePlay(state: GameState, legal: readonly Command[]): Command {
  const plays = legal.filter((c): c is Extract<Command, { type: "PLAY_CARD" }> => c.type === "PLAY_CARD");
  const endPlay = legal.find((c) => c.type === "END_PLAY");
  if (!endPlay) throw new Error("greedy: Play phase offered no END_PLAY");
  if (plays.length === 0) return endPlay;

  const target = chooseTarget(state);
  const step = target?.plan.steps[0];
  if (!target || !step) return endPlay;

  const candidates = plays.filter((p) => p.character === step.character && p.cardId === step.card.id);
  let best = candidates[0];
  if (!best) return endPlay;
  const deficit = deficitOf(state, target.threshold);
  const worth = (payWith: readonly CardId[]): number =>
    payWith.reduce((sum, id) => {
      const card = findInHand(state, step.character, id);
      return sum + (card ? keepValue(state, step.character, card, deficit) : 0);
    }, 0);
  for (const c of candidates.slice(1)) {
    const diff = worth(c.payWith) - worth(best.payWith);
    if (diff < 0 || (diff === 0 && tieBreak(c.payWith) < tieBreak(best.payWith))) best = c;
  }
  return best;
}

/** Which stat this character's non-Stuff cards lean on least, going by what's still in deck, hand and discard. */
function weakerStat(state: GameState, character: Character): Stat {
  let oomph = 0;
  let scramble = 0;
  for (const card of ownedPlayerCards(state, character)) {
    oomph += card.oomph;
    scramble += card.scramble;
  }
  return oomph <= scramble ? "Oomph" : "Scramble";
}

/** The Exhaust this card would tax the deck with every time it gets played, taking it in the abstract. */
const printedExhaustCost = (card: Card): number => behaviourOf(card.name)?.exhaustX ?? 0;

/**
 * What a card offered as a reward is worth to this character: its stats as
 * `contributionOf` reads them (so a conditional stat counts as it would
 * played), favoring the weaker stat, less its play cost and less the
 * permanent loss of a printed `Exhaust X`. Reckless Swing's 5 Oomph is not worth
 * taking over a clean 4 if it also taxes the deck a card every time it
 * gets played, and a card that costs a payer more is worth less.
 */
function rewardScore(state: GameState, character: Character, card: Card, weak: Stat): number {
  const gain = contributionOf(state, { owner: character, card });
  const raw = statValue(gain, weak) * 2 + gain.oomph + gain.scramble;
  return raw - costOf(state, character, card) - 2 * printedExhaustCost(card);
}

/**
 * The score an offered card has to reach to be worth a place in the deck: the
 * mean of what the character's own non-Stuff cards score, by the same
 * measure. A first guess, to be tuned from the sim's take counts.
 */
function rewardCutoff(state: GameState, character: Character, weak: Stat): number {
  const owned = ownedPlayerCards(state, character);
  if (owned.length === 0) return -Infinity;
  const total = owned.reduce((sum, card) => sum + rewardScore(state, character, card, weak), 0);
  return total / owned.length;
}

/** The offered card that scores highest, ties broken toward the lower card id, with its score. */
function bestOffered(
  state: GameState,
  character: Character,
  offered: readonly Card[],
  weak: Stat,
): { readonly id: CardId; readonly score: number } | null {
  const first = offered[0];
  if (!first) return null;
  let best = first;
  let bestScore = rewardScore(state, character, first, weak);
  for (const card of offered.slice(1)) {
    const score = rewardScore(state, character, card, weak);
    if (score > bestScore || (score === bestScore && card.id < best.id)) {
      best = card;
      bestScore = score;
    }
  }
  return { id: best.id, score: bestScore };
}

/** The revealed card that best fits a deck short on `weak`, or null (take nothing) when none reaches the deck's own average. */
function chooseReward(state: GameState, character: Character, offered: readonly Card[]): CardId | null {
  const weak = weakerStat(state, character);
  const best = bestOffered(state, character, offered, weak);
  if (!best || best.score < rewardCutoff(state, character, weak)) return null;
  return best.id;
}

/**
 * Which card a Level Up scraps: a starter, the one whose cost is nearest the
 * gained card's (an equal cost first), ties broken toward the lower card id.
 * Null when no starter is on offer.
 */
function starterToScrap(options: readonly Card[], gained: Card): Card | null {
  const gap = (c: Card) => Math.abs(c.cost - gained.cost);
  const [nearest] = options
    .filter((c) => c.starter)
    .sort((a, b) => gap(a) - gap(b) || a.id.localeCompare(b.id));
  return nearest ?? null;
}

function cardsDeepEqual(a: readonly (CardId | RoomId)[], b: readonly (CardId | RoomId)[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/** The stats a room's cheapest Clearing line asks for, added together. */
function easiestLine(room: Room): number {
  const totals = allThresholds(room)
    .filter((t) => t.clears)
    .map((t) => t.requires.oomph + t.requires.scramble);
  return Math.min(...totals);
}

/**
 * Enter the revealed room with the cheapest Clearing line, a Room before a
 * Stairwell on a tie; the rest go to the bottom in the order shown. The hand
 * is drawn after the choice, so the printed numbers are all there is to go on.
 */
function easiestRoom(options: readonly Room[]): Room {
  const ranked = [...options].sort(
    (a, b) =>
      easiestLine(a) - easiestLine(b) ||
      Number(a.kind === "stairwell") - Number(b.kind === "stairwell") ||
      a.id.localeCompare(b.id),
  );
  const [first] = ranked;
  if (!first) throw new Error("greedy: a room choice with nothing revealed");
  return first;
}

/**
 * Which card an `Exhaust X` gives up: Bad Stuff first, since losing it is a
 * gain; then the top of the deck, the card the team knows least about; then
 * the card with the fewest stats, a discard before a card in hand on a tie.
 */
function exhaustPick(state: GameState, pending: Extract<Pending, { kind: "ChooseExhaust" }>): CardId | null {
  const bad = pending.options.find((c) => c.kind === "bad_stuff");
  if (bad) return bad.id;
  if (pending.deck > 0) return null;
  const hand = new Set(playerOf(state, pending.character).hand.map((c) => c.id));
  const ranked = [...pending.options].sort(
    (a, b) =>
      a.oomph + a.scramble - (b.oomph + b.scramble) ||
      Number(hand.has(a.id)) - Number(hand.has(b.id)) ||
      a.id.localeCompare(b.id),
  );
  return ranked[0]?.id ?? null;
}

/** Cards not asked about have no greedy opinion: sacrifice the cheapest, decline what is optional. */
function choosePending(state: GameState, legal: readonly Command[]): Command {
  const pending = state.pending;
  if (!pending) throw new Error("greedy: no pending choice to answer");

  if (pending.kind === "ChooseExhaust") {
    const wanted = exhaustPick(state, pending);
    const found = legal.find((c) => c.type === "EXHAUST_CARD" && c.cardId === wanted);
    if (found) return found;
  }

  if (pending.kind === "TakeReward") {
    // The same fit as the Ascend reward, including taking nothing.
    const wanted = chooseReward(state, pending.character, pending.cards);
    const take = legal.find((c) => c.type === "TAKE_REWARD" && c.cardId === wanted);
    if (take) return take;
  }

  if (pending.kind === "ChooseGoodStuff") {
    const wanted = bestOffered(state, pending.character, pending.options, weakerStat(state, pending.character))?.id;
    const keep = legal.find((c) => c.type === "CHOOSE_CARDS" && c.cardIds[0] === wanted);
    if (keep) return keep;
    const none = legal.find((c) => c.type === "CHOOSE_CARDS" && c.cardIds.length === 0);
    if (none) return none;
  }

  if (pending.kind === "ChooseCharacter") {
    const wanted = pending.options[0];
    const found = legal.find((c) => c.type === "CHOOSE_CHARACTER" && c.character === wanted);
    if (found) return found;
  }

  if (pending.kind === "ChooseOutcome") {
    const first = legal.find((c) => c.type === "CHOOSE_OUTCOME" && c.index === 0);
    if (first) return first;
  }

  if (pending.kind === "ChoosePile") {
    const wanted = pending.options.includes("Floor deck") ? "Floor deck" : pending.options[0];
    const found = legal.find((c) => c.type === "CHOOSE_PILE" && c.pile === wanted);
    if (found) return found;
  }

  if (pending.kind === "ChooseCards") {
    // A Level Up trades out a starter when one is on offer. Any other optional
    // choice has no greedy opinion that favors taking it, so it is declined,
    // unless a room's Scrap can take a Bad Stuff card.
    const gained = pending.levelUp?.taken;
    const starter = gained ? starterToScrap(pending.options, gained) : null;
    const roomScrap = pending.source === null && pending.optional;
    const wanted = pending.optional ? 0 : Math.min(pending.count, pending.options.length);
    const toScrap = starter ?? (roomScrap ? pending.options.find((c) => c.kind === "bad_stuff") : undefined);
    const desired = toScrap
      ? [toScrap]
      : wanted === 0
        ? []
        : [...pending.options]
            .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id))
            .slice(0, wanted);
    const desiredIds = pending.options.filter((c) => desired.includes(c)).map((c) => c.id);
    const found = legal.find((c) => c.type === "CHOOSE_CARDS" && cardsDeepEqual(c.cardIds, desiredIds));
    if (found) return found;
  }

  if (pending.kind === "ChooseDraw") {
    // Draw as much as is on offer, unless the draw would run a deck and its discard pile dry
    // and put the character Down.
    const safe = pending.options
      .filter((o) => {
        const p = playerOf(state, o.character);
        return o.count <= p.deck.length + p.discard.length;
      })
      .sort((a, b) => b.count - a.count || a.character.localeCompare(b.character));
    const wanted = safe[0];
    const found = legal.find((c) =>
      wanted
        ? c.type === "CHOOSE_DRAW" && c.character === wanted.character && c.count === wanted.count
        : c.type === "CHOOSE_DRAW" && c.character === null,
    );
    if (found) return found;
  }

  if (pending.kind === "ChooseRoom") {
    const wanted = easiestRoom(enterableRooms(pending));
    const rest = pending.ordersRest ? pending.options.filter((r) => r.id !== wanted.id).map((r) => r.id) : [];
    const enter = legal.find(
      (c) => c.type === "CHOOSE_ROOM" && cardsDeepEqual([c.roomId, ...c.bottom], [wanted.id, ...rest]),
    );
    if (enter) return enter;
  }

  if (pending.kind === "OrderCards") {
    const desiredIds = pending.cards.map((c) => c.id);
    const found = legal.find((c) => c.type === "ORDER_CARDS" && cardsDeepEqual(c.cardIds, desiredIds));
    if (found) return found;
  }

  const fallback = legal[0];
  if (!fallback) throw new Error("greedy: no legal move to answer a pending choice");
  return fallback;
}

/**
 * A fixed, deterministic bot: pick the room line the team comes out of best,
 * play toward that one line, pay with the cards worth least, Flee when
 * Clearing would cost more, and take the reward. It never draws on `rng` —
 * ties are broken by card id — so the same seed always plays the same game.
 * It only answers from the move generator's own legal list.
 */
export const greedyPolicy: Policy = {
  name: "greedy",
  choose(state, legal, rng) {
    if (state.pending) return [choosePending(state, legal), rng];
    switch (state.phase) {
      case "Turn Start": {
        const flip = legal[0];
        if (!flip) throw new Error("greedy: Turn Start offered no legal move");
        return [flip, rng];
      }
      case "Play":
        return [choosePlay(state, legal), rng];
      case "Outcome":
      case "Cleanup":
        throw new Error(`greedy: asked to choose during automatic ${state.phase} with nothing pending`);
      case "GameOver":
        throw new Error("greedy: asked to choose after GameOver");
    }
  },
};

export const POLICIES: Readonly<Record<"random" | "greedy", Policy>> = {
  random: randomPolicy,
  greedy: greedyPolicy,
};
