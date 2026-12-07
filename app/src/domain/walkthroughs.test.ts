/* The eight walkthroughs of the hardest rules, as fixtures.
 *
 * Each one is a rigged state and the events it must produce. These are the
 * regression suite for the rules that are hard to reason about on paper —
 * the ones a change is most likely to break quietly.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { statPool } from "./queries";
import {
  card,
  eventTypes,
  free,
  goingDown,
  levelUpThrough,
  outcomesInOrder,
  must,
  pile,
  play,
  player,
  resetRig,
  plainRoom,
  rig,
  room,
  standIn,
  standInPile,
  OOMPH_3,
  SCRAMBLE_3,
} from "./__fixtures__/rig";
import type { CardId, GameState } from "./types";

beforeEach(resetRig);

const hand = (state: GameState, c: "Red" | "Gray"): readonly CardId[] =>
  state[c].hand.map((x) => x.id);

describe("walkthrough 1 — the deck runs dry mid-draw and the discard pile becomes the new deck", () => {
  it("reshuffles once, then keeps drawing to 5", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 2), discard: pile("Charge", 3) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Red.deck).toEqual([]);
    expect(next.Red.discard).toEqual([]);
    // Red: 2 off the original deck, the reshuffle, then 3 more. Gray: a plain 5.
    expect(eventTypes(events)).toEqual([
      "PHASE_STARTED",
      "ROOM_FLIPPED",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "DISCARD_RESHUFFLED",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "CARD_DRAWN",
      "PHASE_ENDED",
      "PHASE_STARTED",
    ]);
  });
});

describe("walkthrough 2 — Down when out of cards ends the run on the spot", () => {
  it("stops a room's own punishment from finishing, and everything after it", () => {
    const state = goingDown([card("Shove")]);
    // Ticking Time Bomb's Flee line: "Both players Exhaust 3." Nobody played
    // anything, so no threshold is met and the room Flees.
    const { state: next, events } = play(state, [{ type: "END_PLAY" }]);
    expect(next.phase).toBe("GameOver");
    expect(next.outcome).toBe("Defeat");
    // The Exhaust takes the Shove in hand first; then Red has no cards left.
    expect(next.Red.hand).toEqual([]);
    expect(next.Red.exhaust.map((c) => c.name)).toEqual(["Shove"]);
    const types = eventTypes(events);
    expect(types).toContain("WENT_DOWN");
    expect(types).toContain("GAME_OVER");
    expect(types.indexOf("WENT_DOWN")).toBeLessThan(types.indexOf("GAME_OVER"));
    const ended = events.findIndex((e) => e.type === "PHASE_ENDED" && e.phase === "Outcome");
    expect(ended).toBeGreaterThan(types.indexOf("WENT_DOWN"));
    expect(ended).toBeLessThan(types.indexOf("GAME_OVER"));
    // Cleanup, the turn ending, and everything after never ran.
    expect(types).not.toContain("CLEANUP_BEGAN");
    expect(types).not.toContain("TURN_ENDED");
  });
});

describe("walkthrough 3 — Exhaust is permanent; only the discard pile recycles", () => {
  it("a reshuffle draws from the discard pile, and never from the Exhaust pile", () => {
    const exhausted = pile("Charge", 2);
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: [], discard: pile("Shove", 5), exhaust: exhausted }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(5);
    // The Exhaust pile is untouched, and none of it ever reached the hand.
    expect(next.Red.exhaust.map((c) => c.id)).toEqual(exhausted.map((c) => c.id));
    expect(next.Red.hand.every((c) => exhausted.every((e) => e.id !== c.id))).toBe(true);
    expect(eventTypes(events)).toContain("DISCARD_RESHUFFLED");
  });
});

describe("walkthrough 5 — Cleanup runs before Ascending", () => {
  it("discards the play zone, then clears the floor and starts the next one", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("The Sentry Drone"),
      roomSupply: [room("Gears & Glitch")],
      Red: player({
        deck: pile("Shove", 5),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3), standIn(OOMPH_3)],
      }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const h = hand(state, "Red");
    const [chargeIn, payA, payB, oomphCard, oomphCard2] = h;
    if (!chargeIn || !payA || !payB || !oomphCard || !oomphCard2) throw new Error("rig");
    const { state: next, events } = levelUpThrough(
      play(state, [
        { type: "PLAY_CARD", character: "Red", cardId: chargeIn, payWith: [payA, payB] },
        { type: "PLAY_CARD", character: "Red", cardId: oomphCard, payWith: [] },
        { type: "PLAY_CARD", character: "Red", cardId: oomphCard2, payWith: [] },
        { type: "END_PLAY" },
      ]),
      false,
    );
    const types = eventTypes(events);
    expect(types.indexOf("CLEANUP_BEGAN")).toBeLessThan(types.indexOf("FLOOR_CLEARED"));
    // The play zone's three cards were discarded during that cleanup.
    const playZoneDiscards = events.filter(
      (e) => e.type === "CARD_DISCARDED" && e.from === "playZone",
    );
    expect(playZoneDiscards).toHaveLength(3);
    expect(next.playZone).toEqual([]);
    expect(next.phase).toBe("Turn Start");
    expect(next.floor).toBe(2);
  });
});

describe("walkthrough 6 — a Room's Challenge reads the shared pool, not either character's side", () => {
  it("pays both lines even with the stats swapped between characters", () => {
    // Maintenance asks for Oomph (Red Levels Up twice) and Scramble
    // (pays Gray) in two independent challenges. Red brings Scramble and
    // Gray brings Oomph — the shared pool has both, so both lines are met
    // and both characters are paid, regardless of whose cards supplied it.
    // Six plays, so Maintenance's Cap is left off.
    const state = rig({
      phase: "Play",
      activeRoom: plainRoom("Maintenance"),
      Red: player({ deck: pile("Shove", 5), hand: standInPile(SCRAMBLE_3, 3) }),
      Gray: player({ deck: pile("Duck Under", 5), hand: standInPile(OOMPH_3, 3) }),
    });
    const r = hand(state, "Red");
    const g = hand(state, "Gray");
    const played = play(state, [
      ...r.map((id): ReturnType<typeof free> => free("Red", id as CardId)),
      ...g.map((id): ReturnType<typeof free> => free("Gray", id as CardId)),
    ]);
    expect(statPool(played.state)).toEqual({ oomph: 9, scramble: 9 });

    const { state: cleared, events } = outcomesInOrder(play(played.state, [{ type: "END_PLAY" }]));
    expect(eventTypes(events).filter((t) => t === "THRESHOLD_MET")).toHaveLength(2);
    expect(eventTypes(events)).toContain("ROOM_CLEARED");
    expect(eventTypes(events)).not.toContain("ROOM_FLED");
    expect(cleared.cleared).toHaveLength(1);
    // Oomph pays Red even though Gray's cards supplied it; Scramble pays Gray
    // even though Red's cards supplied it.
    expect(cleared.pending?.kind).toBe("TakeReward");
    expect(
      cleared.pending && "character" in cleared.pending ? cleared.pending.character : null,
    ).toBe("Red");
    const firstRevealed = (s: typeof cleared) =>
      s.pending?.kind === "TakeReward" ? (s.pending.cards[0]?.id ?? null) : null;
    const { state: redAgain } = levelUpThrough(
      must(cleared, { type: "TAKE_REWARD", cardId: firstRevealed(cleared) }),
      null,
    );
    expect(
      redAgain.pending && "character" in redAgain.pending ? redAgain.pending.character : null,
    ).toBe("Red");
    const afterRed = levelUpThrough(must(redAgain, { type: "TAKE_REWARD", cardId: null }), null).state;
    expect(afterRed.pending?.kind).toBe("TakeReward");
    expect(
      afterRed.pending && "character" in afterRed.pending ? afterRed.pending.character : null,
    ).toBe("Gray");
    const { state: next } = levelUpThrough(
      must(afterRed, { type: "TAKE_REWARD", cardId: firstRevealed(afterRed) }),
      false,
    );
    expect(next.Red.discard.some((c) => c.owner === "Red" && !c.starter)).toBe(true);
    expect(next.Gray.discard.some((c) => c.owner === "Gray" && !c.starter)).toBe(true);
  });
});

describe("walkthrough 7 — one Down ends the run immediately, mid multi-effect resolution", () => {
  it("stops a Flee line's own later effect from ever running", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Automated Defense Turret"),
      Red: player({ deck: [], discard: [], hand: [] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [] }),
    });
    // "Both players Exhaust 2, and both players get Bad Stuff." Nobody played
    // anything, so the room Flees; Red's own Exhaust is first in the queue,
    // and Red has nothing left to lose it from.
    const { state: next, events } = must(state, { type: "END_PLAY" });
    expect(next.phase).toBe("GameOver");
    expect(next.Red.down).toBe(true);
    // Gray's own Exhaust 1, and the Bad Stuff besides, never ran.
    expect(next.Gray.deck).toHaveLength(4);
    expect(next.Gray.hand).toEqual([]);
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    expect(eventTypes(events)).toContain("WENT_DOWN");
  });
});

describe("walkthrough 8 — ascending end to end: the printed reward, then shuffle everything in", () => {
  it("clears the floor, takes a reward, and starts the next floor with a rebuilt deck", () => {
    const state = rig({
      phase: "Play",
      floor: 1,
      activeRoom: room("The Sentry Drone"),
      roomSupply: [
        room("Gears & Glitch"),
        room("Gears & Glitch"),
        room("Gears & Glitch"),
        room("Overgrown Hydroponics Bay"),
        room("Maintenance"),
        room("Security Turnstile"),
      ],
      Red: player({
        deck: pile("Shove", 5),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3), standIn(OOMPH_3)],
        discard: pile("Charge", 3),
      }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const h = hand(state, "Red");
    const [chargeIn, payA, payB, oomphCard, oomphCard2] = h;
    if (!chargeIn || !payA || !payB || !oomphCard || !oomphCard2) throw new Error("rig");
    const asked = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: chargeIn, payWith: [payA, payB] },
      { type: "PLAY_CARD", character: "Red", cardId: oomphCard, payWith: [] },
      { type: "PLAY_CARD", character: "Red", cardId: oomphCard2, payWith: [] },
      { type: "END_PLAY" },
    ]);
    const pending = asked.state.pending;
    if (pending?.kind !== "TakeReward" || pending.character !== "Red") {
      throw new Error("Red should be asked for the printed reward first");
    }
    const offer = pending.cards[0];
    if (!offer) throw new Error("Red has no reward offered");
    const takenRed = must(asked.state, { type: "TAKE_REWARD", cardId: offer.id });
    const scrapOffer = takenRed.state.pending;
    if (scrapOffer?.kind !== "ChooseCards") throw new Error("Red should be asked to Scrap a card");
    const scrapped = scrapOffer.options.find((c) => c.name === "Charge");
    if (!scrapped) throw new Error("Red has no Charge to Scrap");
    const { state: next } = levelUpThrough(
      must(takenRed.state, { type: "CHOOSE_CARDS", cardIds: [scrapped.id] }),
      false,
    );

    expect(next.floor).toBe(2);
    expect(next.phase).toBe("Turn Start");
    expect(next.Red.deck).toHaveLength(13);
    expect(next.Red.deck.filter((c) => c.name === "Shove")).toHaveLength(7);
    expect(next.Red.deck.filter((c) => c.name === "Charge")).toHaveLength(3);
    expect(next.Red.exhaust).toEqual([]);
    expect(next.Red.discard).toEqual([]);
    expect(next.Red.deck.some((c) => c.id === offer.id)).toBe(true);
  });
});
