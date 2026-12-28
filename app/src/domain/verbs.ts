/* The engine's own verbs for moving cards around.
 *
 * Every rule and every card behaviour goes through these, so a card effect
 * announces itself with the same events a rule would. Nothing here decides
 * anything: the phase logic lives in engine.ts and the card text in
 * cards/behaviours.ts.
 *
 * Each verb takes the events array it should announce itself into and returns
 * the new state. Nothing mutates the state handed to it.
 */

import type {
  Card,
  Character,
  DiscardedFrom,
  DomainEvent,
  GameState,
  Pile,
  PlayerState,
  Room,
  Stat,
} from "./types";
import { shuffle } from "./rng";

export const CHARACTERS: readonly Character[] = ["Red", "Gray"];

export const other = (c: Character): Character => (c === "Red" ? "Gray" : "Red");

export const playerOf = (state: GameState, c: Character): PlayerState => state[c];

export const withPlayer = (state: GameState, c: Character, p: PlayerState): GameState =>
  c === "Red" ? { ...state, Red: p } : { ...state, Gray: p };

/** The face-down cards of any pile on the table (rulebook, Keywords: any deck). */
export function pileCards(state: GameState, pile: Pile): readonly (Card | Room)[] {
  switch (pile) {
    case "Red deck":
      return state.Red.deck;
    case "Gray deck":
      return state.Gray.deck;
    case "Floor deck":
      return state.floorDeck;
    case "Red reward pool":
      return state.pools.Red;
    case "Gray reward pool":
      return state.pools.Gray;
    case "Good Stuff pool":
      return state.pools.goodStuff;
    case "Bad Stuff pool":
      return state.pools.badStuff;
  }
}

/** Replace a pile on the table wholesale — for putting looked-at cards back. */
export function withPile(state: GameState, pile: Pile, cards: readonly (Card | Room)[]): GameState {
  switch (pile) {
    case "Red deck":
      return withPlayer(state, "Red", { ...state.Red, deck: cards as readonly Card[] });
    case "Gray deck":
      return withPlayer(state, "Gray", { ...state.Gray, deck: cards as readonly Card[] });
    case "Floor deck":
      return { ...state, floorDeck: cards as readonly Room[] };
    case "Red reward pool":
      return { ...state, pools: { ...state.pools, Red: cards as readonly Card[] } };
    case "Gray reward pool":
      return { ...state, pools: { ...state.pools, Gray: cards as readonly Card[] } };
    case "Good Stuff pool":
      return { ...state, pools: { ...state.pools, goodStuff: cards as readonly Card[] } };
    case "Bad Stuff pool":
      return { ...state, pools: { ...state.pools, badStuff: cards as readonly Card[] } };
  }
}

/** Everyone not Down. A Down character is skipped by everything (rulebook, Going Down). */
export const standing = (state: GameState): readonly Character[] =>
  CHARACTERS.filter((c) => !state[c].down);

/* --------------------------------------------------------------- discarding */

/**
 * Setup: to discard is to move a card to its owner's discard pile — gone for
 * the floor. Stuff discards like anything else; the Scrapyard only comes into
 * it at ascension (rulebook, Ascending).
 */
export function discard(
  state: GameState,
  c: Character,
  card: Card,
  from: DiscardedFrom,
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  events.push({ type: "CARD_DISCARDED", character: c, card, from });
  return withPlayer(state, c, { ...p, discard: [...p.discard, card] });
}

/** Rulebook, Going Down: one character going Down ends the run (rulebook, Winning and losing). */
export function goDown(
  state: GameState,
  c: Character,
  cause: string,
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  if (p.down) return state;
  // `rules.down: "outForFloor"` (design archive, ticket 14): "A Down character is out
  // for the rest of the floor." "Going Down discards the hand." The run goes on;
  // it ends at the start of a turn with both Down (engine.ts, `finishCleanup`).
  const out = state.rules.down === "outForFloor";
  events.push({ type: "WENT_DOWN", character: c, cause, ...(out ? { out: true as const } : {}) });
  let next = withPlayer(state, c, { ...p, down: true, hand: [] });
  for (const card of p.hand) next = discard(next, c, card, "hand", events);
  if (out) return next;
  events.push({ type: "GAME_OVER", outcome: "Defeat" });
  return { ...next, phase: "GameOver", outcome: "Defeat" };
}

