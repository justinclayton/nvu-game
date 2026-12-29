import { describe, expect, it } from "vitest";
import { distinctChoices, eventOf, reviveStep, snapshotOf, toFeelStep } from "./steps";

const card = (id: string, kind = "player") => ({ id, name: id.split("#")[0], kind });

const state = (over: Record<string, unknown> = {}) => ({
  turn: 3,
  floor: 1,
  phase: "Play",
  outcome: null,
  pending: null,
  Red: { deck: [card("a#1")], hand: [card("b#1"), card("Panic#1", "bad_stuff")], discard: [card("c#1")], exhaust: [], down: false },
  Gray: { deck: [], hand: [card("d#1")], discard: [], exhaust: [card("e#1")], down: false },
  pools: { goodStuff: [card("g#1", "good_stuff")], badStuff: [] },
  ...over,
});

describe("snapshotOf", () => {
  it("counts each character's piles, live cards and Bad Stuff in hand", () => {
    const s = snapshotOf(state());
    expect(s.players.Red).toEqual({ deck: 1, hand: 2, discard: 1, exhaust: 0, live: 4, down: false, bad: 1 });
    expect(s.players.Gray?.live).toBe(1);
    expect(s.badPool).toBe(0);
    expect(s.goodPool).toBe(1);
  });

  it("reads rules 0.1, which had no Exhaust pile: the discard pile is where lost cards went", () => {
    const s = snapshotOf({ turn: 1, floor: 1, phase: "Draw", Red: { deck: [1, 2], hand: [3], discard: [4, 5, 6], down: false } });
    expect(s.players.Red).toMatchObject({ live: 3, exhaust: 3, discard: 0 });
  });

  it("finds whatever characters a state has, and survives a state with none", () => {
    expect(Object.keys(snapshotOf(state({ Blue: { deck: [], hand: [] } })).players)).toEqual(["Red", "Gray", "Blue"]);
    expect(snapshotOf(null).players).toEqual({});
    expect(snapshotOf({ nonsense: true }).turn).toBe(0);
  });
});

describe("eventOf", () => {
  it("keeps what the meter reads", () => {
    expect(eventOf({ type: "STUFF_TAKEN", character: "Red", card: card("Panic#1", "bad_stuff") })).toEqual({ type: "STUFF_TAKEN", character: "Red", stuff: "bad" });
    expect(eventOf({ type: "STUFF_POOL_EMPTY", character: "Gray", pool: "bad_stuff" })).toEqual({ type: "STUFF_POOL_EMPTY", character: "Gray", pool: "bad" });
    expect(eventOf({ type: "COST_PAID", character: "Red", cards: [1, 2], scrapped: false })).toEqual({ type: "COST_PAID", character: "Red", n: 2 });
    expect(eventOf({ type: "GAME_OVER", outcome: "Defeat" })).toEqual({ type: "GAME_OVER", outcome: "Defeat" });
  });

  it("drops the noisy ones and keeps an event type it has never heard of", () => {
    expect(eventOf({ type: "CARD_DRAWN", character: "Red", card: card("a#1") })).toBeNull();
    expect(eventOf({ type: "WENT_TO_STAIRWELL_BY_CHOICE", character: "Gray", anything: { at: "all" } })).toEqual({ type: "WENT_TO_STAIRWELL_BY_CHOICE", character: "Gray" });
    expect(eventOf("not an event")).toBeNull();
  });
});

describe("toFeelStep", () => {
  it("records the room end only on the step that ends a room, with the spendable cards left in hand", () => {
    const before = state();
    const extras = { pool: { oomph: 4, scramble: 0 }, thresholds: [{ oomph: 5, scramble: 0 }], legal: 3, distinct: 2 };
    const play = toFeelStep(before, { type: "PLAY_CARD", character: "Red", cardId: "b#1", payWith: [] }, before, [{ type: "CARD_PLAYED", character: "Red" }], extras);
    expect(play.roomEnd).toBeUndefined();
    expect(play.command).toEqual({ type: "PLAY_CARD", character: "Red" });
    const end = toFeelStep(before, { type: "END_PLAY" }, state({ phase: "Turn Start" }), [{ type: "ROOM_FLED", room: {} }], extras);
    // Red holds b#1 and a Panic, Gray holds d#1: two cards that could still have been spent.
    expect(end.roomEnd).toEqual({ pool: { oomph: 4, scramble: 0 }, thresholds: [{ oomph: 5, scramble: 0 }], spare: 2 });
    expect(end.legal).toBe(3);
    expect(end.distinct).toBe(2);
  });

  it("does not throw on a command, a state or events it does not know", () => {
    const step = toFeelStep(undefined, { type: "LAST_STAND", stake: 2 }, { weird: [] }, [null, 7, { type: "LAST_STAND_BEGAN" }]);
    expect(step.command.type).toBe("LAST_STAND");
    expect(step.events).toEqual([{ type: "LAST_STAND_BEGAN" }]);
    expect(step.pending).toBeNull();
  });

  it("survives a trip through JSON", () => {
    const before = state({ pending: { kind: "ChooseExhaust" } });
    const step = toFeelStep(before, { type: "END_PLAY" }, state(), [{ type: "ROOM_CLEARED" }, { type: "TURN_ENDED", turn: 3 }], {
      pool: { oomph: 1, scramble: 2 },
      thresholds: [{ oomph: 1, scramble: 0 }],
      legal: 1,
      distinct: 1,
      slack: { best: 1, exact: true },
    });
    expect(reviveStep(JSON.parse(JSON.stringify(step)))).toEqual(step);
  });
});

describe("distinctChoices", () => {
  it("counts a card once however it is paid for, and an answer once however it is ordered", () => {
    expect(
      distinctChoices([
        { type: "PLAY_CARD", character: "Red", cardId: "a#1", payWith: ["b#1"] },
        { type: "PLAY_CARD", character: "Red", cardId: "a#1", payWith: ["c#1"] },
        { type: "PLAY_CARD", character: "Red", cardId: "b#1", payWith: [] },
        { type: "END_PLAY" },
      ]),
    ).toBe(3);
    expect(
      distinctChoices([
        { type: "CHOOSE_ROOM", roomId: "x#1", bottom: ["y#1", "z#1"] },
        { type: "CHOOSE_ROOM", roomId: "x#1", bottom: ["z#1", "y#1"] },
        { type: "ORDER_CARDS", cardIds: ["p", "q"] },
        { type: "ORDER_CARDS", cardIds: ["q", "p"] },
      ]),
    ).toBe(2);
  });
});
