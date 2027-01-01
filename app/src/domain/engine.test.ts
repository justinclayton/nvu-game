/* The rules, one rulebook section at a time. Every test name quotes the rule it
 * is holding the engine to, so a failure says which section moved. */

import { beforeEach, describe, expect, it } from "vitest";
import { execute } from "./engine";
import { roomId } from "./ids";
import { playableCards, statPool, thresholdIsMet } from "./queries";
import {
  card,
  CONTENT,
  eventTypes,
  free,
  handCard,
  ids,
  keepFirstGoodStuff,
  exhaustFromDeck,
  levelUpThrough,
  outcomesInOrder,
  must,
  pile,
  play,
  player,
  resetRig,
  rig,
  room,
  plainRoom,
  goodStuffShaft,
  goodStuffTurnstile,
  standIn,
  standInPile,
  standInName,
  OOMPH_3,
  SCRAMBLE_3,
  type Ran,
  type StandInSpec,
} from "./__fixtures__/rig";
import type { Card, CardId, Challenge, Command, GameState, PlayerState, Room, Threshold } from "./types";

beforeEach(resetRig);

const playFree = free;

const roomIds = (rooms: readonly Room[]): readonly string[] => rooms.map((r) => r.id);

/**
 * A room built by hand rather than looked up from cards.yaml, for a
 * rule that must hold regardless of which rooms the printed list carries.
 */
let fixtureRoomCount = 0;
function fixtureRoom(challenges: readonly Challenge[]): Room {
  fixtureRoomCount += 1;
  return {
    id: roomId(`fixture-room#${String(fixtureRoomCount)}`),
    name: "Fixture Room",
    kind: "room",
    tier: 1,
    flavor: "",
    text: "",
    keywords: [],
    challenges,
    flee: { text: "Leave empty-handed.", clears: false, effects: [] },
  };
}

describe("Turn Start", () => {
  it("step 1, Reveal: shows the top 3 rooms of the floor deck before anything is drawn", () => {
    const top = [
      room("Security Turnstile"),
      room("Ventilation Shaft"),
      room("The Sentry Drone"),
    ];
    const state = rig({
      phase: "Turn Start",
      floorDeck: [...top, room("Puzzle Room")],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    expect(next.phase).toBe("Turn Start");
    const pending = next.pending;
    expect(pending?.kind === "ChooseRoom" ? roomIds(pending.options) : null).toEqual(roomIds(top));
    expect(next.floorDeck).toHaveLength(4);
    expect(next.Red.hand).toEqual([]);
    expect(eventTypes(events)).toEqual(["PHASE_STARTED", "ROOMS_REVEALED"]);
  });

  it("step 2, Enter a room: the rest go to the bottom of the floor deck in the order chosen, then both draw", () => {
    const a = room("Security Turnstile");
    const b = room("Ventilation Shaft");
    const c = room("The Sentry Drone");
    const under = room("Security Turnstile");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [a, b, c, under],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = play(state, [
      { type: "FLIP_ROOM" },
      { type: "CHOOSE_ROOM", roomId: b.id, bottom: [c.id, a.id] },
    ]);
    expect(next.activeRoom?.id).toBe(b.id);
    expect(roomIds(next.floorDeck)).toEqual(roomIds([under, c, a]));
    expect(next.phase).toBe("Play");
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Gray.hand).toHaveLength(5);
    expect(eventTypes(events)).toEqual([
      "PHASE_STARTED",
      "ROOMS_REVEALED",
      "ROOM_FLIPPED",
      "ROOMS_TO_BOTTOM",
      ...Array<string>(10).fill("CARD_DRAWN"),
      "PHASE_ENDED",
      "PHASE_STARTED",
    ]);
  });

  it("step 1, Reveal: 'or all that remain' — with two rooms left, both are revealed", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile"), room("The Sentry Drone")],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next } = must(state, { type: "FLIP_ROOM" });
    const pending = next.pending;
    expect(pending?.kind === "ChooseRoom" ? pending.options : []).toHaveLength(2);
  });

  it("the Stairwell may be deferred: enter another room and the Stairwell goes to the bottom", () => {
    const stairwell = room("The Sentry Drone");
    const other = room("Security Turnstile");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [stairwell, other],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next } = play(state, [
      { type: "FLIP_ROOM" },
      { type: "CHOOSE_ROOM", roomId: other.id, bottom: [stairwell.id] },
    ]);
    expect(next.activeRoom?.id).toBe(other.id);
    expect(roomIds(next.floorDeck)).toEqual([stairwell.id]);
  });

  it("the Stairwell alone in the floor deck must be fought: it is entered with no choice", () => {
    const stairwell = room("The Sentry Drone");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [stairwell],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    expect(next.pending).toBeNull();
    expect(next.activeRoom?.id).toBe(stairwell.id);
    expect(next.phase).toBe("Play");
    expect(eventTypes(events)).not.toContain("ROOMS_REVEALED");
  });

  it("refuses an entry that does not put every other revealed room on the bottom, once each", () => {
    const a = room("Security Turnstile");
    const b = room("Ventilation Shaft");
    const c = room("The Sentry Drone");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [a, b, c],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: revealed } = must(state, { type: "FLIP_ROOM" });
    expect(execute(revealed, { type: "CHOOSE_ROOM", roomId: a.id, bottom: [b.id] }).ok).toBe(false);
    expect(execute(revealed, { type: "CHOOSE_ROOM", roomId: a.id, bottom: [b.id, b.id] }).ok).toBe(
      false,
    );
    expect(
      execute(revealed, { type: "CHOOSE_ROOM", roomId: roomId("nowhere#1"), bottom: [b.id, c.id] })
        .ok,
    ).toBe(false);
  });

  it("Ambush: 'When revealed, you must enter this room' — no other revealed room may be entered", () => {
    const a = room("Security Turnstile");
    const ambush = room("Regular Monster 2");
    const c = room("Puzzle Room");
    expect(ambush.keywords).toContain("Ambush");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [a, ambush, c],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: revealed } = must(state, { type: "FLIP_ROOM" });
    expect(
      execute(revealed, { type: "CHOOSE_ROOM", roomId: a.id, bottom: [ambush.id, c.id] }).ok,
    ).toBe(false);
    const { state: next } = must(revealed, {
      type: "CHOOSE_ROOM",
      roomId: ambush.id,
      bottom: [c.id, a.id],
    });
    expect(next.activeRoom?.id).toBe(ambush.id);
    expect(roomIds(next.floorDeck)).toEqual(roomIds([c, a]));
  });

  it("Ambush: with two Ambush rooms revealed, the players pick which of them to enter", () => {
    const first = room("Regular Monster 2");
    const second = room("Regular Monster 4");
    const other = room("Security Turnstile");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [first, other, second],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: revealed } = must(state, { type: "FLIP_ROOM" });
    expect(
      execute(revealed, { type: "CHOOSE_ROOM", roomId: other.id, bottom: [first.id, second.id] }).ok,
    ).toBe(false);
    const { state: next } = must(revealed, {
      type: "CHOOSE_ROOM",
      roomId: second.id,
      bottom: [first.id, other.id],
    });
    expect(next.activeRoom?.id).toBe(second.id);
  });

  it("step 4, Draw up to five: 'draw cards from your deck until you hold 5' — all at once, no decision", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Gray.hand).toHaveLength(5);
    expect(next.Red.deck).toEqual([]);
    expect(next.Gray.deck).toEqual([]);
    expect(next.Red.drewThisTurn).toBe(5);
  });

  it("step 2, Draw up to five: 'if you already hold 5 or more, do not draw'", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 5), hand: pile("Charge", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Red.deck).toHaveLength(5);
    // Only Gray's five draws — Red owed none.
    expect(eventTypes(events).filter((t) => t === "CARD_DRAWN")).toHaveLength(5);
  });

  it("step 2, Draw up to five: draws only as many as it takes to reach 5 from a hand already holding some", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 5), hand: pile("Charge", 2) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Red.deck).toHaveLength(2);
  });

  it("Dim: 'only draw up to 4 cards' — each player draws until they hold 4", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Dark Room")],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(4);
    expect(next.Gray.hand).toHaveLength(4);
    expect(next.Red.deck).toHaveLength(1);
  });

  it("Dim: a player already holding 4 or more draws nothing", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Dark Room")],
      Red: player({ deck: pile("Shove", 5), hand: pile("Charge", 4) }),
      Gray: player({ deck: pile("Duck Under", 5), hand: pile("Charge", 5) }),
    });
    const { state: next } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(4);
    expect(next.Red.deck).toHaveLength(5);
    expect(next.Gray.hand).toHaveLength(5);
    expect(next.Gray.deck).toHaveLength(5);
  });

  it("Toxic: 'On Enter: Both players get Bad Stuff' — one each before the draw, counted toward the hand, logged against the room", () => {
    const toxic = room("Slimy Bio-Hazard Containment");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [toxic],
      Red: player({ deck: pile("Shove", 6) }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    for (const c of ["Red", "Gray"] as const) {
      expect(next[c].hand.filter((h) => h.kind === "bad_stuff")).toHaveLength(1);
      expect(next[c].hand).toHaveLength(5);
      expect(next[c].deck).toHaveLength(2);
    }
    const taken = events.filter((e) => e.type === "STUFF_TAKEN");
    expect(taken.map((e) => e.source)).toEqual([toxic.name, toxic.name]);
    const types = eventTypes(events);
    expect(types.indexOf("STUFF_TAKEN")).toBeLessThan(types.indexOf("CARD_DRAWN"));
  });

  it("Toxic: a Toxic room that comes up again after a Flee deals Bad Stuff again", () => {
    const toxic = room("Slimy Bio-Hazard Containment");
    const state = rig({
      phase: "Turn Start",
      floorDeck: [toxic],
      Red: player({ deck: pile("Shove", 10) }),
      Gray: player({ deck: pile("Duck Under", 10) }),
    });
    const first = must(state, { type: "FLIP_ROOM" }).state;
    // A Flee puts the room on the bottom of the floor deck; entering it again deals again.
    const again = must(
      { ...first, phase: "Turn Start", floorDeck: [toxic], activeRoom: null },
      { type: "FLIP_ROOM" },
    );
    expect(again.events.filter((e) => e.type === "STUFF_TAKEN")).toHaveLength(2);
    expect(again.state.Red.hand.filter((h) => h.kind === "bad_stuff")).toHaveLength(2);
  });
});

