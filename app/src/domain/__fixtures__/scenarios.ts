/* Named, reachable states for the dev-only fixture loader (`?fixture=<name>`).
 *
 * Built with the same rig helpers the domain tests use, so a fixture is a few
 * lines and cannot drift from the engine's types. Every state here is one the
 * engine actually produced: either played to from a rigged starting point, or
 * hand-set the same way the tests in `../ascending.test.ts` and
 * `../going-down.test.ts` already do for a phase, a flag, or an offer.
 *
 * Test scaffolding, not content — no vitest import here, so this stays
 * reachable from the app's dev-only bundle without pulling a test runner in.
 */

import type { DomainEvent, GameState } from "../types";
import { card, goodStuffShaft, must, pile, play, player, resetRig, rig, room, type Ran, standIn, standInPile, OOMPH_3, SCRAMBLE_3 } from "./rig";

export interface Fixture {
  readonly name: string;
  /** One line, shown beside the name when the list is printed. */
  readonly description: string;
  build(): GameState;
  /**
   * The narrated events leading to `build()`'s state, for a screen that needs
   * the log itself to be looked at. Most fixtures leave the log empty — it is
   * cheaper to park on the state directly than to replay into it.
   */
  events?(): readonly DomainEvent[];
}

const SORTING_ROOM = "Security Turnstile";
const CLEARED_ROOM = "The Sentry Drone";

/** Play phase, just flipped: both hands already drawn to 5 (Turn Start runs both steps at once). */
function playing(): GameState {
  const state = rig({
    phase: "Turn Start",
    floorDeck: [room(SORTING_ROOM)],
    Red: player({ deck: pile("Shove", 8) }),
    Gray: player({ deck: pile("Duck Under", 8) }),
  });
  const { state: next } = play(state, [{ type: "FLIP_ROOM" }]);
  return next;
}

/** Sharing Is Caring in play: Red can pay for Charge from Gray's hand. */
function sharingIsCaring(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Red: player({ deck: pile("Shove", 4), hand: [card("Charge"), card("Shove")] }),
    Gray: player({ deck: pile("Duck Under", 4), hand: [card("Sharing Is Caring"), ...pile("Duck Under", 3)] }),
  });
  const sharing = state.Gray.hand[0];
  if (!sharing) throw new Error("rig");
  return must(state, { type: "PLAY_CARD", character: "Gray", cardId: sharing.id, payWith: [] }).state;
}

/** A pending `ChooseDraw`: Synergy Link's "you may draw 1 card", plus 1 more once Red has played. */
function synergyLinkDraw(redPlayed: boolean): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Red: player({ deck: pile("Shove", 4), hand: redPlayed ? [standIn(SCRAMBLE_3)] : [] }),
    Gray: player({ deck: pile("Duck Under", 6), hand: [card("Synergy Link"), card("Duck Under")] }),
  });
  const [red] = state.Red.hand;
  const ready = red
    ? must(state, { type: "PLAY_CARD", character: "Red", cardId: red.id, payWith: [] }).state
    : state;
  const [link, payment] = ready.Gray.hand;
  if (!link || !payment) throw new Error("rig");
  return must(ready, { type: "PLAY_CARD", character: "Gray", cardId: link.id, payWith: [payment.id] }).state;
}

/** A pending `ChooseCards`: Automated Defense Turret asks Gray whether to Scrap a card. */
function choosingCards(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room("Automated Defense Turret"),
    Red: player({
      deck: pile("Shove", 4),
      hand: [card("Charge"), card("Charge"), standIn(OOMPH_3), ...pile("Shove", 4)],
    }),
    Gray: player({ deck: pile("Duck Under", 4), hand: [card("Rust")] }),
  });
  const r = state.Red.hand;
  const { state: afterPlay } = play(state, [
    { type: "PLAY_CARD", character: "Red", cardId: r[0]!.id, payWith: [r[3]!.id, r[4]!.id] },
    { type: "PLAY_CARD", character: "Red", cardId: r[1]!.id, payWith: [r[5]!.id, r[6]!.id] },
    { type: "PLAY_CARD", character: "Red", cardId: r[2]!.id, payWith: [] },
    { type: "END_PLAY" },
  ]);
  return afterPlay;
}