/**
 * Rulebook, Keywords: Empty deck — shared by draw and Exhaust, the two ways a card can be
 * taken off the top of a deck. If the deck is empty, the discard pile
 * reshuffles into a new deck first. Callers check that one of the two holds a
 * card; if neither does, the character goes Down here as a guard — the caller
 * sees that as a `null` card and a state already moved to `GameOver`.
 */
function takeTopOfDeck(
  state: GameState,
  c: Character,
  cause: string,
  events: DomainEvent[],
): readonly [GameState, Card | null] {
  const next = deckAtLeast(state, c, 1, events);
  const p = playerOf(next, c);
  const card = p.deck[0];
  if (!card) return [goDown(next, c, cause, events), null];
  return [withPlayer(next, c, { ...p, deck: p.deck.slice(1) }), card];
}

/**
 * Rulebook, Each Turn: Empty Deck. When the deck holds fewer than `n` cards the
 * discard pile is shuffled in beneath what is left, so the top `n` are the cards
 * a run of draws would meet.
 */
export function deckAtLeast(
  state: GameState,
  c: Character,
  n: number,
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  if (p.deck.length >= n || p.discard.length === 0) return state;
  const [shuffled, seed] = shuffle(p.discard, state.seed);
  events.push({ type: "DISCARD_RESHUFFLED", character: c, cards: shuffled.length });
  return withPlayer({ ...state, seed }, c, { ...p, deck: [...p.deck, ...shuffled], discard: [] });
}

/** Rulebook, Going Down: a character with no cards in hand, deck or discard pile has run out. */
export function outOfCards(state: GameState, c: Character): boolean {
  const p = playerOf(state, c);
  return p.hand.length === 0 && p.deck.length === 0 && p.discard.length === 0;
}

/**
 * Rulebook, Card anatomy: Keywords: `Exhaust X` and `Exhaust X cards from your
 * deck`. A printed line only owes the cards: the engine picks them where no
 * choice is left and asks the player for the rest, once nothing else is waiting.
 */
export function oweExhaust(
  state: GameState,
  c: Character,
  amount: number,
  cause: string,
  fromDeck: boolean,
  preventable = false,
): GameState {
  if (amount <= 0) return state;
  const t = state.thisTurn;
  const owed = { character: c, amount, cause, fromDeck, ...(preventable ? { preventable: true as const } : {}) };
  return { ...state, thisTurn: { ...t, exhaustOwed: [...t.exhaustOwed, owed] } };
}

/**
 * Move one card to the Exhaust pile: a card from the hand or the discard pile,
 * or the top card of the deck, where the Empty deck rule applies.
 */
export function exhaustOne(
  state: GameState,
  c: Character,
  from: Card | "deck",
  cause: string,
  events: DomainEvent[],
): GameState {
  let next: GameState;
  let card: Card;
  if (from === "deck") {
    const [after, top] = takeTopOfDeck(state, c, cause, events);
    if (!top) return after; // Went Down — the run is over.
    next = after;
    card = top;
  } else {
    const zone = playerOf(state, c).hand.some((x) => x.id === from.id) ? "hand" : "discard";
    next = takeFrom(state, c, zone, [from]);
    card = from;
  }
  const exhausting = playerOf(next, c);
  events.push({ type: "CARD_EXHAUSTED", character: c, card });
  next = withPlayer(next, c, { ...exhausting, exhaust: [...exhausting.exhaust, card] });
  return countExhausted(next, c, 1, from === "deck");
}

