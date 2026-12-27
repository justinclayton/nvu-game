/* Rulebook, Ascending — shuffle everything into the deck, the rewards the Stairwell
 * printed, building the next floor. Stuff a character holds stays in their deck until
 * it is Scrapped or Exhausted; nothing returns it to a pool. */

import { beforeEach, describe, expect, it } from "vitest";
import {
  card,
  eventTypes,
  levelUpThrough,
  outcomesInOrder,
  must,
  pile,
  play,
  player,
  resetRig,
  rig,
  room,
  type Ran,
  standIn,
  standInPile,
  standInName,
  OOMPH_3,
  SCRAMBLE_3,
} from "./__fixtures__/rig";
import type { GameState, Room } from "./types";

beforeEach(resetRig);

/** What floor 2 is built from: tier 2's Stairwell and Rooms (tier 1's are already played). */
const SUPPLY: readonly Room[] = [
  room("Gears & Glitch"),
  room("Maintenance"),
  room("Dark Room"),
];

/** The Sentry Drone with its Oomph line printed as a plain "Ascend.", no reward. */
function bareStairwell(): Room {
  const printed = room("The Sentry Drone");
  return {
    ...printed,
    challenges: [
      {
        thresholds: [
          {
            requires: { oomph: 6, scramble: 0 },
            outcome: "Ascend.",
            clears: true,
            fleeFree: false,
            ascends: true,
            effects: [],
          },
        ],
      },
    ],
  };
}

/** A Play state facing `stairwell` with Oomph 6 in hand and the given piles. */
function atStairwell(stairwell: Room, over: Partial<GameState> = {}): GameState {
  return rig({
    phase: "Play",
    floor: 1,
    activeRoom: stairwell,
    roomSupply: SUPPLY,
    cleared: [room("The Sentry Drone")],
    Red: player({
      deck: pile("Shove", 4),
      hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3), standIn(OOMPH_3)],
      discard: pile("Charge", 3),
    }),
    Gray: player({ deck: pile("Duck Under", 4), discard: pile("Pick The Lock", 3) }),
    ...over,
  });
}

/** Play the Oomph 8 line and end Play. */
function clearIt(state: GameState): Ran {
  const [charge, payA, payB, pryA, pryB] = state.Red.hand;
  if (!charge || !payA || !payB || !pryA || !pryB) throw new Error("rig");
  return play(state, [
    { type: "PLAY_CARD", character: "Red", cardId: charge.id, payWith: [payA.id, payB.id] },
    { type: "PLAY_CARD", character: "Red", cardId: pryA.id, payWith: [] },
    { type: "PLAY_CARD", character: "Red", cardId: pryB.id, payWith: [] },
    { type: "END_PLAY" },
  ]);
}

const liveCount = (state: GameState, c: "Red" | "Gray"): number =>
  state[c].deck.length + state[c].hand.length + state[c].discard.length + state[c].exhaust.length;