/** A pending `OrderCards`: Hack the Doors has peeked the top three rooms of the Floor deck. */
function orderingCards(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Gray: player({ deck: pile("Duck Under", 4), hand: [card("Hack the Doors"), card("Duck Under")] }),
    floorDeck: [room(SORTING_ROOM), room("Puzzle Room"), room("The Sentry Drone")],
  });
  const [hack, pay] = state.Gray.hand;
  if (!hack || !pay) throw new Error("rig");
  const asked = must(state, { type: "PLAY_CARD", character: "Gray", cardId: hack.id, payWith: [pay.id] });
  return must(asked.state, { type: "CHOOSE_PILE", pile: "Floor deck" }).state;
}

/** A pending `ChooseGoodStuff`: a Puzzle Room that pays both players Good Stuff, and both spreads are face up. */
function goodStuffSpread(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: goodStuffShaft(),
    Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3), ...standInPile(SCRAMBLE_3, 2)] }),
    Gray: player({ deck: pile("Duck Under", 5) }),
  });
  const [pry, coil, coil2] = state.Red.hand;
  if (!pry || !coil || !coil2) throw new Error("rig");
  const { state: asked } = play(state, [
    { type: "PLAY_CARD", character: "Red", cardId: pry.id, payWith: [] },
    { type: "PLAY_CARD", character: "Red", cardId: coil.id, payWith: [] },
    { type: "PLAY_CARD", character: "Red", cardId: coil2.id, payWith: [] },
    { type: "END_PLAY" },
  ]);
  return asked;
}

/** The same Good Stuff choice once Red has kept a card: Gray's spread is the one being answered. */
function goodStuffSecond(): GameState {
  const asked = goodStuffSpread();
  const p = asked.pending;
  const first = p?.kind === "ChooseGoodStuff" ? p.options[0] : undefined;
  if (!first) throw new Error("rig");
  const kept = must(asked, { type: "CHOOSE_CARDS", cardIds: [first.id] }).state;
  if (kept.pending?.kind !== "OrderCards") return kept;
  return must(kept, { type: "ORDER_CARDS", cardIds: kept.pending.cards.map((c) => c.id) }).state;
}

/** A pending `ChooseRoom`: Turn Start has revealed three rooms to enter one of. */
function roomReveal(): GameState {
  const state = rig({
    phase: "Turn Start",
    floorDeck: [room(SORTING_ROOM), room(CLEARED_ROOM), room("Maintenance"), room("Gears & Glitch")],
    Red: player({ deck: pile("Shove", 8) }),
    Gray: player({ deck: pile("Duck Under", 8) }),
  });
  return play(state, [{ type: "FLIP_ROOM" }]).state;
}

/** A pending `TakeReward`: Maintenance revealed the top 3 of Red's reward pool. */
function cardReward(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room("Maintenance"),
    Red: player({
      deck: pile("Shove", 5),
      hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
    }),
    Gray: player({ deck: pile("Duck Under", 5) }),
  });
  const r = state.Red.hand;
  const { state: asked } = play(state, [
    { type: "PLAY_CARD", character: "Red", cardId: r[0]!.id, payWith: [r[1]!.id, r[2]!.id] },
    { type: "PLAY_CARD", character: "Red", cardId: r[3]!.id, payWith: [] },
    { type: "END_PLAY" },
  ]);
  return asked;
}

/** A pending `TakeReward` printed by a Stairwell: The Sentry Drone's Oomph 8 line, Red first. */
function stairwellReward(): GameState {
  const state = rig({
    phase: "Play",
    floor: 1,
    activeRoom: room("The Sentry Drone"),
    Red: player({
      deck: pile("Shove", 5),
      hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3), standIn(OOMPH_3)],
    }),
    Gray: player({ deck: pile("Duck Under", 5) }),
  });
  const r = state.Red.hand;
  const { state: asked } = play(state, [
    { type: "PLAY_CARD", character: "Red", cardId: r[0]!.id, payWith: [r[1]!.id, r[2]!.id] },
    { type: "PLAY_CARD", character: "Red", cardId: r[3]!.id, payWith: [] },
    { type: "PLAY_CARD", character: "Red", cardId: r[4]!.id, payWith: [] },
    { type: "END_PLAY" },
  ]);
  return asked;
}