function countExhausted(state: GameState, c: Character, n: number, fromDeck: boolean): GameState {
  const t = state.thisTurn;
  return {
    ...state,
    thisTurn: {
      ...t,
      exhausted: { ...t.exhausted, [c]: t.exhausted[c] + n },
      exhaustedFromDeck: fromDeck
        ? { ...t.exhaustedFromDeck, [c]: t.exhaustedFromDeck[c] + n }
        : t.exhaustedFromDeck,
    },
  };
}

/**
 * Rulebook, Each Turn, Play: the cards you pay with go from hand to your discard pile (Scrapped
 * under Corrosive); paying is not Exhausting. No event: `COST_PAID` says so.
 */
export function payCostFromHand(state: GameState, c: Character, cards: readonly Card[]): GameState {
  const next = takeFrom(state, c, "hand", cards);
  if (state.activeRoom?.keywords.includes("Corrosive")) {
    // Corrosive (Cards paid here are Scrapped, not discarded.): they go to the Scrapyard.
    return { ...next, scrapyard: [...next.scrapyard, ...cards] };
  }
  const p = playerOf(next, c);
  return withPlayer(next, c, { ...p, discard: [...p.discard, ...cards] });
}

/** Rulebook, Card anatomy: Keywords: `Discard X cards from your hand` — a cost you chose. */
export function discardFromHand(
  state: GameState,
  c: Character,
  cards: readonly Card[],
  events: DomainEvent[],
): GameState {
  const ids = new Set(cards.map((x) => x.id));
  const p = playerOf(state, c);
  let next = withPlayer(state, c, { ...p, hand: p.hand.filter((x) => !ids.has(x.id)) });
  for (const card of cards) next = discard(next, c, card, "hand", events);
  return next;
}

/* ----------------------------------------------------------------- drawing */

/**
 * Each Turn, Turn Start: draw one card, straight to hand. Nothing caps a single draw
 * — Turn Start's own "until you hold 5" is a stopping condition the caller
 * applies, not a rule this verb enforces, so a card that draws you a card
 * outside that step is never burned or refused; the hand may exceed 5
 * (rulebook, About the game).
 *
 * `forced` marks a draw that a card's text made someone else take, as opposed
 * to one they chose. It is stamped onto the resulting event so a card that
 * triggers off draws can tell its own forced draw apart from one that counts
 * toward triggering it again (see `My Head Is Quantum Spinning`, which must
 * not chain off the draw it just forced).
 *
 * `turnStart` marks one of Turn Start's own automatic draws, as opposed to a
 * card-driven draw during Play — see `My Head Is Quantum Spinning`, which
 * only hears the latter.
 *
 * `additional` marks the extra draw a held `Grav Harness` makes, which does
 * not trigger another.
 *
 * Rulebook, Going Down: a draw with the deck, discard pile and hand all empty puts that
 * character Down, which ends the run; with cards in hand it takes nothing. Every
 * draw goes through here, so this is the one place that needs to know.
 */
export function drawOne(
  state: GameState,
  c: Character,
  events: DomainEvent[],
  forced = false,
  turnStart = false,
  additional = false,
): GameState {
  const p = playerOf(state, c);
  const takesNothing = !p.down && p.hand.length > 0 && p.deck.length === 0 && p.discard.length === 0;
  const next = attemptDraw(state, c, events, forced, turnStart, additional);
  if (takesNothing) events.push({ type: "DRAW_CAME_UP_SHORT", character: c, asked: 1, took: 0 });
  return next;
}

function attemptDraw(
  state: GameState,
  c: Character,
  events: DomainEvent[],
  forced: boolean,
  turnStart: boolean,
  additional: boolean,
): GameState {
  const p = playerOf(state, c);
  if (p.down) return state;
  if (p.deck.length === 0 && p.discard.length === 0) {
    // Rulebook, Going Down: only a character out of cards goes Down. With cards
    // in hand and nothing to draw from, the draw takes nothing.
    return p.hand.length === 0 ? goDown(state, c, "had no cards left to draw", events) : state;
  }
  const [after, card] = takeTopOfDeck(state, c, "drew from an empty deck and discard pile", events);
  if (!card) return after; // Went Down — the run is over.
  const drawing = playerOf(after, c);
  events.push({ type: "CARD_DRAWN", character: c, card, forced, turnStart, additional });
  return withPlayer(after, c, {
    ...drawing,
    hand: [...drawing.hand, card],
    drewThisTurn: drawing.drewThisTurn + 1,
  });
}