describe("Ascending, the reward comes from the outcome", () => {
  it("a Stairwell outcome that prints Level Up reveals it, and the card taken joins the deck", () => {
    const state = atStairwell(room("The Sentry Drone"));
    const asked = clearIt(state);
    expect(asked.state.phase).toBe("Outcome");
    expect(asked.state.pending?.kind).toBe("TakeReward");

    const first = asked.state.pending;
    if (first?.kind !== "TakeReward") throw new Error("expected a reward");
    const taken = first.cards[0];
    if (!taken) throw new Error("no reward revealed");
    const { state: next, events } = levelUpThrough(asked, true);

    expect(next.floor).toBe(2);
    expect(next.phase).toBe("Turn Start");
    expect(eventTypes(events).filter((t) => t === "REWARD_REVEALED")).toHaveLength(2);
    expect(eventTypes(events)).toContain("REWARD_TAKEN");
    const owner = first.character;
    expect(next[owner].deck.some((c) => c.id === taken.id)).toBe(true);
    expect(next.pools[owner].some((c) => c.id === taken.id)).toBe(false);
  });

  it("meeting both Sentry Drone challenges has both Level Up, then offers both a Scrap, before Ascending", () => {
    const state = atStairwell(room("The Sentry Drone"), {
      Gray: player({
        deck: pile("Duck Under", 4),
        hand: standInPile(SCRAMBLE_3, 3),
        discard: pile("Pick The Lock", 3),
      }),
    });
    const [charge, payA, payB, pryA, pryB] = state.Red.hand;
    if (!charge || !payA || !payB || !pryA || !pryB) throw new Error("rig");
    const played = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: charge.id, payWith: [payA.id, payB.id] },
      { type: "PLAY_CARD", character: "Red", cardId: pryA.id, payWith: [] },
      { type: "PLAY_CARD", character: "Red", cardId: pryB.id, payWith: [] },
      ...state.Gray.hand.map((c) => ({ type: "PLAY_CARD" as const, character: "Gray" as const, cardId: c.id, payWith: [] })),
      { type: "END_PLAY" },
    ]);
    const rewarded = levelUpThrough(outcomesInOrder(played), false);
    expect(eventTypes(rewarded.events).filter((t) => t === "REWARD_REVEALED")).toHaveLength(2);

    const redOffer = rewarded.state.pending;
    if (redOffer?.kind !== "ChooseCards") throw new Error("expected Red's Scrap offer");
    expect(redOffer.character).toBe("Red");
    const scrapped = redOffer.options[0];
    if (!scrapped) throw new Error("rig");
    const { state: grayAsked } = must(rewarded.state, { type: "CHOOSE_CARDS", cardIds: [scrapped.id] });
    const grayOffer = grayAsked.pending;
    if (grayOffer?.kind !== "ChooseCards") throw new Error("expected Gray's Scrap offer");
    expect(grayOffer.character).toBe("Gray");

    const { state: next } = must(grayAsked, { type: "CHOOSE_CARDS", cardIds: [] });
    expect(next.floor).toBe(2);
    expect(next.scrapyard.map((c) => c.id)).toEqual([scrapped.id]);
    expect(next.Red.deck.some((c) => c.id === scrapped.id)).toBe(false);
  });

  it("the revealed reward names the Stairwell that printed it", () => {
    const { events } = clearIt(atStairwell(room("The Sentry Drone")));
    const revealed = events.filter((e) => e.type === "REWARD_REVEALED");
    expect(revealed.length).toBeGreaterThan(0);
    for (const e of revealed) expect(e.source).toBe("The Sentry Drone");
  });

  it("declining the printed Level Up leaves the revealed cards in the pool", () => {
    const asked = clearIt(atStairwell(room("The Sentry Drone")));
    const { state: next, events } = levelUpThrough(asked, false);
    expect(next.floor).toBe(2);
    expect(eventTypes(events)).toContain("REWARD_DECLINED");
    expect(eventTypes(events)).not.toContain("REWARD_TAKEN");
  });

  it("a Stairwell outcome that prints no reward gives none", () => {
    const state = atStairwell(bareStairwell());
    const before = { Red: state.pools.Red, Gray: state.pools.Gray };
    const { state: next, events } = clearIt(state);

    expect(next.floor).toBe(2);
    expect(next.phase).toBe("Turn Start");
    expect(next.pending).toBeNull();
    expect(eventTypes(events)).not.toContain("REWARD_REVEALED");
    expect(eventTypes(events)).not.toContain("REWARD_TAKEN");
    expect(next.pools.Red).toEqual(before.Red);
    expect(next.pools.Gray).toEqual(before.Gray);
  });
});

describe("Ascending past The Iron Sentinel", () => {
  /** Facing The Iron Sentinel with `red` Oomph 3 cards and `gray` Scramble 3 cards to
   * play, and only three cards in Red's discard pile behind them. */
  const atSentinel = (red: number, gray: number): GameState =>
    atStairwell(room("The Iron Sentinel"), {
      Red: player({ hand: standInPile(OOMPH_3, red), discard: pile("Charge", 3) }),
      Gray: player({ hand: standInPile(SCRAMBLE_3, gray), discard: pile("Pick The Lock", 3) }),
    });

  const playAll = (state: GameState): Ran =>
    play(state, [
      ...(["Red", "Gray"] as const).flatMap((character) =>
        state[character].hand.map((c) => ({ type: "PLAY_CARD" as const, character, cardId: c.id, payWith: [] })),
      ),
      { type: "END_PLAY" },
    ]);

  const badStuffIn = (cards: readonly { readonly kind: string }[]): number =>
    cards.filter((c) => c.kind === "bad_stuff").length;

  it("Oomph 18 alone gives each player one Bad Stuff, which the Heal shuffles into their deck", () => {
    const state = atSentinel(6, 0);
    const { state: next, events } = levelUpThrough(playAll(state), true);

    expect(next.floor).toBe(2);
    expect(next.phase).toBe("Turn Start");
    expect(eventTypes(events)).not.toContain("CARD_EXHAUSTED");
    expect(eventTypes(events)).not.toContain("GAME_OVER");
    for (const c of ["Red", "Gray"] as const) {
      expect(next[c].hand).toEqual([]);
      expect(badStuffIn(next[c].deck)).toBe(1);
    }
    expect(next.pools.badStuff).toHaveLength(state.pools.badStuff.length - 2);
  });
});

describe("Ascending, Heal and Reset", () => {
  it("hand, discard pile and Exhaust pile all go into the deck", () => {
    const inExhaust = [card("Duck Under")];
    const state = atStairwell(bareStairwell(), {
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3), standIn(OOMPH_3)],
        discard: pile("Charge", 3),
        exhaust: inExhaust,
      }),
    });
    const total = liveCount(state, "Red");
    const { state: next, events } = clearIt(state);
    expect(next.Red.hand).toEqual([]);
    expect(next.Red.discard).toEqual([]);
    expect(next.Red.exhaust).toEqual([]);
    expect(next.Red.deck).toHaveLength(total);
    expect(next.Red.deck.some((c) => c.id === inExhaust[0]?.id)).toBe(true);
    expect(eventTypes(events)).toContain("CARDS_SHUFFLED_IN");
  });

  it("Cleanup runs first: the play zone is discarded, then shuffled in with the rest", () => {
    const { state: next, events } = clearIt(atStairwell(bareStairwell()));
    const types = eventTypes(events);
    expect(types.indexOf("CLEANUP_BEGAN")).toBeLessThan(types.indexOf("FLOOR_CLEARED"));
    expect(next.playZone).toEqual([]);
  });
});

