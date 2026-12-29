/* Pure reads of the state. The UI computes no rule; it asks one of these.
 *
 * Nothing here changes anything. Every answer is derived from the state handed
 * in, so a conditional stat is recalculated every time the pool is read.
 */

import { behaviourOf, type HeldModifiers } from "./cards/behaviours";
import { DEFAULT_RULES } from "./rules";
import { tierOf, TOP_FLOOR } from "./setup";
import type {
  Card,
  CardId,
  Character,
  Command,
  DomainEvent,
  GameState,
  Pending,
  PlayedCard,
  Room,
  RoomId,
  Stat,
  Threshold,
} from "./types";
import { CHARACTERS, other, playerOf } from "./verbs";

export interface StatTotals {
  readonly oomph: number;
  readonly scramble: number;
}

/* ------------------------------------------------- what a held card changes */

interface Modifiers {
  readonly costDelta: number;
  readonly ignoresExhaustX: boolean;
  readonly playedPowerDelta: number;
  readonly poolDelta: StatTotals;
}

const NO_MODIFIERS: Modifiers = {
  costDelta: 0,
  ignoresExhaustX: false,
  playedPowerDelta: 0,
  poolDelta: { oomph: 0, scramble: 0 },
};

const held = (card: Card): HeldModifiers | undefined => behaviourOf(card.name)?.whileHeld;

/** Every `Holding:` line in one character's hand, added up. */
export function heldModifiers(state: GameState, c: Character): Modifiers {
  let m = NO_MODIFIERS;
  for (const card of playerOf(state, c).hand) {
    const h = held(card);
    if (!h) continue;
    const delta = typeof h.poolDelta === "function" ? h.poolDelta(state) : h.poolDelta;
    m = {
      costDelta: m.costDelta + (h.costDelta ?? 0),
      ignoresExhaustX: m.ignoresExhaustX || (h.ignoresExhaustX ?? false),
      playedPowerDelta: m.playedPowerDelta + (h.playedPowerDelta ?? 0),
      poolDelta: {
        oomph: m.poolDelta.oomph + (delta?.oomph ?? 0),
        scramble: m.poolDelta.scramble + (delta?.scramble ?? 0),
      },
    };
  }
  return m;
}

/**
 * The card in this character's hand that is stopping bare `Exhaust X` lines, if
 * one is. Named rather than merely counted, so the log can say what happened.
 */
export function exhaustXPreventedBy(state: GameState, c: Character): Card | null {
  for (const card of playerOf(state, c).hand) {
    if (held(card)?.ignoresExhaustX === true) return card;
  }
  return exhaustPreventedBy(state, c);
}

/* ------------------------------------------------- what a played card changes */

const inPlay = (card: Card) => behaviourOf(card.name)?.whileInPlay;

/** The card on this character's side of the play zone that stops every Exhaust of their cards, if one is. */
export function exhaustPreventedBy(state: GameState, c: Character): Card | null {
  const found = state.playZone.find((p) => p.owner === c && inPlay(p.card)?.preventsExhaust === true);
  return found ? found.card : null;
}

/** Whether either character may pay with cards from the other's hand. */
export const handsShared = (state: GameState): boolean =>
  state.playZone.some((p) => inPlay(p.card)?.sharesHands === true);

/** Each Turn, Turn Start, step 5: draw up to 5, or up to 4 under a Dim Active Room. */
export const drawTargetFor = (state: GameState): number =>
  state.activeRoom?.keywords.includes("Dim") ? state.rules.dimHandSize : state.rules.handSize;

/* ------------------------------------------------------------- the play zone */

/** How many cards a character has played this turn. */
export const playedBy = (state: GameState, c: Character): number =>
  state.playZone.filter((p) => p.owner === c).length;

/** How many cards a character has played this turn, this card excluded. */
export const othersPlayed = (state: GameState, c: Character, self: Card): number =>
  state.playZone.filter((p) => p.owner === c && p.card.id !== self.id).length;

/* ------------------------------------------------------------- the stat pool */

/**
 * Bad Stuff cards print no Stats line, so they contribute none, whatever else
 * they do. Conditional stats are recalculated every time the pool is read.
 */
export function contributionOf(state: GameState, played: PlayedCard): StatTotals {
  const { owner, card } = played;
  if (card.kind === "bad_stuff") return { oomph: 0, scramble: 0 };
  const behaviour = behaviourOf(card.name);
  const base = behaviour?.stats
    ? behaviour.stats(state, owner, card)
    : { oomph: card.oomph, scramble: card.scramble };
  const m = heldModifiers(state, owner);
  return {
    oomph: Math.max(0, base.oomph + m.playedPowerDelta),
    scramble: base.scramble,
  };
}