/** `count` draws in a row; a draw that puts the character Down ends the run and stops the rest. */
export function drawCards(
  state: GameState,
  c: Character,
  count: number,
  events: DomainEvent[],
): GameState {
  let next = state;
  let took = 0;
  for (let i = 0; i < count; i++) {
    const before = playerOf(next, c).drewThisTurn;
    next = attemptDraw(next, c, events, false, false, false);
    took += playerOf(next, c).drewThisTurn - before;
  }
  if (took < count && !playerOf(next, c).down) {
    events.push({ type: "DRAW_CAME_UP_SHORT", character: c, asked: count, took });
  }
  return next;
}

/**
 * Rulebook, Going Down: no card may be put into a Down character's hand — you cannot park Stuff on
 * a partner who is out.
 */
export function moveToHand(
  state: GameState,
  c: Character,
  card: Card,
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  if (p.down) return state;
  events.push({ type: "CARD_TO_HAND", character: c, card });
  return withPlayer(state, c, { ...p, hand: [...p.hand, card] });
}

/* ---------------------------------------------------------------- the piles */

/** Rulebook, Card anatomy: Keywords: to Scrap is to move a card to the Scrapyard, gone for the run. */
export function scrap(
  state: GameState,
  c: Character | null,
  card: Card,
  events: DomainEvent[],
): GameState {
  events.push({ type: "CARD_SCRAPPED", character: c, card });
  return { ...state, scrapyard: [...state.scrapyard, card] };
}

/** A Bad Stuff card's "Play: Scrap this card.", once the rest of its Play line has resolved. It goes from hand, never through the play zone. */
export function scrapFromHand(
  state: GameState,
  c: Character,
  card: Card,
  events: DomainEvent[],
): GameState {
  if (!playerOf(state, c).hand.some((x) => x.id === card.id)) return state;
  return scrap(takeFrom(state, c, "hand", [card]), c, card, events);
}

/** The items in an order picked from the seed. Returns them and the state with the seed advanced. */
export function inRandomOrder<T>(state: GameState, items: readonly T[]): readonly [readonly T[], GameState] {
  if (items.length < 2) return [items, state];
  const [shuffled, seed] = shuffle(items, state.seed);
  return [shuffled, { ...state, seed }];
}

/** Shuffle cards into a character's deck. Returns the state with the seed advanced. */
export function shuffleIntoDeck(
  state: GameState,
  c: Character,
  cards: readonly Card[],
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  const [deck, seed] = shuffle([...p.deck, ...cards], state.seed);
  if (cards.length > 0) events.push({ type: "CARDS_SHUFFLED_IN", character: c, cards });
  return withPlayer({ ...state, seed }, c, { ...p, deck });
}

/**
 * Cards a character no longer holds, lifted out of one named pile. No event:
 * the verb that receives them says so.
 *
 * Rulebook, Setup: the Exhaust pile is otherwise permanent — nothing else
 * takes a card back out of it except a card that says it can.
 */
export function takeFrom(
  state: GameState,
  c: Character,
  pile: "hand" | "discard" | "exhaust" | "deck",
  cards: readonly Card[],
): GameState {
  const ids = new Set(cards.map((x) => x.id));
  const p = playerOf(state, c);
  const without = (list: readonly Card[]) => list.filter((x) => !ids.has(x.id));
  if (pile === "hand") return withPlayer(state, c, { ...p, hand: without(p.hand) });
  if (pile === "discard") return withPlayer(state, c, { ...p, discard: without(p.discard) });
  if (pile === "deck") return withPlayer(state, c, { ...p, deck: without(p.deck) });
  return withPlayer(state, c, { ...p, exhaust: without(p.exhaust) });
}