describe("Ascending, Stuff stays until Scrapped or Exhausted", () => {
  it("a Good Stuff card in hand and Bad Stuff in the deck both stay with their character", () => {
    const good = standIn(SCRAMBLE_3);
    const bad = card("Sluggish");
    const state = atStairwell(bareStairwell(), {
      Red: player({
        deck: [bad, ...pile("Shove", 3)],
        hand: [
          card("Charge"),
          card("Shove"),
          card("Shove"),
          standIn(OOMPH_3),
          standIn(OOMPH_3),
          good,
        ],
        discard: pile("Charge", 2),
      }),
    });
    const goodBefore = state.pools.goodStuff.length;
    const badBefore = state.pools.badStuff.length;
    const { state: next, events } = clearIt(state);
    expect(next.Red.deck.some((c) => c.id === good.id)).toBe(true);
    expect(next.Red.deck.some((c) => c.id === bad.id)).toBe(true);
    expect(next.pools.goodStuff).toHaveLength(goodBefore);
    expect(next.pools.badStuff).toHaveLength(badBefore);
    expect(eventTypes(events)).not.toContain("CARD_SCRAPPED");
  });

  it("'nothing ever leaves the Scrapyard'", () => {
    const state = atStairwell(bareStairwell(), { scrapyard: [standIn(SCRAMBLE_3)] });
    const { state: next } = clearIt(state);
    expect(next.scrapyard.map((c) => c.name)).toContain(standInName(SCRAMBLE_3));
  });
});

describe("Ascending, build the next floor", () => {
  it("'Setup, Floor deck' — the next floor's deck is every card printed for its tier", () => {
    const { state: next, events } = clearIt(atStairwell(bareStairwell()));
    expect(next.floor).toBe(2);
    expect(next.phase).toBe("Turn Start");
    expect(next.floorDeck).toHaveLength(SUPPLY.length);
    expect(next.floorDeck.every((r) => r.tier === 2)).toBe(true);
    expect(next.floorDeck.filter((r) => r.kind === "stairwell")).toHaveLength(1);
    expect(eventTypes(events)).toContain("FLOOR_BUILT");
  });

  it("ascending from floor 5 builds the Roof: The Supreme Commander alone", () => {
    const state = atStairwell(bareStairwell(), {
      floor: 5,
      roomSupply: [room("The Supreme Commander"), room("Gears & Glitch")],
    });
    const { state: next } = clearIt(state);
    expect(next.floor).toBe(6);
    expect(next.phase).toBe("Turn Start");
    expect(next.floorDeck.map((r) => r.name)).toEqual(["The Supreme Commander"]);
  });

  // Rulebook Setup, "Floor deck": the floor deck is "the cards for that floor";
  // a tier that prints no Stairwell leaves the players no way up.
  it("a floor whose tier prints no Stairwell ends Aborted, naming the floor", () => {
    const state = atStairwell(bareStairwell(), { roomSupply: [room("Maintenance")] });
    const { state: next, events } = clearIt(state);
    expect(next.phase).toBe("GameOver");
    expect(next.outcome).toBe("Aborted");
    const aborted = events.find((e) => e.type === "RUN_ABORTED");
    expect(aborted && "reason" in aborted ? aborted.reason : "").toContain("Floor 2");
  });
});

describe("Winning and losing", () => {
  // Rulebook, Winning and losing: "You win by clearing the final room on the Roof."
  it("'you win by clearing the final room on the Roof'", () => {
    const state = rig({
      phase: "Play",
      floor: 6,
      activeRoom: bareStairwell(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3), standIn(OOMPH_3)],
      }),
      Gray: player({ deck: pile("Duck Under", 4) }),
    });
    const hand = state.Red.hand.map((c) => c.id);
    const [chargeIn, payA, payB, oomphCard, oomphCard2] = hand;
    if (!chargeIn || !payA || !payB || !oomphCard || !oomphCard2) throw new Error("rig");
    const { state: next, events } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: chargeIn, payWith: [payA, payB] },
      { type: "PLAY_CARD", character: "Red", cardId: oomphCard, payWith: [] },
      { type: "PLAY_CARD", character: "Red", cardId: oomphCard2, payWith: [] },
      { type: "END_PLAY" },
    ]);
    expect(next.phase).toBe("GameOver");
    expect(next.outcome).toBe("Victory");
    expect(eventTypes(events)).toContain("GAME_OVER");
  });
});