describe("Play", () => {
  const playState = (over = {}) =>
    rig({
      phase: "Play",
      activeRoom: room("The Sentry Drone"),
      Red: player({ deck: pile("Shove", 5), hand: [card("Charge"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 5) }),
      ...over,
    });

  it("'to play a card, discard cards from your hand equal to its Cost'", () => {
    const state = playState();
    const charge = handCard(state, "Red", "Charge");
    const rejected = execute(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: charge.id,
      payWith: [],
    });
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.reason.code).toBe("WrongPayment");
  });

  describe("'move that number of cards from your hand to your discard pile' — paying", () => {
    const paidWith = (payerName: string) => {
      const state = playState({
        Red: player({ deck: pile("Shove", 5), hand: [card("Charge"), card(payerName), card(payerName)] }),
      });
      const charge = handCard(state, "Red", "Charge");
      const payers = state.Red.hand.filter((c) => c.name === payerName);
      const { state: next } = must(state, {
        type: "PLAY_CARD",
        character: "Red",
        cardId: charge.id,
        payWith: payers.map((c) => c.id),
      });
      return { next, payers, charge };
    };

    it.each([["Shove"], ["Crowbar"]])("discards %s paid as a cost, leaving the Exhaust pile alone", (payer) => {
      const { next, payers, charge } = paidWith(payer);
      expect(next.Red.discard.map((c) => c.id)).toEqual(payers.map((c) => c.id));
      expect(next.Red.exhaust).toHaveLength(0);
      expect(next.Red.hand).toHaveLength(0);
      expect(next.playZone.map((z) => z.card.id)).toEqual([charge.id]);
    });
  });

  it("refuses Bad Stuff as a payer", () => {
    const state = playState({
      Red: player({ deck: pile("Shove", 5), hand: [card("Charge"), card("Torn Seal"), card("Shove")] }),
    });
    const rejected = execute(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Charge").id,
      payWith: [handCard(state, "Red", "Torn Seal").id, handCard(state, "Red", "Shove").id],
    });
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.reason.code).toBe("CannotPayWithThat");
  });

  it("'you pay in other cards from your own hand' — never with the card itself", () => {
    const state = playState({
      Red: player({ deck: pile("Shove", 5), hand: [card("Shove"), card("Shove")] }),
    });
    const first = handCard(state, "Red", "Shove");
    const rejected = execute(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: first.id,
      payWith: [first.id],
    });
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.reason.code).toBe("CannotPayWithThat");
  });

  it("'Red never pays for Gray' — a partner's card is not payment", () => {
    const state = playState({
      Red: player({ deck: pile("Shove", 5), hand: [card("Charge")] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [card("Duck Under"), card("Duck Under")] }),
    });
    const red = handCard(state, "Red", "Charge");
    const gray = handCard(state, "Gray", "Duck Under");
    const rejected = execute(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: red.id,
      payWith: [gray.id, gray.id],
    });
    expect(rejected.ok).toBe(false);
  });

  it("'their stats form one shared pool across both characters'", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("The Sentry Drone"),
      Red: player({ deck: pile("Shove", 3), hand: [card("Shove"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 3), hand: [card("Duck Under"), card("Duck Under")] }),
    });
    const [redPlay, redPay] = state.Red.hand.filter((c) => c.name === "Shove");
    const [grayPlay, grayPay] = state.Gray.hand.filter((c) => c.name === "Duck Under");
    if (!redPlay || !redPay || !grayPlay || !grayPay) {
      throw new Error("Red and Gray each need two of their own card");
    }
    const { state: next } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: redPlay.id, payWith: [redPay.id] },
      { type: "PLAY_CARD", character: "Gray", cardId: grayPlay.id, payWith: [grayPay.id] },
    ]);
    // Shove is Oomph 2, Duck Under is Scramble 2.
    expect(statPool(next)).toEqual({ oomph: 2, scramble: 2 });
    expect(statPool(next, "Red")).toEqual({ oomph: 2, scramble: 0 });
    expect(statPool(next, "Gray")).toEqual({ oomph: 0, scramble: 2 });
  });

  it("'nothing resolves while you play' — the room is checked once, at the end", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3), hand: [card("Shove"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const [toPlay, toPay] = state.Red.hand.filter((c) => c.name === "Shove");
    if (!toPlay || !toPay) throw new Error("Red is not holding two Shoves");
    const { state: mid } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: toPlay.id,
      payWith: [toPay.id],
    });
    // Security Turnstile's Oomph 5 line would pay Red, but nothing resolves yet.
    expect(mid.activeRoom).not.toBeNull();
    expect(mid.Red.hand).toHaveLength(0);
  });

  it("'declining is failing without trying' — spending nothing is legal", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3), hand: [card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { events } = must(state, { type: "END_PLAY" });
    expect(eventTypes(events)).toContain("ROOM_FLED");
  });
});