/** Cards lifted out of the play zone. No event: the verb that receives them says so. */
export function takeFromPlay(state: GameState, cards: readonly Card[]): GameState {
  const ids = new Set(cards.map((x) => x.id));
  return { ...state, playZone: state.playZone.filter((p) => !ids.has(p.card.id)) };
}

/**
 * Rulebook, Keywords: `Reveal a card reward` — a taken reward goes into the
 * discard pile, so it reaches the deck the next time the discard pile is
 * shuffled in. No event: `REWARD_TAKEN` says so.
 */
export function gainToDiscard(state: GameState, c: Character, card: Card): GameState {
  const p = playerOf(state, c);
  return withPlayer(state, c, { ...p, discard: [...p.discard, card] });
}

export function moveToDiscard(
  state: GameState,
  c: Character,
  cards: readonly Card[],
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  for (const card of cards) events.push({ type: "CARD_MOVED", character: c, card, to: "discard" });
  return withPlayer(state, c, { ...p, discard: [...p.discard, ...cards] });
}

/** Under the deck, so it is the last thing you will see rather than the next. */
export function moveToBottomOfDeck(
  state: GameState,
  c: Character,
  cards: readonly Card[],
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  for (const card of cards) events.push({ type: "CARD_MOVED", character: c, card, to: "deck" });
  return withPlayer(state, c, { ...p, deck: [...p.deck, ...cards] });
}

/**
 * A card taking itself back out of the play zone and into its owner's hand.
 *
 * Rulebook, Going Down: no card may be put into a Down character's hand, so a card whose owner is
 * out stays in the play zone and is discarded with everything else.
 */
export function returnToHand(
  state: GameState,
  c: Character,
  card: Card,
  events: DomainEvent[],
): GameState {
  if (!state.playZone.some((p) => p.card.id === card.id)) return state;
  if (playerOf(state, c).down) return state;
  return moveToHand(takeFromPlay(state, [card]), c, card, events);
}

/** Arm a free play: the next card played this turn costs nothing, whoever plays it. */
export const grantFreePlay = (state: GameState): GameState => ({
  ...state,
  thisTurn: { ...state.thisTurn, freePlays: state.thisTurn.freePlays + 1 },
});

/** Drop every free play nobody used. The discount is for a card played this turn. */
export const clearFreePlays = (state: GameState): GameState =>
  state.thisTurn.freePlays === 0
    ? state
    : { ...state, thisTurn: { ...state.thisTurn, freePlays: 0 } };

/** Use up one free play, as the card it paid for is played. */
export const spendFreePlay = (state: GameState): GameState => ({
  ...state,
  thisTurn: { ...state.thisTurn, freePlays: Math.max(0, state.thisTurn.freePlays - 1) },
});

/** Pivot: bank a one-shot "-1 cost" charge for this character's own next play. */
export const grantPlayDiscount = (state: GameState, c: Character): GameState => ({
  ...state,
  thisTurn: {
    ...state.thisTurn,
    playDiscount: { ...state.thisTurn.playDiscount, [c]: state.thisTurn.playDiscount[c] + 1 },
  },
});

/** Spend one charge, as the next card that character plays is played. */
export const spendPlayDiscount = (state: GameState, c: Character): GameState => ({
  ...state,
  thisTurn: {
    ...state.thisTurn,
    playDiscount: { ...state.thisTurn.playDiscount, [c]: Math.max(0, state.thisTurn.playDiscount[c] - 1) },
  },
});

/** Drop every play discount nobody used. It is for a card played this turn. */
export const clearPlayDiscount = (state: GameState): GameState =>
  state.thisTurn.playDiscount.Red === 0 && state.thisTurn.playDiscount.Gray === 0
    ? state
    : { ...state, thisTurn: { ...state.thisTurn, playDiscount: { Red: 0, Gray: 0 } } };