/** What the `Holding:` lines in both hands add to the shared pool. */
function heldPoolDelta(state: GameState): StatTotals {
  let oomph = 0;
  let scramble = 0;
  for (const c of CHARACTERS) {
    const { poolDelta } = heldModifiers(state, c);
    oomph += poolDelta.oomph;
    scramble += poolDelta.scramble;
  }
  return { oomph, scramble };
}

/**
 * Each Turn, Play: the stats on played cards form one shared pool across both characters.
 * Every Room's Challenge is checked against this pool, whatever the room's
 * printed type (rulebook, Outcome). `side` narrows it to one character's own
 * contribution, which no rule measures a Challenge against — it exists for
 * display only.
 */
export function statPool(state: GameState, side?: Character): StatTotals {
  let oomph = 0;
  let scramble = 0;
  for (const played of state.playZone) {
    if (side && played.owner !== side) continue;
    const c = contributionOf(state, played);
    oomph += c.oomph;
    scramble += c.scramble;
  }
  // Red's and Gray's Stuff bank a gain against the shared pool, not either
  // side's own display-only contribution.
  if (side) return { oomph, scramble };
  const held = heldPoolDelta(state);
  return {
    oomph: Math.max(0, oomph + state.thisTurn.poolBonus.oomph + held.oomph),
    scramble: Math.max(0, scramble + state.thisTurn.poolBonus.scramble + held.scramble),
  };
}

/**
 * What one player played this turn: their side's total from `statPool`, plus
 * any gain or loss a card of theirs banked. "The player who played the least
 * Scramble" reads this; a stat never reads below zero.
 */
export function playedStats(state: GameState, side: Character): StatTotals {
  const own = statPool(state, side);
  const banked = state.thisTurn.banked[side];
  return {
    oomph: Math.max(0, own.oomph + banked.oomph),
    scramble: Math.max(0, own.scramble + banked.scramble),
  };
}

/**
 * Is this line's threshold met? A threshold that prints both stats is met
 * only when the pool meets or exceeds both (rulebook.md).
 */
export function thresholdIsMet(state: GameState, threshold: Threshold): boolean {
  const pool = statPool(state);
  const req = threshold.requires;
  return pool.oomph >= req.oomph && pool.scramble >= req.scramble;
}

/** One stat line a threshold shows. */
export interface ThresholdLine {
  readonly stat: Stat;
  readonly required: number;
}

/** The stat lines a threshold prints, in Oomph then Scramble order. */
export function thresholdLines(threshold: Threshold): readonly ThresholdLine[] {
  const lines: ThresholdLine[] = [];
  if (threshold.requires.oomph > 0) lines.push({ stat: "Oomph", required: threshold.requires.oomph });
  if (threshold.requires.scramble > 0) lines.push({ stat: "Scramble", required: threshold.requires.scramble });
  return lines;
}

/** Every Threshold printed on a room, across every Challenge, in printed order. */
export function allThresholds(room: Room): readonly Threshold[] {
  return room.challenges.flatMap((c) => c.thresholds);
}

/** Every line of the active room the pool currently meets, for display — not what resolves. */
export function metThresholds(state: GameState): readonly Threshold[] {
  const room = state.activeRoom;
  if (!room) return [];
  return allThresholds(room).filter((t) => thresholdIsMet(state, t));
}

/* ------------------------------------------------------------ last stand */

/**
 * `rules.lastStand` (design archive, ticket 17 as amended): "When a
 * character's deck is empty, that character enters last stand." It is a state,
 * "occupied for exactly as long as the deck is empty", so it is read off the
 * piles and stored nowhere. Which piles is the option's own gap (rules.ts).
 */
export function inLastStand(state: GameState, c: Character): boolean {
  const reading = state.rules.lastStand;
  if (reading === "off") return false;
  const p = playerOf(state, c);
  if (p.down || p.deck.length > 0) return false;
  return reading === "deckEmpty" || p.discard.length === 0;
}

/* ---------------------------------------------------------------- the costs */

/**
 * A reason a card may be played for nothing, whatever it prints.
 *
 * An override is not a modifier: it wins outright instead of adjusting the
 * printed cost, so no `Holding:` line can raise a cost back off zero. A
 * one-shot override is used up by the card it pays for.
 */
export interface CostOverride {
  /** Named, so a log line or a label can say why a card was free. */
  readonly reason: "free play" | "last stand";
  /** Playing a card through this override uses it up. */
  readonly oneShot: boolean;
}

interface CostOverrideRule extends CostOverride {
  /** Is this override there to be used, for this character and this card? */
  readonly available: (state: GameState, c: Character, card: Card) => boolean;
}

