import { describe, expect, it } from "vitest";

import { createSession, createSessionFrom } from "@application/session";
import { CARD_CONTENT } from "@content/index";
import type { DomainEvent } from "@domain/types";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { cards, hands, lab, labRoom, labStairwell } from "@domain/__fixtures__/switches";
import { COMPACT, FULL } from "./metrics";
import { floatLayout, floatPlace, moveDelays, pileOf, placements } from "./placements";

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

  it("show both Good Stuff spreads face up, each in front of its character", () => {
    const state = buildFixture("good-stuff-spread");
    if (state?.pending?.kind !== "ChooseGoodStuff") throw new Error("fixture lost its spread");
    const placed = placements(state);
    for (const spread of state.pending.spreads) {
      const ours = placed.filter((p) => p.kind === "card" && p.owner === spread.character);
      for (const card of spread.cards) {
        expect(ours.find((p) => p.id === card.id)?.faceUp).toBe(true);
      }
    }
  });
});

describe("floating card pickers", () => {
  const slot = { x: 100, y: 200, w: 1000, h: 300 };
  const centreOf = (pos: { x: number; y: number }) => ({
    x: pos.x + FULL.cardW / 2,
    y: pos.y + FULL.cardH / 2,
  });

  it("draw the cards at the size the inspector zooms to", () => {
    expect(FULL.floatW).toBeGreaterThan(FULL.cardW);
  });

  it("centre one row of cards on the slot, however many there are", () => {
    for (const count of [1, 3, 4]) {
      const cs = Array.from({ length: count }, (_, i) =>
        centreOf(floatPlace(i, count, slot, FULL)),
      );
      const first = cs[0];
      const last = cs[count - 1];
      if (!first || !last) throw new Error("no cards");
      expect((first.x + last.x) / 2).toBeCloseTo(slot.x + slot.w / 2);
      expect(first.y).toBeCloseTo(slot.y + slot.h / 2);
    }
  });

  it("keep one row at full size wherever that fits", () => {
    expect(floatLayout(3, slot, FULL)).toEqual({ w: FULL.floatW, h: FULL.floatH, cols: 3 });
  });

  it.each([
    ["an upright iPhone", 366, 506],
    ["a small upright phone", 339, 378],
    ["a phone held sideways", 710, 212],
  ])("fit three cards inside the band on %s", (_name, w, h) => {
    const band = { x: 10, y: 40, w, h };
    const size = floatLayout(3, band, COMPACT);
    const boxes = [0, 1, 2].map((i) => {
      const at = floatPlace(i, 3, band, COMPACT);
      const x = at.x + COMPACT.cardW / 2;
      const y = at.y + COMPACT.cardH / 2;
      return { l: x - size.w / 2, r: x + size.w / 2, t: y - size.h / 2, b: y + size.h / 2 };
    });
    for (const box of boxes) {
      expect(box.l).toBeGreaterThanOrEqual(band.x);
      expect(box.r).toBeLessThanOrEqual(band.x + band.w);
      expect(box.t).toBeGreaterThanOrEqual(band.y);
      expect(box.b).toBeLessThanOrEqual(band.y + band.h);
    }
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) {
        expect(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t).toBe(true);
      }
    });
  });

  it("hold a pending card reward in the floating zone", () => {
    const state = buildFixture("card-reward");
    if (!state) throw new Error("no fixture card-reward");
    const zones = new Set(
      placements(state)
        .filter((p) => p.faceUp && p.zone.endsWith("-offer"))
        .map((p) => p.zone),
    );
    expect(zones.size).toBe(1);
  });

  it("float only the spread of the character choosing, and hold the other's by their hand", () => {
    const zonesOf = (name: string) => {
      const state = buildFixture(name);
      if (!state) throw new Error(`no fixture ${name}`);
      return new Set(
        placements(state)
          .filter((p) => p.zone.endsWith("-offer") || p.zone.endsWith("-waiting"))
          .map((p) => p.zone),
      );
    };
    expect(zonesOf("good-stuff-spread")).toEqual(new Set(["red-offer", "gray-waiting"]));
    expect(zonesOf("good-stuff-second")).toEqual(new Set(["gray-offer"]));
  });
});

describe("a rule set's Stairwell slot", () => {
  it("is empty under the rulebook's rules", () => {
    const { state } = createSession(7, CARD_CONTENT).getState();
    expect(placements(state).filter((p) => p.zone === "stairwell")).toEqual([]);
  });

  it("holds the set-aside Stairwell face up, and not in the Floor deck", () => {
    const { state } = createSession(7, CARD_CONTENT, { rules: { stairwell: "chosen" } }).getState();
    const [aside] = state.stairwells;
    if (!aside) throw new Error("no Stairwell was set aside");
    const placed = placements(state);
    expect(placed.filter((p) => p.zone === "stairwell")).toMatchObject([{ kind: "room", id: aside.id, faceUp: true }]);
    expect(placed.filter((p) => p.zone === "floor").some((p) => p.id === aside.id)).toBe(false);
    expect(new Set(placed.map((p) => p.id)).size).toBe(placed.length);
  });

  it("moves it to the Active Room when the team goes to it, and back when it is Fled", () => {
    const aside = labStairwell();
    const session = createSessionFrom(
      lab({ stairwell: "chosen" }, { phase: "Turn Start", floorDeck: [labRoom()], stairwells: [aside], ...hands({ deck: cards(10) }) }),
    );
    session.getState().dispatch({ type: "GO_TO_STAIRWELL", roomId: aside.id, bottom: [] });
    const zoneOf = () => placements(session.getState().state).find((p) => p.id === aside.id)?.zone;
    expect(zoneOf()).toBe("room");
    session.getState().dispatch({ type: "END_PLAY" });
    expect(session.getState().state.phase).toBe("Turn Start");
    expect(zoneOf()).toBe("stairwell");
  });

  it("holds a Stairwell that could not be Fled, face up, until it is faced again", () => {
    const session = createSession(7, CARD_CONTENT, {
      rules: { stairwell: "chosen", stairwellFlee: "forbidden", stairwellStand: "stay" },
    });
    const [aside] = session.getState().state.stairwells;
    if (!aside) throw new Error("no Stairwell was set aside");
    session.getState().dispatch({ type: "GO_TO_STAIRWELL", roomId: aside.id, bottom: [] });
    session.getState().dispatch({ type: "END_PLAY" });
    const { state } = session.getState();
    expect(state.heldRoom?.id).toBe(aside.id);
    const held = placements(state).filter((p) => p.id === aside.id);
    expect(held).toMatchObject([{ zone: "stairwell", faceUp: true }]);
    session.getState().dispatch({ type: "FLIP_ROOM" });
    expect(placements(session.getState().state).find((p) => p.id === aside.id)?.zone).toBe("room");
  });
});
