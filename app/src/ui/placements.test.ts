import { describe, expect, it } from "vitest";

import { createSession } from "@application/session";
import { CARD_CONTENT } from "@content/index";
import type { DomainEvent } from "@domain/types";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { FULL, FLOAT_SCALE } from "./metrics";
import { floatPlace, moveDelays, pileOf, placements } from "./placements";

/* The card layer draws one sprite per placement, so the placements have to
 * account for every physical card exactly once, and put the top of each pile on
 * top. */

describe("placements", () => {
  it("place every card and room in the state exactly once", () => {
    const session = createSession(7, CARD_CONTENT);
    session.getState().dispatch({ type: "FLIP_ROOM" });
    const { state } = session.getState();

    const placed = placements(state);
    const ids = placed.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);

    const expected =
      state.floorDeck.length +
      (state.activeRoom ? 1 : 0) +
      state.cleared.length +
      state.Red.deck.length +
      state.Red.hand.length +
      state.Red.discard.length +
      state.Red.exhaust.length +
      state.Gray.deck.length +
      state.Gray.hand.length +
      state.Gray.discard.length +
      state.Gray.exhaust.length +
      state.playZone.length +
      state.pools.Red.length +
      state.pools.Gray.length +
      state.pools.goodStuff.length +
      state.pools.badStuff.length +
      state.scrapyard.length;
    expect(placed).toHaveLength(expected);
  });

  it("puts the top of a deck on top of the stack, face down", () => {
    const session = createSession(7, CARD_CONTENT);
    const { state } = session.getState();
    const top = state.Red.deck[0];
    const placed = placements(state).find((p) => p.id === top?.id);
    expect(placed?.zone).toBe("red-deck");
    expect(placed?.index).toBe(state.Red.deck.length - 1);
    expect(placed?.faceUp).toBe(false);
  });

  it("lays a hand out left to right in hand order, face up", () => {
    const session = createSession(7, CARD_CONTENT);
    // The flip draws both hands to 5, all at once.
    session.getState().dispatch({ type: "FLIP_ROOM" });
    const { state } = session.getState();
    const hand = placements(state).filter((p) => p.zone === "red-hand");
    expect(hand.map((p) => p.index)).toEqual(state.Red.hand.map((_, i) => i));
    expect(hand.map((p) => p.id)).toEqual(state.Red.hand.map((c) => c.id));
    expect(hand.every((p) => p.faceUp)).toBe(true);
  });
});

describe("debug mode", () => {
  it("turns every card and room face up, on top of whatever the rules would show", () => {
    const session = createSession(7, CARD_CONTENT);
    const { state } = session.getState();

    // Off: the usual mix of face-up and face-down.
    const ordinary = placements(state);
    expect(ordinary.some((p) => !p.faceUp)).toBe(true);

    // On: nothing is face down, and no card or room is dropped or duplicated.
    const debugged = placements(state, true);
    expect(debugged.every((p) => p.faceUp)).toBe(true);
    expect(debugged.map((p) => p.id).sort()).toEqual(ordinary.map((p) => p.id).sort());
  });
});

describe("pileOf", () => {
  it("lists a pile top of stack first, face up, regardless of the ordinary faceUp rule", () => {
    const session = createSession(7, CARD_CONTENT);
    const { state } = session.getState();

    const pile = pileOf(state, "red-deck");
    expect(pile).toHaveLength(state.Red.deck.length);
    expect(pile.every((p) => p.faceUp)).toBe(true);
    // Top of stack (highest index) first.
    expect(pile[0]?.index).toBe(state.Red.deck.length - 1);
    expect(pile.at(-1)?.index).toBe(0);
  });
});

describe("moveDelays", () => {
  it("staggers cards in the order the events name them", () => {
    const session = createSession(7, CARD_CONTENT);
    const { state } = session.getState();
    const [a, b] = state.Red.deck;
    if (!a || !b) throw new Error("rig");
    const events: DomainEvent[] = [
      { type: "CARD_DISCARDED", character: "Red", card: a, from: "hand" },
      { type: "CARD_DISCARDED", character: "Red", card: b, from: "hand" },
      { type: "CARD_DISCARDED", character: "Red", card: a, from: "hand" },
    ];
    const delays = moveDelays(events, 100);
    expect(delays.get(a.id)).toBe(0);
    expect(delays.get(b.id)).toBe(100);
  });
});

describe("card reward choices", () => {
  it("float a revealed card reward in front of the character taking it", () => {
    const state = buildFixture("card-reward");
    if (state?.pending?.kind !== "TakeReward") throw new Error("fixture lost its reward");
    const zone = `${state.pending.character.toLowerCase()}-offer`;
    const floating = placements(state).filter((p) => p.zone === zone);
    expect(floating.map((p) => p.id)).toEqual(state.pending.cards.map((c) => c.id));
    expect(floating.every((p) => p.faceUp)).toBe(true);
  });

  it("float each character's Good Stuff spread", () => {
    const state = buildFixture("good-stuff-spread");
    if (state?.pending?.kind !== "ChooseGoodStuff") throw new Error("fixture lost its spread");
    const placed = placements(state);
    for (const spread of state.pending.spreads) {
      const zone = `${spread.character.toLowerCase()}-offer`;
      expect(placed.filter((p) => p.zone === zone).map((p) => p.id)).toEqual(
        spread.cards.map((c) => c.id),
      );
    }
  });
});

describe("floating card pickers", () => {
  const slot = { x: 100, y: 200, w: 1000, h: 300 };
  const centreOf = (pos: { x: number; y: number }) => ({
    x: pos.x + FULL.cardW / 2,
    y: pos.y + FULL.cardH / 2,
  });

  it("draw the cards larger than the table's cards", () => {
    expect(FLOAT_SCALE).toBeGreaterThan(1);
  });

  it("centre one row of cards on the slot, however many there are", () => {
    for (const count of [1, 3, 4]) {
      const cs = Array.from({ length: count }, (_, i) =>
        centreOf(floatPlace(i, count, 0, 1, slot, FULL)),
      );
      const first = cs[0];
      const last = cs[count - 1];
      if (!first || !last) throw new Error("no cards");
      expect((first.x + last.x) / 2).toBeCloseTo(slot.x + slot.w / 2);
      expect(first.y).toBeCloseTo(slot.y + slot.h / 2);
    }
  });

  it("centre two rows on the slot together, one above the other", () => {
    const above = centreOf(floatPlace(0, 1, 0, 2, slot, FULL));
    const below = centreOf(floatPlace(0, 1, 1, 2, slot, FULL));
    expect((above.y + below.y) / 2).toBeCloseTo(slot.y + slot.h / 2);
    expect(below.y - above.y).toBeGreaterThan(FULL.cardH * FLOAT_SCALE);
  });

  it("hold every pending reward and spread in the floating zones", () => {
    for (const name of ["card-reward", "good-stuff-spread"]) {
      const state = buildFixture(name);
      if (!state) throw new Error(`no fixture ${name}`);
      const zones = new Set(
        placements(state)
          .filter((p) => p.faceUp && p.zone.endsWith("-offer"))
          .map((p) => p.zone),
      );
      expect(zones.size).toBeGreaterThan(0);
    }
  });
});