/**
 * Everything that can zero a cost, in the order `costOf` reads it. A card that
 * makes a play free says so with a rule here, rather than with another branch
 * inside `costOf`.
 */
const COST_OVERRIDES: readonly CostOverrideRule[] = [
  {
    // `rules.lastStand`: "every card in their hand can be played at no cost".
    // Read first, so a card that is free anyway never burns a one-shot free play.
    reason: "last stand",
    oneShot: false,
    available: (state, c) => inLastStand(state, c),
  },
  {
    // Overcharged Battery: the next card played this turn, by either character.
    reason: "free play",
    oneShot: true,
    available: (state) => state.thisTurn.freePlays > 0,
  },
  {
    reason: "free play",
    oneShot: false,
    available: (state, c, card) => behaviourOf(card.name)?.freeIf?.(state, c, card) ?? false,
  },
];

/** The override that would pay for this card right now, if one would. */
export function costOverrideFor(state: GameState, c: Character, card: Card): CostOverride | null {
  const rule = COST_OVERRIDES.find((o) => o.available(state, c, card));
  return rule ? { reason: rule.reason, oneShot: rule.oneShot } : null;
}

/**
 * What the card asks for with nothing overriding it: the number in the corner,
 * or what the card says instead, and then any `Holding:` line.
 */
export function printedCostOf(state: GameState, c: Character, card: Card): number {
  const behaviour = behaviourOf(card.name);
  const base = behaviour?.cost ? behaviour.cost(state, c, card) : card.cost;
  // Pivot: a banked charge takes 1 off this character's very next play.
  const discount = state.thisTurn.playDiscount[c] > 0 ? 1 : 0;
  return Math.max(0, base + heldModifiers(state, c).costDelta - discount);
}

/**
 * Each Turn, Play: to play a card you discard cards from your hand equal to its Cost.
 */
export function costOf(state: GameState, c: Character, card: Card): number {
  return costOverrideFor(state, c, card) ? 0 : printedCostOf(state, c, card);
}

/**
 * The one-shot override playing this card would use up, if it would use one up.
 *
 * An override is spent only when it saved something: a card that already cost
 * nothing is played for nothing on its own and leaves the discount standing.
 */
export function costOverrideSpentBy(
  state: GameState,
  c: Character,
  card: Card,
): CostOverride | null {
  const override = costOverrideFor(state, c, card);
  if (!override?.oneShot) return null;
  return printedCostOf(state, c, card) > 0 ? override : null;
}

/**
 * Each Turn, Play: you pay in *other* cards from your own hand — Red's hand
 * and Gray's hand are separate, so Red never pays for Gray. Bad Stuff cannot
 * pay for other cards.
 */
export function payOptions(state: GameState, c: Character, cardId: CardId): readonly Card[] {
  const own = playerOf(state, c).hand.filter((x) => x.id !== cardId);
  const pool = handsShared(state) ? [...own, ...playerOf(state, other(c)).hand] : own;
  // `rules.badStuffPays: "allowed"` (MACHINE-MADE proposal, rules.ts): Bad Stuff pays like any card.
  return state.rules.badStuffPays === "allowed" ? pool : pool.filter((x) => x.kind !== "bad_stuff");
}

/**
 * Lockstep (no player may play two cards in a row): whoever played the last
 * card this turn cannot play until their partner does. Passing is unaffected,
 * and the first card of the turn is open to either player.
 */
export function lockedOut(state: GameState, c: Character): boolean {
  return (state.activeRoom?.keywords.includes("Lockstep") ?? false) && state.thisTurn.lastPlayer === c;
}

/** Cap: the most cards the play zone holds, both sides together, as the rulebook prints it. */
export const CAP_LIMIT = DEFAULT_RULES.capLimit;

/** Cap (at most 3 cards in the play zone, both sides together): once it holds that many, no one plays. */
export function capReached(state: GameState): boolean {
  return (state.activeRoom?.keywords.includes("Cap") ?? false) && state.playZone.length >= state.rules.capLimit;
}

/** The cards this character could play right now, cost and all. */
export function playableCards(state: GameState, c: Character): readonly Card[] {
  if (state.phase !== "Play" || state.pending !== null) return [];
  const p = playerOf(state, c);
  if (p.down || lockedOut(state, c) || capReached(state)) return [];
  return p.hand.filter((card) => payOptions(state, c, card.id).length >= costOf(state, c, card));
}

/** Every non-Stuff card this character owns, across deck, hand and discard pile. */
export function ownedPlayerCards(state: GameState, c: Character): readonly Card[] {
  const p = playerOf(state, c);
  return [...p.deck, ...p.hand, ...p.discard].filter((x) => x.kind === "player");
}