/** A pending `ChooseCharacter` raised at Outcome: Gears & Glitch's Oomph 7 and Scramble 7 line asks who reveals the card reward. */
function outcomeChoice(): GameState {
  const state = rig({
    phase: "Play",
    floor: 1,
    activeRoom: room("Gears & Glitch"),
    Red: player({ deck: pile("Shove", 5), hand: standInPile(OOMPH_3, 3) }),
    Gray: player({
      deck: pile("Duck Under", 5),
      hand: standInPile(SCRAMBLE_3, 3),
    }),
  });
  const plays = [...state.Red.hand.map((c) => ["Red", c.id] as const), ...state.Gray.hand.map((c) => ["Gray", c.id] as const)];
  const { state: asked } = play(state, [
    ...plays.map(([character, cardId]) => ({ type: "PLAY_CARD" as const, character, cardId, payWith: [] })),
    { type: "END_PLAY" },
  ]);
  return asked;
}

/** A pending `ChooseCards` raised at Cleanup: Spore Cloud's own discard question. */
function cleanupChoice(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Red: player({
      deck: pile("Shove", 3),
      hand: [card("Spore Cloud"), card("Shove"), card("Shove"), card("Shove")],
    }),
    Gray: player({ deck: pile("Duck Under", 3) }),
  });
  const { state: asked } = must(state, { type: "END_PLAY" });
  return asked;
}

/** Fast Follow priced free despite Sluggish's +1, once Gray has played a card. */
function fastFollowFree(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Red: player({
      deck: pile("Shove", 4),
      hand: [card("Fast Follow"), card("Sluggish"), ...pile("Shove", 3)],
    }),
    Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
  });
  const grayCard = state.Gray.hand[0];
  if (!grayCard) throw new Error("rig");
  const { state: next } = must(state, {
    type: "PLAY_CARD",
    character: "Gray",
    cardId: grayCard.id,
    payWith: [],
  });
  return next;
}

/**
 * Every way a cost can look in one Play phase: Gray has played, so Red's Fast
 * Follow is free and the rest of Red's hand costs what it prints. Gray holds
 * Sluggish, so all of Gray's hand costs 1 more, and Pick The Lock is out of reach.
 */
function changedCosts(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Red: player({
      deck: pile("Shove", 4),
      hand: [card("Fast Follow"), card("Charge"), card("Bull Rush"), ...pile("Shove", 2)],
    }),
    Gray: player({
      deck: pile("Duck Under", 4),
      hand: [card("Duck Under"), standIn(SCRAMBLE_3), card("Pick The Lock"), card("Sluggish"), ...pile("Duck Under", 2)],
    }),
  });
  const [payment, played] = state.Gray.hand;
  if (!payment || !played) throw new Error("rig");
  return must(state, { type: "PLAY_CARD", character: "Gray", cardId: played.id, payWith: [payment.id] }).state;
}

/**
 * A pending `TakeReward` offering Red a Fast Follow in a turn Gray has played
 * in: in Red's hand it would be free, on offer it shows its printed 1 (#453).
 */
function fastFollowOffered(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room("Maintenance"),
    Red: player({ deck: pile("Shove", 5), hand: standInPile({ ...OOMPH_3, oomph: 7 }, 1) }),
    Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
  });
  const offered = [card("Fast Follow"), card("Heavy Pockets"), card("Brute Recycle")];
  const ready = { ...state, pools: { ...state.pools, Red: [...offered, ...state.pools.Red] } };
  const [red] = ready.Red.hand;
  const [gray] = ready.Gray.hand;
  if (!red || !gray) throw new Error("rig");
  return play(ready, [
    { type: "PLAY_CARD", character: "Gray", cardId: gray.id, payWith: [] },
    { type: "PLAY_CARD", character: "Red", cardId: red.id, payWith: [] },
    { type: "END_PLAY" },
  ]).state;
}