describe("Cleanup", () => {
  it("'Discard the entire play zone'", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3), hand: [card("Shove"), card("Charge")] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { state: next } = play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: handCard(state, "Red", "Shove").id,
        payWith: [handCard(state, "Red", "Charge").id],
      },
      { type: "END_PLAY" },
    ]);
    expect(next.playZone).toEqual([]);
    expect(next.Red.discard.map((c) => c.name).sort()).toEqual(["Charge", "Shove"]);
    expect(next.Red.exhaust.map((c) => c.name)).not.toContain("Charge");
  });

  const badStuffRoom = (name: string, hand: readonly Card[], over: Partial<GameState> = {}) =>
    rig({
      phase: "Play",
      activeRoom: room(name),
      Red: player({ deck: pile("Shove", 6), hand }),
      Gray: player({ deck: pile("Duck Under", 6) }),
      ...over,
    });

  it("Bad Stuff held through Play is discarded, and the rest of the hand stays", () => {
    const state = badStuffRoom("Security Turnstile", [
      card("Shove"),
      card("Rust"),
      card("Torn Seal"),
      card("Power Glove"),
    ]);
    const { state: next, events } = play(state, [{ type: "END_PLAY" }]);
    expect(next.phase).toBe("Turn Start");
    expect(next.Red.hand.map((c) => c.name)).toEqual(["Shove", "Power Glove"]);
    expect(next.Red.discard.map((c) => c.name)).toEqual(["Rust", "Torn Seal"]);
    expect(events.filter((e) => e.type === "CARD_DISCARDED").map((e) => e.from)).toEqual(["hand", "hand"]);
  });

  it("every Bad Stuff card but Faceful Of Slime leaves for the discard pile", () => {
    const names = CONTENT.cards.filter((c) => c.kind === "bad_stuff").map((c) => c.name);
    expect(names).toHaveLength(9);
    for (const name of names) {
      const { state: next } = play(badStuffRoom("Security Turnstile", [card(name)]), [{ type: "END_PLAY" }]);
      expect(next.Red.hand).toEqual([]);
      const pileOf = name === "Faceful Of Slime" ? next.Red.deck : next.Red.discard;
      expect(pileOf.some((c) => c.name === name)).toBe(true);
    }
  });

  it("Bad Stuff a Flee hands out stays in hand for the next turn, then leaves", () => {
    const [panic, rust] = [card("Panic"), card("Rust")];
    const state = badStuffRoom("Overgrown Hydroponics Bay", [card("Torn Seal")], {
      floorDeck: [room("Security Turnstile")],
      pools: { Red: [], Gray: [], goodStuff: [], badStuff: [panic, rust] },
    });
    const { state: fled, events } = play(state, [{ type: "END_PLAY" }]);
    expect(eventTypes(events)).toContain("ROOM_FLED");
    expect(fled.Red.discard.map((c) => c.name)).toEqual(["Torn Seal"]);
    expect(fled.Red.hand.map((c) => c.id)).toEqual([panic.id]);
    expect(fled.Gray.hand.map((c) => c.id)).toEqual([rust.id]);

    const nextTurn = { ...fled, phase: "Play" as const, activeRoom: room("Security Turnstile") };
    const { state: after } = play(nextTurn, [{ type: "END_PLAY" }]);
    expect(after.Red.hand).toEqual([]);
    expect(after.Red.discard.map((c) => c.name)).toEqual(["Torn Seal", "Panic"]);
    expect(after.Gray.discard.map((c) => c.name)).toEqual(["Rust"]);
  });

  it("Draining Exhausts the play zone only: held Bad Stuff is still discarded", () => {
    const { state: next } = play(badStuffRoom("Vacuum Chamber", [card("Rust")]), [{ type: "END_PLAY" }]);
    expect(next.Red.discard.map((c) => c.name)).toContain("Rust");
    expect(next.Red.exhaust.map((c) => c.name)).not.toContain("Rust");
  });

  it("Draining: every played card is Exhausted, not discarded, and other rooms are unchanged", () => {
    for (const [name, draining] of [["Vacuum Chamber", true], ["Security Turnstile", false]] as const) {
      const state = rig({
        phase: "Play",
        activeRoom: room(name),
        Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3)] }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
      });
      const { state: next } = play(state, [
        playFree("Red", ids(state, "Red")[0] as CardId),
        playFree("Gray", ids(state, "Gray")[0] as CardId),
        { type: "END_PLAY" },
      ]);
      expect(next.playZone).toEqual([]);
      if (draining) {
        expect(next.Red.exhaust.map((c) => c.name)).toContain(standInName(OOMPH_3));
        expect(next.Gray.exhaust.map((c) => c.name)).toContain(standInName(SCRAMBLE_3));
        expect(next.Red.discard.map((c) => c.name)).not.toContain(standInName(OOMPH_3));
      } else {
        expect(next.Red.discard.map((c) => c.name)).toContain(standInName(OOMPH_3));
        expect(next.Gray.discard.map((c) => c.name)).toContain(standInName(SCRAMBLE_3));
      }
    }
  });

  it("Heavy: each card played, free plays included, Exhausts 1 from the player's own deck", () => {
    for (const [name, heavy] of [["Gravity...Room", true], ["Security Turnstile", false]] as const) {
      const state = rig({
        phase: "Play",
        activeRoom: room(name),
        Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3)] }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
      });
      const { state: next } = play(state, [
        playFree("Red", ids(state, "Red")[0] as CardId),
        playFree("Gray", ids(state, "Gray")[0] as CardId),
      ]);
      expect(next.Red.deck).toHaveLength(heavy ? 4 : 5);
      expect(next.Gray.deck).toHaveLength(heavy ? 4 : 5);
      expect(next.Red.exhaust.map((c) => c.name)).toEqual(heavy ? ["Shove"] : []);
    }
  });

  const lockstepState = (name: string) =>
    rig({
      phase: "Play",
      activeRoom: room(name),
      Red: player({ deck: pile("Shove", 5), hand: standInPile(OOMPH_3, 3) }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3), standIn(SCRAMBLE_3)] }),
    });

  it("Lockstep: after Red plays and Gray passes, Red still cannot play; passing stays legal", () => {
    const state = lockstepState("Puzzle Room");
    const red = ids(state, "Red");
    const { state: after } = play(state, [playFree("Red", red[0] as CardId)]);
    expect(playableCards(after, "Red")).toEqual([]);
    expect(playableCards(after, "Gray").length).toBeGreaterThan(0);
    const again = execute(after, playFree("Red", red[1] as CardId));
    expect(again.ok).toBe(false);
    expect(execute(after, { type: "END_PLAY" }).ok).toBe(true);
  });

  it("Lockstep: once Gray plays, Red may play again", () => {
    const state = lockstepState("Laser Grid");
    const { state: after } = play(state, [
      playFree("Red", ids(state, "Red")[0] as CardId),
      playFree("Gray", ids(state, "Gray")[0] as CardId),
    ]);
    expect(playableCards(after, "Red").length).toBeGreaterThan(0);
    expect(playableCards(after, "Gray")).toEqual([]);
    expect(execute(after, playFree("Red", ids(after, "Red")[0] as CardId)).ok).toBe(true);
  });

  it("Lockstep: either player may play the first card; rooms without it allow plays in a row", () => {
    const locked = lockstepState("Double Dark Hallway of Death");
    expect(execute(locked, playFree("Red", ids(locked, "Red")[0] as CardId)).ok).toBe(true);
    expect(execute(locked, playFree("Gray", ids(locked, "Gray")[0] as CardId)).ok).toBe(true);

    const open = lockstepState("Security Turnstile");
    const red = ids(open, "Red");
    const { state: after } = play(open, [playFree("Red", red[0] as CardId), playFree("Red", red[1] as CardId)]);
    expect(after.playZone).toHaveLength(2);
    expect(playableCards(after, "Red").length).toBeGreaterThan(0);
  });

  it("Cap: with 3 cards in the zone across both sides neither player may play; with 2 either may", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Maintenance"),
      Red: player({ deck: pile("Shove", 5), hand: standInPile(OOMPH_3, 3) }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3), standIn(SCRAMBLE_3)] }),
    });
    const red = ids(state, "Red");
    const gray = ids(state, "Gray");
    const { state: two } = play(state, [playFree("Red", red[0] as CardId), playFree("Red", red[1] as CardId)]);
    expect(two.playZone).toHaveLength(2);
    expect(playableCards(two, "Red").length).toBeGreaterThan(0);
    expect(playableCards(two, "Gray").length).toBeGreaterThan(0);
    expect(execute(two, playFree("Red", red[2] as CardId)).ok).toBe(true);
    expect(execute(two, playFree("Gray", gray[0] as CardId)).ok).toBe(true);

    const { state: three } = play(two, [playFree("Gray", gray[0] as CardId)]);
    expect(three.playZone).toHaveLength(3);
    expect(playableCards(three, "Red")).toEqual([]);
    expect(playableCards(three, "Gray")).toEqual([]);
    expect(execute(three, playFree("Red", red[2] as CardId)).ok).toBe(false);
    expect(execute(three, playFree("Gray", gray[1] as CardId)).ok).toBe(false);
    expect(execute(three, { type: "END_PLAY" }).ok).toBe(true);
  });

  it("Corrosive: cards paid for a play are Scrapped, not discarded; other rooms discard them", () => {
    for (const [name, corrosive] of [["Bubbly Slime Monster", true], ["Security Turnstile", false]] as const) {
      const state = rig({
        phase: "Play",
        activeRoom: room(name),
        Red: player({ deck: pile("Shove", 5), hand: [card("Shove"), card("Charge")] }),
        Gray: player({ deck: pile("Duck Under", 5) }),
      });
      const { state: next } = play(state, [
        {
          type: "PLAY_CARD",
          character: "Red",
          cardId: handCard(state, "Red", "Shove").id,
          payWith: [handCard(state, "Red", "Charge").id],
        },
      ]);
      expect(next.scrapyard.map((c) => c.name)).toEqual(corrosive ? ["Charge"] : []);
      expect(next.Red.exhaust).toEqual([]);
      expect(next.Red.discard.map((c) => c.name)).toEqual(corrosive ? [] : ["Charge"]);
    }
  });

  describe("Unstable: 'if you didn't meet the Scramble challenge, Exhaust 2' — both players, Clear or Flee", () => {
    const armory = (red: StandInSpec[], gray: StandInSpec[]) =>
      rig({
        phase: "Play",
        activeRoom: room("Crumbling Armory"),
        Red: player({ deck: pile("Shove", 10), hand: red.map(standIn) }),
        Gray: player({ deck: pile("Duck Under", 10), hand: gray.map(standIn) }),
      });
    const playAll = (state: GameState) =>
      play(state, [
        ...ids(state, "Red").map((id) => playFree("Red", id)),
        ...ids(state, "Gray").map((id) => playFree("Gray", id)),
        { type: "END_PLAY" },
      ]);

    it("a Clear through the Oomph challenge, with Scramble under 8, Exhausts 2 each, logged against the room", () => {
      const { state: next, events } = playAll(armory([OOMPH_3, OOMPH_3, OOMPH_3, OOMPH_3], []));
      expect(eventTypes(events)).toContain("ROOM_CLEARED");
      expect(next.Red.exhaust.map((c) => c.name)).toEqual(["Shove", "Shove"]);
      expect(next.Gray.exhaust.map((c) => c.name)).toEqual(["Duck Under", "Duck Under"]);
      expect(JSON.stringify(events.filter((e) => e.type === "CARD_EXHAUSTED"))).toContain("Crumbling Armory");
    });

    it("a Flee Exhausts 2 each on top of the Flee line's own 'Both players Exhaust 2'", () => {
      const { state: next, events } = playAll(armory([], []));
      expect(eventTypes(events)).toContain("ROOM_FLED");
      expect(next.Red.exhaust).toHaveLength(4);
      expect(next.Gray.exhaust).toHaveLength(4);
    });

    it("meeting Scramble 8 Exhausts nothing extra", () => {
      const { state: next } = playAll(armory([], [SCRAMBLE_3, SCRAMBLE_3, SCRAMBLE_3]));
      expect(next.Red.exhaust).toEqual([]);
      expect(next.Gray.exhaust).toEqual([]);
    });
  });

  it("Heavy: an empty deck follows the Empty deck rule", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Gravity...Room"),
      Red: player({ deck: [], discard: pile("Shove", 3), hand: [standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [] }),
    });
    const { state: next } = play(state, [playFree("Red", ids(state, "Red")[0] as CardId)]);
    expect(next.Red.exhaust.map((c) => c.name)).toEqual(["Shove"]);
    expect(next.Red.deck).toHaveLength(2);
    const empty = rig({
      phase: "Play",
      activeRoom: room("Gravity...Room"),
      Red: player({ deck: [], discard: [], hand: [standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [] }),
    });
    const { state: over } = play(empty, [playFree("Red", ids(empty, "Red")[0] as CardId)]);
    expect(over.phase).toBe("GameOver");
  });

  it("'the hand carries over untouched'", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("The Sentry Drone"),
      Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: standInPile(SCRAMBLE_3, 3) }),
    });
    // Three free Scramble 3 stand-ins meet the Sentry Drone's Scramble 6 line.
    const g = ids(state, "Gray");
    const { state: next } = play(state, [
      ...g.map((id): Command => playFree("Gray", id as CardId)),
      { type: "END_PLAY" },
    ]);
    expect(next.Red.hand.map((c) => c.name)).toEqual([standInName(OOMPH_3), "Shove"]);
  });

  it("Outcome: 'put the room card on the bottom of the Floor deck' — the same turn it Flees", () => {
    const rest = room("Puzzle Room");
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      floorDeck: [rest],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const fledRoom = state.activeRoom as Room;
    const { state: next, events } = play(state, [{ type: "END_PLAY" }]);
    expect(eventTypes(events)).toContain("FLED_TO_BOTTOM");
    expect(roomIds(next.floorDeck)).toEqual(roomIds([rest, fledRoom]));
  });

  it("Relentless: a fled Relentless room goes on top of the Floor deck, not the bottom", () => {
    const below = [room("Puzzle Room"), room("The Sentry Drone"), room("Gears & Glitch")];
    const state = rig({
      seed: 4242,
      phase: "Play",
      activeRoom: room("Mercenaries"),
      floorDeck: below,
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const fledRoom = state.activeRoom as Room;
    const { state: next, events } = play(state, [{ type: "END_PLAY" }]);
    expect(eventTypes(events)).toContain("FLED_TO_TOP");
    expect(next.floorDeck).toEqual([fledRoom, ...below]);
    expect(next.seed).toBe(state.seed);
    const flipped = must({ ...next, phase: "Turn Start" }, { type: "FLIP_ROOM" });
    const pending = flipped.state.pending;
    expect(pending?.kind === "ChooseRoom" ? pending.options.map((r) => r.name) : []).toContain(
      "Mercenaries",
    );
  });

  // C59: Stairwells print keywords too, and the rules read them off the active
  // room whatever its kind.
  it.each(["The Supreme Commander", "Sexy Blob"])(
    "Relentless: a fled Stairwell, %s, goes on top of the Floor deck, not the bottom",
    (name) => {
      const below = [room("Puzzle Room"), room("The Sentry Drone"), room("Gears & Glitch")];
      const state = rig({
        seed: 4242,
        phase: "Play",
        activeRoom: room(name),
        floorDeck: below,
        Red: player({ deck: pile("Shove", 8) }),
        Gray: player({ deck: pile("Duck Under", 8) }),
      });
      const fledRoom = state.activeRoom as Room;
      expect(fledRoom.kind).toBe("stairwell");
      expect(fledRoom.keywords).toContain("Relentless");
      const { state: next } = play(state, [{ type: "END_PLAY" }]);
      expect(next.floorDeck).toEqual([fledRoom, ...below]);
      expect(next.seed).toBe(state.seed);
    },
  );

  it("Heavy: with Comrade Black active, each card a player plays Exhausts 1 from their deck", () => {
    const black = room("Comrade Black");
    expect(black.kind).toBe("stairwell");
    expect(black.keywords).toContain("Heavy");
    const state = rig({
      phase: "Play",
      activeRoom: black,
      Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
    });
    const { state: next } = play(state, [
      playFree("Red", ids(state, "Red")[0] as CardId),
      playFree("Gray", ids(state, "Gray")[0] as CardId),
    ]);
    expect(next.Red.deck).toHaveLength(4);
    expect(next.Gray.deck).toHaveLength(4);
    expect(next.Red.exhaust.map((c) => c.name)).toEqual(["Shove"]);
    expect(next.Gray.exhaust.map((c) => c.name)).toEqual(["Duck Under"]);
  });
});