/* ------------------------------------------------------------ room choice */

export type ChooseRoomPending = Extract<Pending, { kind: "ChooseRoom" }>;

/**
 * The revealed rooms the players may enter. Ambush ("When revealed, you must
 * enter this room") takes the choice away: with one Ambush room revealed it is
 * the only entry, and with more, the players pick among them.
 */
export function enterableRooms(pending: ChooseRoomPending): readonly Room[] {
  const ambush = pending.options.filter((r) => r.keywords.includes("Ambush"));
  return ambush.length > 0 ? ambush : pending.options;
}

/** Enter `roomId`, putting the other revealed rooms on the bottom in the order they were revealed, where the answer names one. */
export function enterInShownOrder(pending: ChooseRoomPending, roomId: RoomId): Command {
  const bottom = pending.ordersRest ? pending.options.filter((r) => r.id !== roomId).map((r) => r.id) : [];
  return { type: "CHOOSE_ROOM", roomId, bottom };
}

/* ------------------------------------------------------------ the Stairwell */

/** How many of the current floor's rooms the team has Cleared. */
export const clearedOnFloor = (state: GameState): number =>
  state.cleared.filter((r) => r.tier === tierOf(state.floor)).length;

/**
 * Issue #344, `rules.stairwell: "chosen"`: the set-aside Stairwells the team
 * may go to right now with `GO_TO_STAIRWELL`. None under the rulebook's rules.
 *
 * With nothing pending this is the start of a turn: the Stairwell is on offer
 * under `stairwellChoice: "beforeReveal"` once enough rooms are Cleared
 * (`stairwellAfterCleared`), and always when the Floor deck is empty, when it
 * is all that is left. While rooms are revealed it is whatever the pending
 * `ChooseRoom` offers.
 */
export function stairwellsOnOffer(state: GameState): readonly Room[] {
  if (state.phase !== "Turn Start" || state.heldRoom || state.stairwells.length === 0) return [];
  const pending = state.pending;
  if (pending) return pending.kind === "ChooseRoom" ? (pending.stairwells ?? []) : [];
  if (state.floorDeck.length === 0) return state.stairwells;
  if (state.rules.stairwellChoice !== "beforeReveal") return [];
  return stairwellUnlocked(state) ? state.stairwells : [];
}

/** The command that goes to `stairwell` now: with rooms revealed, they all go to the bottom in the order shown, where the answer names one. */
export function goToStairwell(state: GameState, stairwell: Room): Command {
  const pending = state.pending;
  const bottom = pending?.kind === "ChooseRoom" && pending.ordersRest ? pending.options.map((r) => r.id) : [];
  return { type: "GO_TO_STAIRWELL", roomId: stairwell.id, bottom };
}

/** Whether the team has Cleared enough of this floor to choose its Stairwell (`rules.stairwellAfterCleared`). */
export const stairwellUnlocked = (state: GameState): boolean =>
  clearedOnFloor(state) >= state.rules.stairwellAfterCleared;

/**
 * Issue #344, `rules.stairwellFlee: "forbidden"`: whether this room is a
 * Stairwell the team cannot Flee. The Roof's follows `rules.roofFlee`.
 */
export function cannotFlee(state: GameState, room: Room): boolean {
  if (state.rules.stairwellFlee !== "forbidden" || room.kind !== "stairwell") return false;
  return state.floor < TOP_FLOOR || state.rules.roofFlee === "forbidden";
}

/** Whether a turn can start by revealing rooms: there is a Floor deck to reveal, or a held Stairwell to face again. */
export const canFlip = (state: GameState): boolean => state.floorDeck.length > 0 || state.heldRoom !== null;

/* -------------------------------------------------------------------- undo */

const REVEALING: ReadonlySet<DomainEvent["type"]> = new Set([
  "FLOOR_BUILT",
  "LAST_STAND_SURVIVED",
  "BAD_STUFF_RESHUFFLED",
  "ROOMS_REVEALED",
  "ROOM_FLIPPED",
  "CARD_DRAWN",
  "CARD_EXHAUSTED",
  "STUFF_TAKEN",
  "CARDS_PEEKED",
  "REWARD_REVEALED",
  "GOOD_STUFF_REVEALED",
  "REWARD_TAKEN",
]);

/**
 * Did this command show anybody something they cannot unsee? Undo is allowed
 * back to the last command that did. Playing and paying can be taken back;
 * seeing a card cannot — drawing and Exhausting both turn a hidden top-of-deck
 * card face up, so both count.
 */
export function revealsHiddenInfo(events: readonly DomainEvent[]): boolean {
  return events.some((e) => REVEALING.has(e.type));
}