/** The run lost: Red went Down, which ended it on the spot (rulebook, Going Down). */
function gameOver(): GameState {
  return rig({
    phase: "GameOver",
    outcome: "Defeat",
    Red: player({ deck: [], hand: [], discard: pile("Shove", 3), down: true }),
    Gray: player({ deck: pile("Duck Under", 4), hand: pile("Duck Under", 2) }),
  });
}

/** Both hands holding the cards with the most printed text, to check none of it clips. */
function longestText(): GameState {
  return rig({
    phase: "Play",
    activeRoom: room(SORTING_ROOM),
    Red: player({
      deck: pile("Shove", 4),
      hand: [card("Junk Launcher"), card("A Pair Of Stitch-Em-Ups"), card("Panic")],
    }),
    Gray: player({
      deck: pile("Duck Under", 4),
      hand: [card("My Head Is Quantum Spinning"), card("Corrosive Acid")],
    }),
  });
}

/** Play phase, both play zones full, to check the zone reads as a row as wide as the hand. */
function playZoneFull(): GameState {
  const state = rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Red: player({ deck: pile("Shove", 3), hand: pile("Shove", 5) }),
    Gray: player({ deck: pile("Duck Under", 3), hand: pile("Duck Under", 5) }),
  });
  return {
    ...state,
    playZone: [
      ...pile("Shove", 4).map((c) => ({ owner: "Red" as const, card: c })),
      ...pile("Duck Under", 4).map((c) => ({ owner: "Gray" as const, card: c })),
    ],
  };
}

/** Play phase, seven cards in each hand, to check how a row reads once its cards overlap. */
function sevenCardHands(): GameState {
  return rig({
    phase: "Play",
    activeRoom: room(CLEARED_ROOM),
    Red: player({ deck: pile("Shove", 3), hand: pile("Shove", 7) }),
    Gray: player({ deck: pile("Duck Under", 3), hand: pile("Duck Under", 7) }),
  });
}

/**
 * Play phase: Sorting Room's Oomph 2 line owes Red a Good Stuff, but the pool
 * is dry. The reward line still prints, followed by the pool-empty line
 * rather than paying out in silence.
 */
function emptyGoodStuffPool(): Ran {
  const state = rig({
    phase: "Play",
    activeRoom: room(SORTING_ROOM),
    Red: player({
      deck: pile("Shove", 5),
      hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
    }),
    Gray: player({ deck: pile("Duck Under", 5) }),
  });
  const dry = { ...state, pools: { ...state.pools, goodStuff: [] } };
  const [chargeIn, payA, payB, oomphCard] = dry.Red.hand;
  if (!chargeIn || !payA || !payB || !oomphCard) throw new Error("rig");
  return play(dry, [
    { type: "PLAY_CARD", character: "Red", cardId: chargeIn.id, payWith: [payA.id, payB.id] },
    { type: "PLAY_CARD", character: "Red", cardId: oomphCard.id, payWith: [] },
    { type: "END_PLAY" },
  ]);
}

/** Wraps a builder so every fixture starts from the same, stable card ids. */
function stable(build: () => GameState): () => GameState {
  return () => {
    resetRig();
    return build();
  };
}

/** Same, for a builder whose events matter as much as the state it ends on. */
function stableRan(build: () => Ran): () => Ran {
  return () => {
    resetRig();
    return build();
  };
}

/**
 * The starting set: the screens PRs most often need a picture of. Add a
 * fixture here when a PR needs a state this set lacks — a builder is a few
 * `rig` calls, played or set by hand the same way a domain test would, ending
 * wherever the screen wants to be looked at.
 */