describe("Room kinds: Room and Stairwell", () => {
  it("a Stairwell ends the floor when it is Cleared", () => {
    // The Sentry Drone wants Oomph 8: Charge (Oomph 4, Cost 2) plus two
    // free Oomph 3 stand-ins (Oomph 3 each) gets there with two Shoves as the payment.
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
    const chargeIn = handCard(state, "Red", "Charge");
    const oomphCard = handCard(state, "Red", standInName(OOMPH_3));
    const shoves = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    const { state: next, events } = levelUpThrough(
      play(state, [
        { type: "PLAY_CARD", character: "Red", cardId: chargeIn.id, payWith: shoves },
        free("Red", oomphCard.id),
        free("Red", state.Red.hand.filter((c) => c.name === standInName(OOMPH_3))[1]?.id as CardId),
        { type: "END_PLAY" },
      ]),
      false,
    );
    expect(eventTypes(events)).toContain("ROOM_CLEARED");
    expect(eventTypes(events)).toContain("FLOOR_CLEARED");
    expect(next.floor).toBe(2);
    expect(next.phase).toBe("Turn Start");
  });

  it("'if more than one threshold within a challenge is met, only the lowest-printed one resolves'", () => {
    // A hand-built room: one challenge, two thresholds. Two free Coil Of
    // Cables (Scramble 3 each) meet both the Scramble 2 line (Exhaust 1 each)
    // and the Scramble 5 line (reveal a reward) at once. Only the
    // lowest-printed of the two — Scramble 5 — resolves.
    const thresholds: Threshold[] = [
      {
        requires: { oomph: 0, scramble: 2 },
        outcome: "Both players Exhaust 1.",
        clears: false,
        fleeFree: false,
        ascends: false,
        effects: [{ type: "ExhaustFromDeck", who: "both", amount: 1 }],
      },
      {
        requires: { oomph: 0, scramble: 5 },
        outcome: "One player Levels Up.",
        clears: true,
        fleeFree: false,
        ascends: false,
        effects: [{ type: "LevelUp", who: "one" }],
      },
    ];
    const state = rig({
      phase: "Play",
      activeRoom: fixtureRoom([{ thresholds }]),
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({
        deck: pile("Duck Under", 5),
        hand: [standIn(SCRAMBLE_3), standIn(SCRAMBLE_3)],
      }),
    });
    const g = ids(state, "Gray");
    const { state: next, events } = play(state, [
      playFree("Gray", g[0] as CardId),
      playFree("Gray", g[1] as CardId),
      { type: "END_PLAY" },
    ]);
    expect(events.filter((e) => e.type === "THRESHOLD_MET")).toHaveLength(1);
    expect(next.cleared).toHaveLength(1);
    // No Exhaust: the Scramble 2 line's outcome does not resolve alongside it.
    expect(next.Red.exhaust).toHaveLength(0);
    expect(next.Gray.exhaust).toHaveLength(0);
    expect(next.pending?.kind).toBe("ChooseCharacter");
  });

  it("a met line that Clears beats one that says to Flee for free", () => {
    // A hand-built room: two challenges. One's threshold Ascends; the
    // other's says "Flee this room for free." Each Turn, Outcome: any met
    // challenge Clears the room, so a fleeFree line elsewhere cannot un-Clear it.
    const ascendChallenge: Challenge = {
      thresholds: [
        {
          requires: { oomph: 9, scramble: 0 },
          outcome: "Ascend.",
          clears: true,
          fleeFree: false,
          ascends: true,
          effects: [],
        },
      ],
    };
    const fleeFreeChallenge: Challenge = {
      thresholds: [
        {
          requires: { oomph: 0, scramble: 9 },
          outcome: "Flee this room for free.",
          clears: false,
          fleeFree: true,
          ascends: false,
          effects: [],
        },
      ],
    };
    const state = rig({
      phase: "Play",
      activeRoom: fixtureRoom([ascendChallenge, fleeFreeChallenge]),
      Red: player({ deck: pile("Shove", 5), hand: standInPile(OOMPH_3, 3) }),
      Gray: player({ deck: pile("Duck Under", 5), hand: standInPile(SCRAMBLE_3, 3) }),
    });
    const r = ids(state, "Red");
    const g = ids(state, "Gray");
    const { state: next } = play(state, [
      // Three free Oomph 3 stand-ins is Oomph 9, three free Coils is Scramble 9, so both
      // challenges are met at once.
      ...r.map((id) => playFree("Red", id as CardId)),
      ...g.map((id) => playFree("Gray", id as CardId)),
      { type: "END_PLAY" },
    ]);
    expect(next.cleared).toHaveLength(1);
  });

  it("'one of you reveals a card reward' asks who, then offers it — taken or skipped", () => {
    // Scrap Pile's Oomph-15 challenge, reworded to "one of you reveals a card
    // reward" (no printed room says it): two Charges (Oomph 4 each) plus
    // three free Oomph 3 stand-ins (Oomph 3 each) clears it.
    const printed = room("Scrap Pile");
    const oneReveals: Room = {
      ...printed,
      challenges: printed.challenges.map((challenge) => ({
        thresholds: challenge.thresholds.map((t) => ({
          ...t,
          outcome: "One player Levels Up.",
          effects: [{ type: "LevelUp", who: "one" } as const],
        })),
      })),
    };
    const state = rig({
      phase: "Play",
      activeRoom: oneReveals,
      Red: player({
        deck: pile("Shove", 4),
        hand: [
          card("Charge"),
          card("Charge"),
          standIn(OOMPH_3),
          standIn(OOMPH_3),
          standIn(OOMPH_3),
          ...pile("Shove", 4),
        ],
      }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [card("Rust")], discard: [card("Pick The Lock")] }),
    });
    const grayPool = state.pools.Gray;
    const r = ids(state, "Red");
    const { state: afterPlay } = play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: r[0] as CardId,
        payWith: [r[5] as CardId, r[6] as CardId],
      },
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: r[1] as CardId,
        payWith: [r[7] as CardId, r[8] as CardId],
      },
      playFree("Red", r[2] as CardId),
      playFree("Red", r[3] as CardId),
      playFree("Red", r[4] as CardId),
      { type: "END_PLAY" },
    ]);
    expect(afterPlay.pending?.kind).toBe("ChooseCharacter");
    expect(afterPlay.phase).toBe("Outcome");

    const { state: afterChoice, events: choiceEvents } = must(afterPlay, {
      type: "CHOOSE_CHARACTER",
      character: "Gray",
    });
    expect(eventTypes(choiceEvents)).toContain("REWARD_REVEALED");
    expect(afterChoice.pending?.kind).toBe("TakeReward");
    expect(afterChoice.phase).toBe("Outcome");

    const revealed = afterChoice.pending?.kind === "TakeReward" ? afterChoice.pending.cards : [];
    expect(revealed.map((c) => c.id)).toEqual(grayPool.slice(0, 3).map((c) => c.id));
    const taken = revealed[1];
    const rest = revealed.filter((c) => c.id !== taken?.id);
    if (!taken) throw new Error("rig: Gray's pool reveals fewer than 3");
    const { state: asksScrap, events: takeEvents } = must(afterChoice, {
      type: "TAKE_REWARD",
      cardId: taken.id,
    });
    expect(eventTypes(takeEvents)).toContain("REWARD_TAKEN");
    const scrapOffer = asksScrap.pending;
    if (scrapOffer?.kind !== "ChooseCards") throw new Error("expected a Scrap offer");
    expect(scrapOffer.character).toBe("Gray");
    expect(scrapOffer.optional).toBe(true);
    const [scrapped] = scrapOffer.options;
    if (!scrapped) throw new Error("rig");
    expect(scrapOffer.options.map((c) => c.id).sort()).toEqual(
      [...state.Gray.hand, ...state.Gray.discard].map((c) => c.id).sort(),
    );
    const { state: asksOrder, events: scrapEvents } = must(asksScrap, {
      type: "CHOOSE_CARDS",
      cardIds: [scrapped.id],
    });
    expect(eventTypes(scrapEvents)).toContain("CARD_SCRAPPED");
    expect(asksOrder.scrapyard.map((c) => c.id)).toEqual([scrapped.id]);
    expect(asksOrder.Gray.discard.map((c) => c.id)).toContain(taken.id);
    expect(asksOrder.Gray.deck.map((c) => c.id)).not.toContain(taken.id);
    const orderOffer = asksOrder.pending;
    if (orderOffer?.kind !== "OrderCards") throw new Error("expected an order");
    expect(orderOffer.cards.map((c) => c.id).sort()).toEqual(rest.map((c) => c.id).sort());

    const [last, first] = rest;
    if (!first || !last) throw new Error("rig");
    const { state: afterOrder } = must(asksOrder, {
      type: "ORDER_CARDS",
      cardIds: [last.id, first.id],
    });
    expect(afterOrder.pools.Gray.map((c) => c.id)).toEqual([
      ...grayPool.slice(3).map((c) => c.id),
      last.id,
      first.id,
    ]);
  });

  it("each challenge on a card resolves on its own, and meeting both fires both — Maintenance", () => {
    // Maintenance's Oomph and Scramble challenges are
    // independent, each its own named reveal: Oomph 7 (Charge, cost 2,
    // plus a free an Oomph 3 stand-in) pays Red; Scramble 7 (Pick The Lock, cost 2, plus
    // a free a Scramble 3 stand-in) pays Gray. Four plays, so Maintenance's Cap is left off.
    const state = rig({
      phase: "Play",
      activeRoom: plainRoom("Maintenance"),
      Red: player({
        deck: pile("Shove", 5),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
      Gray: player({
        deck: pile("Duck Under", 5),
        hand: [
          card("Pick The Lock"),
          card("Duck Under"),
          card("Duck Under"),
          standIn(SCRAMBLE_3),
        ],
      }),
    });
    const redPool = state.pools.Red;
    const grayPool = state.pools.Gray;
    const r = ids(state, "Red");
    const g = ids(state, "Gray");
    const { state: afterPlay, events } = outcomesInOrder(play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: r[0] as CardId,
        payWith: [r[1] as CardId, r[2] as CardId],
      },
      playFree("Red", r[3] as CardId),
      {
        type: "PLAY_CARD",
        character: "Gray",
        cardId: g[0] as CardId,
        payWith: [g[1] as CardId, g[2] as CardId],
      },
      playFree("Gray", g[3] as CardId),
      { type: "END_PLAY" },
    ]));
    expect(events.filter((e) => e.type === "THRESHOLD_MET")).toHaveLength(2);
    // Each challenge names its own character directly, so no ChooseCharacter
    // is asked — Red's reveal comes first, in printed order.
    expect(afterPlay.pending?.kind).toBe("TakeReward");
    expect(
      afterPlay.pending && "character" in afterPlay.pending ? afterPlay.pending.character : null,
    ).toBe("Red");

    const whose = (s: typeof afterPlay) =>
      s.pending && "character" in s.pending ? s.pending.character : null;
    const { state: redAgain } = levelUpThrough(
      must(afterPlay, { type: "TAKE_REWARD", cardId: redPool[0]?.id ?? null }),
      null,
    );
    expect(redAgain.pending?.kind).toBe("TakeReward");
    expect(whose(redAgain)).toBe("Red");

    const afterRed = levelUpThrough(must(redAgain, { type: "TAKE_REWARD", cardId: null }), null).state;
    expect(afterRed.pending?.kind).toBe("TakeReward");
    expect(whose(afterRed)).toBe("Gray");

    const { state: grayAgain } = levelUpThrough(
      must(afterRed, { type: "TAKE_REWARD", cardId: grayPool[0]?.id ?? null }),
      null,
    );
    expect(whose(grayAgain)).toBe("Gray");
    const next = levelUpThrough(must(grayAgain, { type: "TAKE_REWARD", cardId: null }), null).state;
    expect(next.cleared).toHaveLength(1);
    expect(next.Red.discard.map((c) => c.id)).toContain(redPool[0]?.id);
    expect(next.Gray.discard.map((c) => c.id)).toContain(grayPool[0]?.id);
  });

  it("a dual threshold is met only when the pool meets both stats", () => {
    // Puzzle Room's first line needs Oomph 3 and Scramble 5
    // together. Scramble alone, even well past 5, does not meet it. Red plays
    // every card, so Puzzle Room's Lockstep is left off.
    const state = rig({
      phase: "Play",
      activeRoom: plainRoom("Puzzle Room"),
      Red: player({ deck: pile("Shove", 5), hand: [...standInPile(SCRAMBLE_3, 2), standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const r = ids(state, "Red");
    const dualLine = state.activeRoom?.challenges[0]?.thresholds[0];
    if (!dualLine) throw new Error("rig");
    const { state: scrambleOnly } = play(state, [
      playFree("Red", r[0] as CardId),
      playFree("Red", r[1] as CardId),
    ]);
    expect(statPool(scrambleOnly)).toEqual({ oomph: 0, scramble: 6 });
    expect(thresholdIsMet(scrambleOnly, dualLine)).toBe(false);

    const { state: both } = play(scrambleOnly, [playFree("Red", r[2] as CardId)]);
    expect(statPool(both)).toEqual({ oomph: 3, scramble: 6 });
    expect(thresholdIsMet(both, dualLine)).toBe(true);
  });

  it("a room that meets no threshold Flees, empty-handed — no Stuff either way", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = must(state, { type: "END_PLAY" });
    expect(eventTypes(events)).toContain("ROOM_FLED");
    expect(eventTypes(events)).not.toContain("ROOM_CLEARED");
    expect(next.cleared).toEqual([]);
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    // Security Turnstile's Flee line, Both players Exhaust 1, is the one
    // punishment — no Stuff changes hands either way.
    expect(next.Red.deck).toHaveLength(4);
    // Same turn: it is already back in the Floor deck by the time Cleanup ends.
    expect(next.floorDeck).toHaveLength(1);
  });

  it("a Room's Challenge reads the shared pool, not just the named character's own cards", () => {
    // Security Turnstile's Oomph 5 line pays Red — met by Charge's own 4
    // plus a an Oomph 3 stand-in Gray played, proving the pool is shared rather than read
    // from Red's own cards alone.
    const state = rig({
      phase: "Play",
      activeRoom: goodStuffTurnstile(),
      Red: player({ deck: pile("Shove", 5), hand: [card("Charge"), card("Shove"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(OOMPH_3)] }),
    });
    const r = ids(state, "Red");
    const g = ids(state, "Gray");
    const { state: next } = keepFirstGoodStuff(
      play(state, [
        { type: "PLAY_CARD", character: "Red", cardId: r[0] as CardId, payWith: [r[1] as CardId, r[2] as CardId] },
        playFree("Gray", g[0] as CardId),
        { type: "END_PLAY" },
      ]),
    );
    expect(next.Red.hand.some((c) => c.kind === "good_stuff")).toBe(true);
  });

  it("names the room whose line earned a Good Stuff reveal", () => {
    const state = rig({
      phase: "Play",
      activeRoom: goodStuffTurnstile(),
      Red: player({ deck: pile("Shove", 5), hand: [card("Charge"), card("Shove"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(OOMPH_3)] }),
    });
    const r = ids(state, "Red");
    const { events } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: r[0] as CardId, payWith: [r[1] as CardId, r[2] as CardId] },
      playFree("Gray", ids(state, "Gray")[0] as CardId),
      { type: "END_PLAY" },
    ]);
    const revealed = events.find((e) => e.type === "GOOD_STUFF_REVEALED");
    expect(revealed?.source).toBe("Security Turnstile");
  });

  it("a met threshold against an empty Good Stuff pool pays nothing and says so", () => {
    // Security Turnstile's Oomph 5 line owes Red a Good Stuff, but the pool is dry.
    const state = rig({
      phase: "Play",
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 5),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const empty = { ...state, pools: { ...state.pools, goodStuff: [] } };
    const r = ids(empty, "Red");
    const { state: next, events } = play(empty, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: r[0] as CardId,
        payWith: [r[1] as CardId, r[2] as CardId],
      },
      playFree("Red", r[3] as CardId),
      { type: "END_PLAY" },
    ]);
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    expect(events).toContainEqual({
      type: "STUFF_POOL_EMPTY",
      character: "Red",
      pool: "good_stuff",
      source: "Security Turnstile",
    });
    expect(next.Red.hand).toHaveLength(0);
  });

  it("a Flee line against an empty Bad Stuff pool deals nothing and says so", () => {
    // Overgrown Hydroponics Bay's Flee line owes both players Bad Stuff, but the pool is dry.
    const state = rig({
      phase: "Play",
      activeRoom: room("Overgrown Hydroponics Bay"),
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const empty = { ...state, pools: { ...state.pools, badStuff: [] } };
    const { state: next, events } = must(empty, { type: "END_PLAY" });
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    expect(events).toContainEqual({
      type: "STUFF_POOL_EMPTY",
      character: "Red",
      pool: "bad_stuff",
      source: "Overgrown Hydroponics Bay",
    });
    expect(events).toContainEqual({
      type: "STUFF_POOL_EMPTY",
      character: "Gray",
      pool: "bad_stuff",
      source: "Overgrown Hydroponics Bay",
    });
    expect(next.Red.hand).toHaveLength(0);
    expect(next.Gray.hand).toHaveLength(0);
  });

  it("DealBadStuff honors a printed count — a Flee that deals 2 each", () => {
    // No printed room deals more than 1 Bad Stuff, so Scrap Pile's Flee line is
    // rewritten to "Both players get 2 Bad Stuff."
    const printed = room("Scrap Pile");
    const state = rig({
      phase: "Play",
      activeRoom: {
        ...printed,
        flee: {
          ...printed.flee,
          effects: [{ type: "DealBadStuff", who: "both", count: 2 } as const],
        },
      },
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    const { state: next, events } = must(state, { type: "END_PLAY" });
    expect(eventTypes(events)).toContain("ROOM_FLED");
    for (const c of ["Red", "Gray"] as const) {
      const dealt = [...next[c].hand, ...next[c].deck].filter((x) => x.kind === "bad_stuff");
      expect(dealt).toHaveLength(2);
    }
  });

  describe("'The player who played the least Scramble this turn Exhausts 3' — Outrun The Laser", () => {
    const outrun = (over: { Red?: Partial<PlayerState>; Gray?: Partial<PlayerState> } = {}) =>
      rig({
        phase: "Play",
        activeRoom: room("Outrun The Laser"),
        Red: player({ deck: pile("Shove", 6), ...over.Red }),
        Gray: player({ deck: pile("Duck Under", 6), ...over.Gray }),
      });

    it("the one who played less takes it without being asked", () => {
      const state = outrun({ Red: { hand: [standIn(SCRAMBLE_3)] } });
      const r = ids(state, "Red");
      const { state: next, events } = play(state, [
        playFree("Red", r[0] as CardId),
        { type: "END_PLAY" },
      ]);
      expect(eventTypes(events)).toContain("ROOM_FLED");
      expect(next.pending).toBeNull();
      expect(next.Gray.exhaust).toHaveLength(3);
      expect(next.Red.exhaust).toHaveLength(0);
    });

    it("on a tie the team chooses, and only the chosen player Exhausts", () => {
      const state = outrun();
      const { state: asked } = must(state, { type: "END_PLAY" });
      expect(asked.pending?.kind).toBe("ChooseCharacter");
      if (asked.pending?.kind !== "ChooseCharacter") return;
      expect(asked.pending.options).toEqual(["Red", "Gray"]);
      const { state: next } = must(asked, { type: "CHOOSE_CHARACTER", character: "Red" });
      expect(next.Red.exhaust).toHaveLength(3);
      expect(next.Gray.exhaust).toHaveLength(0);
    });
  });

  describe("'both players may Scrap a card from their hand or discard pile' — Automated Defense Turret", () => {
    const meetsScrapLine = (over: { Red?: Partial<PlayerState>; Gray?: Partial<PlayerState> } = {}) =>
      rig({
        phase: "Play",
        activeRoom: room("Automated Defense Turret"),
        Red: player({
          deck: pile("Shove", 4),
          hand: [card("Overdrive"), card("Overdrive"), card("Overdrive"), standIn(OOMPH_3)],
          ...over.Red,
        }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [card("Torn Seal")], ...over.Gray }),
      });

    const meetIt = (state: GameState) => {
      const r = ids(state, "Red");
      return play(state, [
        playFree("Red", r[0] as CardId),
        playFree("Red", r[1] as CardId),
        playFree("Red", r[2] as CardId),
        playFree("Red", r[3] as CardId),
        { type: "END_PLAY" },
      ]);
    };

    it("asks Gray, the only player holding a card, and may Scrap it from hand", () => {
      const { state: asked, events } = meetIt(meetsScrapLine());
      expect(events.filter((e) => e.type === "THRESHOLD_MET")).toHaveLength(1);
      const pending = asked.pending;
      if (pending?.kind !== "ChooseCards") throw new Error("expected a Scrap offer");
      expect(pending.character).toBe("Gray");
      expect(pending.optional).toBe(true);
      const rust = pending.options[0];
      if (!rust) throw new Error("rig");
      const { state: next, events: after } = must(asked, { type: "CHOOSE_CARDS", cardIds: [rust.id] });
      expect(eventTypes(after)).toContain("CARD_SCRAPPED");
      expect(next.Gray.hand.some((c) => c.name === "Torn Seal")).toBe(false);
      expect(next.scrapyard.some((c) => c.name === "Torn Seal")).toBe(true);
    });

    it("or decline: nothing is Scrapped, and Cleanup discards the Bad Stuff", () => {
      const { state: asked } = meetIt(meetsScrapLine());
      const { state: next, events } = must(asked, { type: "CHOOSE_CARDS", cardIds: [] });
      expect(eventTypes(events)).not.toContain("CARD_SCRAPPED");
      expect(next.scrapyard).toEqual([]);
      expect(next.Gray.discard.some((c) => c.name === "Torn Seal")).toBe(true);
    });

    it("offers a card from the discard pile as well as the hand, Red first and then Gray", () => {
      const state = meetsScrapLine({ Red: { discard: [card("Shove")] }, Gray: { discard: [card("Duck Under")] } });
      const { state: askedRed } = meetIt(state);
      const redOffer = askedRed.pending;
      if (redOffer?.kind !== "ChooseCards") throw new Error("expected a Scrap offer");
      expect(redOffer.character).toBe("Red");
      expect(redOffer.options.map((c) => c.name)).toEqual(["Shove"]);
      const fromDiscard = redOffer.options[0];
      if (!fromDiscard) throw new Error("rig");

      const { state: askedGray } = must(askedRed, { type: "CHOOSE_CARDS", cardIds: [fromDiscard.id] });
      expect(askedGray.scrapyard.map((c) => c.id)).toEqual([fromDiscard.id]);
      expect(askedGray.Red.discard.some((c) => c.id === fromDiscard.id)).toBe(false);
      const grayOffer = askedGray.pending;
      if (grayOffer?.kind !== "ChooseCards") throw new Error("expected a Scrap offer");
      expect(grayOffer.character).toBe("Gray");
      expect(grayOffer.options.map((c) => c.name).sort()).toEqual(["Duck Under", "Torn Seal"]);
    });

    it("resolves as declined with no prompt when neither player holds a card to Scrap", () => {
      const { state: next, events } = meetIt(meetsScrapLine({ Gray: { hand: [] } }));
      expect(events.filter((e) => e.type === "THRESHOLD_MET")).toHaveLength(1);
      expect(eventTypes(events)).toContain("ROOM_CLEARED");
      expect(next.pending).toBeNull();
    });
  });

  describe("an outcome with no 'Clear' word still Clears the room", () => {
    it("Security Turnstile's Scramble line prints only a reward", () => {
      const state = rig({
        phase: "Play",
        activeRoom: room("Security Turnstile"),
        Red: player({ deck: pile("Shove", 5), hand: standInPile(SCRAMBLE_3, 2) }),
        Gray: player({ deck: pile("Duck Under", 5) }),
      });
      const r = ids(state, "Red");
      const { state: asked, events } = play(state, [
        playFree("Red", r[0] as CardId),
        playFree("Red", r[1] as CardId),
        { type: "END_PLAY" },
      ]);
      expect(eventTypes(events)).toContain("ROOM_CLEARED");
      expect(asked.pending?.kind === "TakeReward" && asked.pending.character).toBe("Gray");
    });
  });

  describe("'one player Levels Up, and the other may Scrap…' — Gears & Glitch", () => {
    const meetsBoth = () =>
      rig({
        phase: "Play",
        floor: 1,
        activeRoom: room("Gears & Glitch"),
        roomSupply: [room("Gears & Glitch"), ...Array.from({ length: 8 }, () => room("Security Turnstile"))],
        Red: player({
          deck: pile("Shove", 5),
          hand: [...standInPile(OOMPH_3, 3), ...standInPile(SCRAMBLE_3, 3)],
        }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [card("Torn Seal")] }),
        pools: { Red: pile("Fast Follow", 3), Gray: pile("Quick Vault", 3), goodStuff: [], badStuff: [] },
      });

    it("the team picks who reveals, and the other player is the one asked to Scrap", () => {
      const state = meetsBoth();
      const r = ids(state, "Red");
      const { state: whoReveals } = play(state, [
        playFree("Red", r[0] as CardId),
        playFree("Red", r[1] as CardId),
        playFree("Red", r[2] as CardId),
        playFree("Red", r[3] as CardId),
        playFree("Red", r[4] as CardId),
        playFree("Red", r[5] as CardId),
        { type: "END_PLAY" },
      ]);
      expect(whoReveals.pending?.kind).toBe("ChooseCharacter");
      const { state: reveal } = must(whoReveals, { type: "CHOOSE_CHARACTER", character: "Red" });
      expect(reveal.pending?.kind === "TakeReward" && reveal.pending.character).toBe("Red");
      const { state: scrapOffer } = levelUpThrough(must(reveal, { type: "TAKE_REWARD", cardId: null }), null);
      const pending = scrapOffer.pending;
      if (pending?.kind !== "ChooseCards") throw new Error("expected a Scrap offer");
      expect(pending.character).toBe("Gray");
    });
  });
});

describe("Rules 0.2.5: Good Stuff and card rewards come as a spread of 3", () => {
  const goodStuff = () => [
    card("Stim Pack"),
    standIn(OOMPH_3),
    standIn(SCRAMBLE_3),
    card("Duct Tape & Wire"),
    card("Riot Shield"),
    card("Cutting Torch"),
    card("Scrap Magnet"),
  ];
  const idsOf = (cards: readonly { readonly id: CardId }[]) => cards.map((c) => c.id);

  /** A Puzzle Room whose Oomph 3 and Scramble 5 line reads "Both players get Good Stuff." */
  function bothEarn(pool: ReturnType<typeof goodStuff>) {
    const state = rig({
      phase: "Play",
      activeRoom: goodStuffShaft(),
      Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3), ...standInPile(SCRAMBLE_3, 2)] }),
      Gray: player({ deck: pile("Duck Under", 5) }),
      pools: { Red: [], Gray: [], goodStuff: pool, badStuff: [] },
    });
    const r = ids(state, "Red");
    return play(state, [
      playFree("Red", r[0] as CardId),
      playFree("Red", r[1] as CardId),
      playFree("Red", r[2] as CardId),
      { type: "END_PLAY" },
    ]);
  }

  it("reveals both spreads before either player chooses, then hands both picks over together", () => {
    const pool = goodStuff();
    const { state: asked, events } = bothEarn(pool);

    expect(eventTypes(events).filter((t) => t === "GOOD_STUFF_REVEALED")).toHaveLength(2);
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    const pending = asked.pending;
    if (pending?.kind !== "ChooseGoodStuff") throw new Error("no Good Stuff spread is waiting");
    expect(pending.character).toBe("Red");
    expect(idsOf(pending.options)).toEqual(idsOf(pool.slice(0, 3)));
    expect(pending.spreads.map((s) => s.character)).toEqual(["Red", "Gray"]);
    expect(idsOf(pending.spreads[1]?.cards ?? [])).toEqual(idsOf(pool.slice(3, 6)));

    const redKeeps = pool[1];
    const grayKeeps = pool[5];
    if (!redKeeps || !grayKeeps) throw new Error("rig");
    const { state: redOrdering } = must(asked, { type: "CHOOSE_CARDS", cardIds: [redKeeps.id] });
    const { state: grayAsked, events: redAnswer } = must(redOrdering, {
      type: "ORDER_CARDS",
      cardIds: idsOf([pool[0], pool[2]] as typeof pool),
    });
    expect(eventTypes(redAnswer)).not.toContain("STUFF_TAKEN");
    expect(grayAsked.Red.hand).toEqual([]);
    expect(grayAsked.pending?.kind === "ChooseGoodStuff" && grayAsked.pending.character).toBe("Gray");

    const { state: grayOrdering } = must(grayAsked, { type: "CHOOSE_CARDS", cardIds: [grayKeeps.id] });
    const { state: next, events: grayAnswer } = must(grayOrdering, {
      type: "ORDER_CARDS",
      cardIds: idsOf([pool[3], pool[4]] as typeof pool),
    });
    expect(eventTypes(grayAnswer).filter((t) => t === "STUFF_TAKEN")).toHaveLength(2);
    expect(idsOf(next.Red.hand)).toEqual([redKeeps.id]);
    expect(idsOf(next.Gray.hand)).toEqual([grayKeeps.id]);
    // The unrevealed card stays on top; the four not kept go under it, in the order they were revealed.
    expect(idsOf(next.pools.goodStuff)).toEqual(idsOf([pool[6], pool[0], pool[2], pool[3], pool[4]] as typeof pool));
    expect(next.pending).toBeNull();
    expect(next.phase).toBe("Turn Start");
  });

  it("refuses to keep a card that is not in the spread being asked about", () => {
    const pool = goodStuff();
    const { state: asked } = bothEarn(pool);
    const grays = pool[4];
    if (!grays) throw new Error("rig");
    const result = execute(asked, { type: "CHOOSE_CARDS", cardIds: [grays.id] });
    expect(result.ok).toBe(false);
  });

  it("asks about a spread of one card too, and pays nothing from an empty pool", () => {
    const only = card("Stim Pack");
    const { state: asked, events } = bothEarn([only]);
    expect(asked.pending?.kind === "ChooseGoodStuff" && idsOf(asked.pending.options)).toEqual([only.id]);
    expect(eventTypes(events)).toContain("STUFF_POOL_EMPTY");
    const { state: next } = must(asked, { type: "CHOOSE_CARDS", cardIds: [only.id] });
    expect(next.pending).toBeNull();
    expect(idsOf(next.Red.hand)).toEqual([only.id]);
    expect(next.Gray.hand).toEqual([]);
  });

  it("a one-card spread may be declined and goes back to the pool", () => {
    const only = card("Stim Pack");
    const { state: asked } = bothEarn([only]);
    const { state: next, events } = must(asked, { type: "CHOOSE_CARDS", cardIds: [] });
    expect(next.pending).toBeNull();
    expect(next.Red.hand).toEqual([]);
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    expect(idsOf(next.pools.goodStuff)).toEqual([only.id]);
  });

  it("declining a spread keeps nothing and the player orders all 3 onto the bottom", () => {
    const pool = goodStuff();
    const { state: asked } = bothEarn(pool);
    const { state: ordering, events } = must(asked, { type: "CHOOSE_CARDS", cardIds: [] });
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    expect(ordering.pending?.kind === "OrderCards" && ordering.pending.pile).toBe("Good Stuff pool");
    const [a, b, c] = pool;
    if (!a || !b || !c) throw new Error("rig");
    const { state: grayAsked } = must(ordering, { type: "ORDER_CARDS", cardIds: [c.id, a.id, b.id] });
    const { state: grayOrdering } = must(grayAsked, { type: "CHOOSE_CARDS", cardIds: [] });
    const [d, e, f] = pool.slice(3, 6);
    if (!d || !e || !f) throw new Error("rig");
    const { state: next, events: done } = must(grayOrdering, { type: "ORDER_CARDS", cardIds: [f.id, e.id, d.id] });
    expect(eventTypes(done)).not.toContain("STUFF_TAKEN");
    expect(next.Red.hand).toEqual([]);
    expect(next.Gray.hand).toEqual([]);
    expect(idsOf(next.pools.goodStuff)).toEqual(idsOf([pool[6], c, a, b, f, e, d] as typeof pool));
    expect(next.pending).toBeNull();
  });

  it("refuses to order a card that was not left in the spread", () => {
    const pool = goodStuff();
    const { state: asked } = bothEarn(pool);
    const kept = pool[1];
    if (!kept) throw new Error("rig");
    const { state: ordering } = must(asked, { type: "CHOOSE_CARDS", cardIds: [kept.id] });
    const result = execute(ordering, { type: "ORDER_CARDS", cardIds: idsOf(pool.slice(0, 3)) });
    expect(result.ok).toBe(false);
  });

  it("'get 2 Good Stuff' is two spreads each, one after the other", () => {
    const printed = room("The Sentry Drone");
    const drone: Room = {
      ...printed,
      challenges: [
        {
          thresholds: [
            {
              requires: { oomph: 4, scramble: 4 },
              outcome: "Ascend; both players Level Up, and both players get 2 Good Stuff!",
              clears: true,
              fleeFree: false,
              ascends: true,
              effects: [
                { type: "LevelUp", who: "both" },
                { type: "TakeGoodStuff", who: "both", count: 2 },
              ],
            },
          ],
        },
      ],
    };
    const state = rig({
      phase: "Play",
      activeRoom: drone,
      Red: player({
        deck: pile("Shove", 5),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(SCRAMBLE_3), card("Riot Shield"), card("Shove")],
      }),
      Gray: player({ deck: pile("Duck Under", 5) }),
      pools: { Red: pile("Fast Follow", 3), Gray: pile("Quick Vault", 3), goodStuff: [...goodStuff(), ...goodStuff()], badStuff: [] },
    });
    const h = ids(state, "Red");
    const played = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: h[0] as CardId, payWith: [h[1] as CardId, h[2] as CardId] },
      playFree("Red", h[3] as CardId),
      { type: "PLAY_CARD", character: "Red", cardId: h[4] as CardId, payWith: [h[5] as CardId] },
      { type: "END_PLAY" },
    ]);
    const { state: asked, events } = levelUpThrough(played, false);
    expect(eventTypes(events).filter((t) => t === "GOOD_STUFF_REVEALED")).toHaveLength(2);
    const { state: next, events: rest } = keepFirstGoodStuff({ state: asked, events: [] });
    expect(eventTypes(rest).filter((t) => t === "GOOD_STUFF_REVEALED")).toHaveLength(2);
    expect(eventTypes(rest).filter((t) => t === "STUFF_TAKEN")).toHaveLength(4);
    expect(next.floor).toBe(2);
  });

  it("a Level Up reveals 3; taking none has the player order all 3 onto the bottom of the pool", () => {
    const rewards = [card("Fast Follow"), card("Tag Team"), card("Bull Rush"), card("Second Wind"), card("Reckless Swing")];
    const state = rig({
      phase: "Play",
      activeRoom: room("Maintenance"),
      Red: player({ deck: pile("Shove", 5), hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 5) }),
      pools: { Red: rewards, Gray: [], goodStuff: [], badStuff: [] },
    });
    const r = ids(state, "Red");
    const { state: asked, events } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: r[0] as CardId, payWith: [r[1] as CardId, r[2] as CardId] },
      playFree("Red", r[3] as CardId),
      { type: "END_PLAY" },
    ]);
    const revealed = events.find((e) => e.type === "REWARD_REVEALED");
    expect(revealed?.type === "REWARD_REVEALED" && idsOf(revealed.cards)).toEqual(idsOf(rewards.slice(0, 3)));
    expect(asked.pending?.kind === "TakeReward" && idsOf(asked.pending.cards)).toEqual(idsOf(rewards.slice(0, 3)));

    const { state: ordering, events: answer } = must(asked, { type: "TAKE_REWARD", cardId: null });
    expect(eventTypes(answer)).toContain("REWARD_DECLINED");
    expect(ordering.pending?.kind).toBe("OrderCards");
    const [a, b, c] = rewards.slice(0, 3);
    if (!a || !b || !c) throw new Error("rig");
    const { state: next, events: ordered } = must(ordering, { type: "ORDER_CARDS", cardIds: [c.id, a.id, b.id] });
    expect(eventTypes(ordered)).not.toContain("CARD_SCRAPPED");
    expect(idsOf(next.pools.Red)).toEqual(idsOf([...rewards.slice(3), c, a, b]));
    expect(next.scrapyard).toEqual([]);
    expect(next.Red.deck.some((x) => rewards.includes(x))).toBe(false);
  });

  describe("Level Up may Scrap a card from hand, discard pile or play zone", () => {
    const levelUpRoom = (who: "Red" | "both"): Room => {
      const printed = room("Scrap Pile");
      return {
        ...printed,
        challenges: [
          {
            thresholds: [
              {
                requires: { oomph: 3, scramble: 0 },
                outcome: who === "both" ? "Both players Level Up." : "One player Levels Up.",
                clears: true,
                fleeFree: false,
                ascends: false,
                effects: [{ type: "LevelUp", who }],
              },
            ],
          },
        ],
      };
    };
    const atOutcome = (over: Partial<GameState> = {}, who: "Red" | "both" = "both") => {
      const state = rig({
        phase: "Play",
        activeRoom: levelUpRoom(who),
        Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3), card("Shove")], discard: [card("Charge")] }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [card("Torn Seal")], discard: [] }),
        pools: { Red: pile("Fast Follow", 4), Gray: pile("Quick Vault", 3), goodStuff: [], badStuff: [] },
        ...over,
      });
      return play(state, [playFree("Red", ids(state, "Red")[0] as CardId), { type: "END_PLAY" }]);
    };

    it("both players Leveling Up reveal before either chooses, and the taken card joins the discard pile after the Scrap", () => {
      const { state: asked, events } = atOutcome();
      expect(eventTypes(events).filter((t) => t === "REWARD_REVEALED")).toHaveLength(2);
      expect(asked.pending?.kind === "TakeReward" && asked.pending.character).toBe("Red");
      expect(asked.pending?.kind === "TakeReward" && asked.pending.queue.map((q) => q.character)).toEqual(["Gray"]);

      const offered = asked.pending?.kind === "TakeReward" ? asked.pending.cards : [];
      const taken = offered[1];
      if (!taken) throw new Error("rig");
      const { state: asksScrap } = must(asked, { type: "TAKE_REWARD", cardId: taken.id });
      const scrapOffer = asksScrap.pending;
      if (scrapOffer?.kind !== "ChooseCards") throw new Error("expected a Scrap offer");
      expect(scrapOffer.prompt).toContain("Levels Up");
      expect(scrapOffer.options.map((c) => c.name).sort()).toEqual(["Charge", "Shove", standInName(OOMPH_3)]);
      expect(asksScrap.Red.discard.map((c) => c.id)).not.toContain(taken.id);

      const charge = scrapOffer.options.find((c) => c.name === "Charge");
      if (!charge) throw new Error("rig");
      const { state: afterRed } = must(asksScrap, { type: "CHOOSE_CARDS", cardIds: [charge.id] });
      expect(afterRed.scrapyard.map((c) => c.id)).toEqual([charge.id]);
      expect(afterRed.Red.discard.map((c) => c.id)).toEqual([taken.id]);
      expect(afterRed.pending?.kind).toBe("OrderCards");
    });

    it("a player may scrap nothing and still gain the card", () => {
      const { state: asked } = atOutcome({}, "Red");
      const taken = asked.pending?.kind === "TakeReward" ? asked.pending.cards[0] : undefined;
      if (!taken) throw new Error("rig");
      const { state: next } = play(asked, [
        { type: "TAKE_REWARD", cardId: taken.id },
        { type: "CHOOSE_CARDS", cardIds: [] },
      ]);
      expect(next.scrapyard).toEqual([]);
      expect(next.Red.discard.map((c) => c.name).sort()).toEqual(["Charge", taken.name]);
    });

    it("two Level Ups in one outcome can each scrap a played card, and keep the card the first one took", () => {
      const printed = levelUpRoom("Red");
      const twice: Room = {
        ...printed,
        challenges: printed.challenges.map((c) => ({
          thresholds: c.thresholds.map((t) => ({ ...t, effects: [...t.effects, ...t.effects] })),
        })),
      };
      const state = rig({
        phase: "Play",
        activeRoom: twice,
        Red: player({ deck: pile("Shove", 5), hand: standInPile(OOMPH_3, 2) }),
        Gray: player({ deck: pile("Duck Under", 5) }),
        pools: { Red: pile("Fast Follow", 6), Gray: [], goodStuff: [], badStuff: [] },
      });
      const played = state.Red.hand.map((c) => c.id);
      let s = play(state, [...played.map((id) => playFree("Red", id)), { type: "END_PLAY" }]).state;
      const taken: CardId[] = [];
      for (const scrapId of played) {
        const offered = s.pending?.kind === "TakeReward" ? s.pending.cards[0] : undefined;
        if (!offered) throw new Error("expected a Level Up");
        taken.push(offered.id);
        s = play(s, [
          { type: "TAKE_REWARD", cardId: offered.id },
          { type: "CHOOSE_CARDS", cardIds: [scrapId] },
        ]).state;
        if (s.pending?.kind !== "OrderCards") throw new Error("expected the cards left to order");
        s = must(s, { type: "ORDER_CARDS", cardIds: s.pending.cards.map((c) => c.id) }).state;
      }
      // Cleanup has run: the scrapped cards left the play zone, so it did not discard them.
      expect(s.phase).toBe("Turn Start");
      expect(s.cleared).toHaveLength(1);
      expect(s.scrapyard.map((c) => c.id)).toEqual(played);
      expect(s.Red.discard.map((c) => c.id)).toEqual(taken);
    });

    it("a player with no cards in hand, discard pile or their side of the play zone takes the card and scraps nothing", () => {
      const state = rig({
        phase: "Play",
        activeRoom: levelUpRoom("Red"),
        Red: player({ deck: pile("Shove", 5) }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(OOMPH_3)] }),
        pools: { Red: pile("Fast Follow", 4), Gray: [], goodStuff: [], badStuff: [] },
      });
      const { state: asked } = play(state, [playFree("Gray", ids(state, "Gray")[0] as CardId), { type: "END_PLAY" }]);
      const taken = asked.pending?.kind === "TakeReward" ? asked.pending.cards[0] : undefined;
      if (!taken) throw new Error("rig");
      const { state: next, events } = must(asked, { type: "TAKE_REWARD", cardId: taken.id });
      expect(eventTypes(events)).not.toContain("CARD_SCRAPPED");
      expect(next.scrapyard).toEqual([]);
      expect(next.Red.discard.map((c) => c.id)).toContain(taken.id);
    });

    it("a single card left over goes to the bottom without an order being asked", () => {
      const state = rig({
        phase: "Play",
        activeRoom: levelUpRoom("Red"),
        Red: player({ deck: pile("Shove", 5) }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(OOMPH_3)] }),
        pools: { Red: pile("Fast Follow", 2), Gray: [], goodStuff: [], badStuff: [] },
      });
      const { state: asked } = play(state, [playFree("Gray", ids(state, "Gray")[0] as CardId), { type: "END_PLAY" }]);
      const [first, second] = state.pools.Red;
      if (!first || !second) throw new Error("rig");
      const { state: next } = must(asked, { type: "TAKE_REWARD", cardId: first.id });
      expect(next.pending).toBeNull();
      expect(next.pools.Red.map((c) => c.id)).toEqual([second.id]);
    });
  });
});