/** Rulebook, Card anatomy: Keywords: Exhaust a chosen card from hand, gone for the run. */
export function exhaustFromHand(
  state: GameState,
  c: Character,
  cards: readonly Card[],
  events: DomainEvent[],
): GameState {
  let next = takeFrom(state, c, "hand", cards);
  for (const card of cards) {
    const p = playerOf(next, c);
    events.push({ type: "CARD_EXHAUSTED", character: c, card });
    next = withPlayer(next, c, { ...p, exhaust: [...p.exhaust, card] });
  }
  return countExhausted(next, c, cards.length, false);
}

/**
 * Draining (Cards played here are Exhausted at Cleanup, not discarded.): a played card goes
 * from the play zone to its owner's Exhaust pile. The caller clears the play zone.
 */
export function exhaustFromPlay(
  state: GameState,
  c: Character,
  card: Card,
  events: DomainEvent[],
): GameState {
  const p = playerOf(state, c);
  events.push({ type: "CARD_EXHAUSTED", character: c, card });
  return countExhausted(withPlayer(state, c, { ...p, exhaust: [...p.exhaust, card] }), c, 1, false);
}

const bankFor = (state: GameState, c: Character, oomph: number, scramble: number) => ({
  ...state.thisTurn.banked,
  [c]: {
    oomph: state.thisTurn.banked[c].oomph + oomph,
    scramble: state.thisTurn.banked[c].scramble + scramble,
  },
});

/** Bank a stat gain against this turn's shared pool, and against `c`'s side. */
export const applyPoolBonus = (
  state: GameState,
  c: Character,
  stat: Stat,
  amount: number,
): GameState => {
  const oomph = stat === "Oomph" ? amount : 0;
  const scramble = stat === "Scramble" ? amount : 0;
  return {
    ...state,
    thisTurn: {
      ...state.thisTurn,
      poolBonus: {
        oomph: state.thisTurn.poolBonus.oomph + oomph,
        scramble: state.thisTurn.poolBonus.scramble + scramble,
      },
      banked: bankFor(state, c, oomph, scramble),
    },
  };
};

/** Put a card on top of a deck. Nothing shuffles during a floor, so it is next. */
export function topDeck(state: GameState, c: Character, card: Card): GameState {
  const p = playerOf(state, c);
  return withPlayer(state, c, { ...p, deck: [card, ...p.deck] });
}

/* -------------------------------------------------------------------- Stuff */

/**
 * Rulebook, Keywords: `Get X Good Stuff` — earning Good Stuff only counts it
 * as owed. The engine reveals a spread of 3 for each piece owed as soon as
 * nothing else is waiting (`offerGoodStuff` in engine.ts), so a card that
 * earns it mid-effect (Crowbar) never has to suspend. A Down character earns
 * nothing.
 */
export function earnGoodStuff(
  state: GameState,
  c: Character,
  count: number,
  source?: string,
): GameState {
  if (count <= 0 || playerOf(state, c).down) return state;
  const { goodStuffOwed: owed, goodStuffSources: sources } = state.thisTurn;
  const earned = Array.from({ length: count }, () => source);
  return {
    ...state,
    thisTurn: {
      ...state.thisTurn,
      goodStuffOwed: { ...owed, [c]: owed[c] + count },
      goodStuffSources: { ...sources, [c]: [...sources[c], ...earned] },
    },
  };
}

/**
 * Rulebook, Keywords: `Get Good Stuff` — the picks from one set of spreads go
 * into hand at the same time, and every other revealed card goes to the
 * bottom of the pool in the order `bottom` names. A null pick keeps nothing.
 *
 * Every piece handed over is also tallied on `thisTurn.goodStuffTaken`, which
 * is how Crowbar's own "if you got any Good Stuff this turn" looks backward
 * at what has already landed.
 */