export const FIXTURES: readonly Fixture[] = [
  {
    name: "play",
    description: "Play phase, just flipped: both hands drawn to 5.",
    build: stable(playing),
  },
  {
    name: "sharing-is-caring",
    description: "Sharing Is Caring in play: Red pays for Charge with Gray's cards.",
    build: stable(sharingIsCaring),
  },
  {
    name: "synergy-link-draw",
    description: "Synergy Link's 'you may draw 1 card' pending a ChooseDraw answer.",
    build: stable(() => synergyLinkDraw(false)),
  },
  {
    name: "synergy-link-draw-two",
    description: "Synergy Link after Red has played: 'you may draw up to 2 cards' pending a ChooseDraw answer.",
    build: stable(() => synergyLinkDraw(true)),
  },
  {
    name: "choose-cards",
    description: "Automated Defense Turret's Scrap offer to Gray pending a ChooseCards answer.",
    build: stable(choosingCards),
  },
  {
    name: "order-cards",
    description: "Hack the Doors' OrderCards pending: the top three rooms of the Floor deck to put back.",
    build: stable(orderingCards),
  },
  {
    name: "outcome-choice",
    description: "A room's ChooseCharacter pending at Outcome (who reveals the reward).",
    build: stable(outcomeChoice),
  },
  {
    name: "good-stuff-spread",
    description: "Both players' Good Stuff spreads face up, Red choosing first.",
    build: stable(goodStuffSpread),
  },
  {
    name: "good-stuff-second",
    description: "Red has kept a Good Stuff card and ordered the rest; Gray's spread is up next.",
    build: stable(goodStuffSecond),
  },
  {
    name: "room-reveal",
    description: "Turn Start has revealed three rooms to enter one of.",
    build: stable(roomReveal),
  },
  {
    name: "card-reward",
    description: "A room's card reward: the top 3 of Red's reward pool, one to take or none.",
    build: stable(cardReward),
  },
  {
    name: "stairwell-reward",
    description: "A Stairwell's printed card reward: the top 3 of Red's reward pool, before Ascending.",
    build: stable(stairwellReward),
  },
  {
    name: "cleanup-choice",
    description: "Spore Cloud's own ChooseCards pending at Cleanup.",
    build: stable(cleanupChoice),
  },
  {
    name: "fast-follow-free",
    description: "Fast Follow priced free despite Sluggish's +1, once Gray has played.",
    build: stable(fastFollowFree),
  },
  {
    name: "changed-costs",
    description: "Costs in both hands: a free Fast Follow, the printed cost, and 1 more with Sluggish held.",
    build: stable(changedCosts),
  },
  {
    name: "fast-follow-offered",
    description: "Red's Level Up offers Fast Follow in a turn Gray has played: it shows its printed 1.",
    build: stable(fastFollowOffered),
  },
  {
    name: "game-over",
    description: "Red went Down, which ended the run on the spot.",
    build: stable(gameOver),
  },
  {
    name: "longest-text",
    description: "Both hands holding the cards with the most printed text.",
    build: stable(longestText),
  },
  {
    name: "play-zone",
    description: "Both play zones full, to check the zone reads as a row as wide as the hand.",
    build: stable(playZoneFull),
  },
  {
    name: "seven-card-hands",
    description: "Seven cards in each hand, to check how a row reads once its cards overlap.",
    build: stable(sevenCardHands),
  },
  (() => {
    const ran = stableRan(emptyGoodStuffPool);
    return {
      name: "empty-good-stuff",
      description: "A met reward line pays nothing from an empty Good Stuff pool.",
      build: () => ran().state,
      events: () => ran().events,
    };
  })(),
];

export const fixtureNames = (): readonly string[] => FIXTURES.map((f) => f.name);

/** Name and description only, for a listing — never the state-building function. */
export const fixtureList = (): readonly Pick<Fixture, "name" | "description">[] =>
  FIXTURES.map(({ name, description }) => ({ name, description }));

export function buildFixture(name: string): GameState | null {
  const fixture = FIXTURES.find((f) => f.name === name);
  return fixture ? fixture.build() : null;
}

/** The log leading to that fixture's state — empty unless the fixture says otherwise. */
export function fixtureEvents(name: string): readonly DomainEvent[] {
  const fixture = FIXTURES.find((f) => f.name === name);
  return fixture?.events ? fixture.events() : [];
}