describe("Outcome: the team orders the challenges it met", () => {
  const line = (
    scramble: number,
    outcome: string,
    effects: Threshold["effects"],
  ): Challenge => ({
    thresholds: [
      {
        requires: { oomph: 0, scramble },
        outcome,
        clears: true,
        fleeFree: false,
        ascends: false,
        effects,
      },
    ],
  });
  const exhaust = line(1, "Both players Exhaust 1.", [{ type: "ExhaustFromDeck", who: "both", amount: 1 }]);
  const levelUp = line(2, "Red Levels Up.", [{ type: "LevelUp", who: "Red" }]);

  const endedWith = (challenges: readonly Challenge[]): Ran => {
    const state = rig({
      phase: "Play",
      activeRoom: fixtureRoom(challenges),
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({
        deck: pile("Duck Under", 5),
        hand: [standIn(SCRAMBLE_3)],
      }),
    });
    return play(
      { ...state, thisTurn: state.thisTurn },
      [playFree("Gray", ids(state, "Gray")[0] as CardId), { type: "END_PLAY" }],
    );
  };

  it("asks which resolves next when two challenges with different outcomes are met", () => {
    const { state } = endedWith([exhaust, levelUp]);
    expect(state.pending?.kind).toBe("ChooseOutcome");
    if (state.pending?.kind !== "ChooseOutcome") return;
    expect(state.pending.options).toEqual(["Both players Exhaust 1.", "Red Levels Up."]);
    expect(state.pending.prompt).toBe(
      "Which outcome resolves next: 1) Both players Exhaust 1. 2) Red Levels Up.?",
    );
  });

  it("resolves the chosen outcome first, then the other without asking", () => {
    const asked = endedWith([exhaust, levelUp]).state;
    const second = must(asked, { type: "CHOOSE_OUTCOME", index: 1 });
    expect(second.state.pending?.kind).toBe("TakeReward");
    expect(eventTypes(second.events)).not.toContain("CARD_EXHAUSTED");

    const done = outcomesInOrder(exhaustFromDeck(levelUpThrough(second, false)));
    const types = eventTypes([...second.events, ...done.events.slice(second.events.length)]);
    expect(types.indexOf("REWARD_REVEALED")).toBeLessThan(types.indexOf("CARD_EXHAUSTED"));
    expect(done.state.phase).toBe("Turn Start");
  });

  it("resolves in printed order when the first is chosen", () => {
    const asked = endedWith([exhaust, levelUp]).state;
    const first = exhaustFromDeck(must(asked, { type: "CHOOSE_OUTCOME", index: 0 }));
    expect(eventTypes(first.events)).toContain("CARD_EXHAUSTED");
    expect(first.state.pending?.kind).toBe("TakeReward");
  });

  it("does not ask when only one challenge is met", () => {
    const { state } = endedWith([exhaust, line(9, "Red Levels Up.", [{ type: "LevelUp", who: "Red" }])]);
    expect(state.pending?.kind).not.toBe("ChooseOutcome");
  });

  it("does not ask when the met outcomes read the same", () => {
    const twin = line(2, "Both players Exhaust 1.", [{ type: "ExhaustFromDeck", who: "both", amount: 1 }]);
    const { state } = endedWith([exhaust, twin]);
    expect(state.pending?.kind).not.toBe("ChooseOutcome");
  });

  it("leaves a met challenge with no effects out of the choice", () => {
    const empty = line(2, "Nothing happens.", []);
    const { state } = endedWith([exhaust, empty]);
    expect(state.pending?.kind).not.toBe("ChooseOutcome");
  });
});