export function giveGoodStuff(
  state: GameState,
  spreads: readonly { readonly character: Character; readonly cards: readonly Card[] }[],
  picked: readonly (Card | null)[],
  bottom: readonly Card[],
  events: DomainEvent[],
): GameState {
  const revealed = new Set(spreads.flatMap((s) => s.cards.map((x) => x.id)));
  let next: GameState = {
    ...state,
    pools: {
      ...state.pools,
      goodStuff: [...state.pools.goodStuff.filter((x) => !revealed.has(x.id)), ...bottom],
    },
  };
  spreads.forEach((spread, i) => {
    const card = picked[i];
    if (!card) return;
    const c = spread.character;
    events.push({ type: "STUFF_TAKEN", character: c, card });
    next = moveToHand(next, c, card, events);
    next = {
      ...next,
      thisTurn: {
        ...next.thisTurn,
        goodStuffTaken: { ...next.thisTurn.goodStuffTaken, [c]: next.thisTurn.goodStuffTaken[c] + 1 },
      },
    };
  });
  return next;
}

/** Rulebook, Keywords: `Get Bad Stuff` — the top card of the pool, unchosen, into your hand. */
export function dealBadStuff(
  state: GameState,
  c: Character,
  count: number,
  events: DomainEvent[],
): GameState {
  let next = state;
  for (let i = 0; i < count; i++) {
    if (playerOf(next, c).down) return next; // takes no punishments (rulebook, Going Down)
    const [card, rest, seed] = drawFromPool(next.pools.badStuff, next.seed);
    if (!card) {
      const fix = next.rules.badStuffPoolEmpty;
      const scrapped = next.scrapyard.filter((x) => x.kind === "bad_stuff");
      if ((fix === "reshuffleScrapped" || fix === "reshuffleThenExhaust1") && scrapped.length > 0) {
        // MACHINE-MADE proposal (rules.ts): the Scrapped Bad Stuff becomes a new pool.
        const [badStuff, reshuffled] = shuffle(scrapped, next.seed);
        events.push({ type: "BAD_STUFF_RESHUFFLED", cards: badStuff.length });
        next = {
          ...next,
          seed: reshuffled,
          scrapyard: next.scrapyard.filter((x) => x.kind !== "bad_stuff"),
          pools: { ...next.pools, badStuff },
        };
        i -= 1;
        continue;
      }
      if (fix === "exhaust1" || fix === "reshuffleThenExhaust1") {
        // MACHINE-MADE proposal (rules.ts): Exhaust 1 for each Bad Stuff the pool could not give.
        const owed = count - i;
        events.push({ type: "STUFF_POOL_EMPTY", character: c, pool: "bad_stuff", exhausts: owed });
        return oweExhaust(next, c, owed, "the empty Bad Stuff pool", false, true);
      }
      events.push({ type: "STUFF_POOL_EMPTY", character: c, pool: "bad_stuff" });
      return next;
    }
    next = { ...next, seed, pools: { ...next.pools, badStuff: rest } };
    events.push({ type: "STUFF_TAKEN", character: c, card });
    next = moveToHand(next, c, card, events);
  }
  return next;
}

/** Has this once-per-turn trigger already gone off? */
export const hasFired = (state: GameState, key: string): boolean =>
  state.thisTurn.fired.includes(key);

/** Mark a once-per-turn trigger as spent, so an effect that could feed itself fires once. */
export const markFired = (state: GameState, key: string): GameState => ({
  ...state,
  thisTurn: { ...state.thisTurn, fired: [...state.thisTurn.fired, key] },
});

/**
 * A Stuff pool is an ordered pile, shuffled once at setup. Gaining from it
 * takes the top card with no reshuffle, so a reorder (Hack the Doors, Catch
 * Your Breath) decides what comes next.
 */
function drawFromPool(
  pool: readonly Card[],
  seed: number,
): readonly [Card | null, readonly Card[], number] {
  if (pool.length === 0) return [null, pool, seed];
  return [pool[0] as Card, pool.slice(1), seed];
}

