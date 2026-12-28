/* Issue #344 as switches: `stairwell: "chosen"` (the players choose when to go
 * to the Stairwell) and `stairwellFlee: "forbidden"` (the boss cannot be Fled),
 * with one test per reading of each gap the issue leaves (rules.ts).
 */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "../content";
import { cards, hands, lab, labRoom, labStairwell } from "./__fixtures__/switches";
import { must, play } from "./__fixtures__/rig";
import { execute, validate } from "./engine";
import { stairwellsOnOffer } from "./queries";
import type { RuleOptions } from "./rules";
import { createInitialState } from "./setup";
import type { Command, GameState, Room } from "./types";

const CHOSEN: Partial<RuleOptions> = { stairwell: "chosen" };
const FLIP: Command = { type: "FLIP_ROOM" };
const END: Command = { type: "END_PLAY" };
const go = (room: Room, bottom: readonly Room[] = []): Command => ({
  type: "GO_TO_STAIRWELL",
  roomId: room.id,
  bottom: bottom.map((r) => r.id),
});

/** A floor at the start of a turn: `rooms` in the Floor deck, `stairwell` set aside, ten cards in each deck. */
function floor(rules: Partial<RuleOptions>, rooms: readonly Room[], stairwell: Room, over: Partial<GameState> = {}): GameState {
  return lab(rules, {
    phase: "Turn Start",
    turn: 0,
    simplified: true,
    floorDeck: rooms,
    stairwells: [stairwell],
    ...hands({ deck: cards(10) }),
    ...over,
  });
}

/** Play one free Oomph 3 card from Red's hand, which meets a lab room's challenge. */
function clearIt(state: GameState): GameState {
  const card = state.Red.hand[0];
  if (!card) throw new Error("Red holds nothing to play");
  return play(state, [{ type: "PLAY_CARD", character: "Red", cardId: card.id, payWith: [] }, END]).state;
}

describe("stairwell: chosen (issue #344)", () => {
  it("sets the floor's Stairwell aside when the floor is built, and shuffles only the Rooms", () => {
    const [today] = createInitialState(10030, CARD_CONTENT);
    const [state, events] = createInitialState(10030, CARD_CONTENT, { rules: CHOSEN });
    expect(today.stairwells).toEqual([]);
    expect(today.floorDeck.some((r) => r.kind === "stairwell")).toBe(true);
    expect(state.stairwells.map((r) => r.kind)).toEqual(["stairwell"]);
    expect(state.floorDeck.some((r) => r.kind === "stairwell")).toBe(false);
    expect(state.floorDeck).toHaveLength(today.floorDeck.length - 1);
    expect(events.map((e) => e.type)).toEqual(["FLOOR_BUILT", "STAIRWELL_SET_ASIDE"]);
  });

  it("does not exist under the rulebook's rules", () => {
    const boss = labStairwell();
    const state = floor({}, [labRoom(), labRoom()], boss, { stairwells: [] });
    expect(validate(state, go(boss))?.code).toBe("NotAnOption");
  });

  it("beforeReveal: the team goes to the Stairwell instead of revealing rooms", () => {
    const boss = labStairwell();
    const rooms = [labRoom(), labRoom(), labRoom()];
    const state = floor(CHOSEN, rooms, boss);
    expect(stairwellsOnOffer(state)).toEqual([boss]);
    const { state: after, events } = must(state, go(boss));
    expect(after.activeRoom).toEqual(boss);
    expect(after.phase).toBe("Play");
    expect(after.turn).toBe(1);
    expect(after.stairwells).toEqual([]);
    expect(after.floorDeck).toEqual(rooms);
    expect(events.some((e) => e.type === "ROOMS_REVEALED")).toBe(false);
    expect(after.Red.hand).toHaveLength(5);
  });

  it("beforeReveal: flipping still reveals rooms, and the Stairwell is then off the table for the turn", () => {
    const boss = labStairwell();
    const state = floor(CHOSEN, [labRoom(), labRoom(), labRoom()], boss);
    const revealed = must(state, FLIP).state;
    expect(revealed.pending?.kind).toBe("ChooseRoom");
    expect(stairwellsOnOffer(revealed)).toEqual([]);
    expect(validate(revealed, go(boss))?.code).toBe("NotAnOption");
  });

  it("refuses a bottom order when no rooms are revealed", () => {
    const boss = labStairwell();
    const rooms = [labRoom(), labRoom()];
    expect(validate(floor(CHOSEN, rooms, boss), go(boss, rooms))?.code).toBe("NotAnOption");
  });

  it("a Cleared Stairwell ascends, and the next floor sets its own aside", () => {
    const [start] = createInitialState(10031, CARD_CONTENT, { rules: CHOSEN });
    const boss = { ...labStairwell(), tier: 1 as const };
    const entered = must({ ...start, stairwells: [boss], ...hands({ deck: cards(10) }) }, go(boss)).state;
    const after = clearIt(entered);
    expect(after.floor).toBe(2);
    expect(after.stairwells).toHaveLength(1);
    expect(after.stairwells[0]?.tier).toBe(2);
    expect(after.floorDeck.some((r) => r.kind === "stairwell")).toBe(false);
    expect(after.cleared).toContainEqual(boss);
  });

  it("a Fled Stairwell goes back where it was set aside, not into the Floor deck", () => {
    const boss = labStairwell();
    const rooms = [labRoom(), labRoom()];
    const { state: after, events } = play(must(floor(CHOSEN, rooms, boss), go(boss)).state, [END]);
    expect(after.stairwells).toEqual([boss]);
    expect(after.floorDeck).toEqual(rooms);
    expect(events.map((e) => e.type)).toContain("FLED_TO_SET_ASIDE");
    expect(events.map((e) => e.type)).not.toContain("FLED_TO_BOTTOM");
  });

  describe("gap: the first turn (stairwellAfterCleared)", () => {
    it("0: the Stairwell may be chosen on a floor's first turn", () => {
      const boss = labStairwell();
      expect(validate(floor(CHOSEN, [labRoom()], boss), go(boss))).toBeNull();
    });

    it("1: not until one of this floor's rooms is Cleared", () => {
      const boss = labStairwell();
      const rules = { ...CHOSEN, stairwellAfterCleared: 1 };
      const rooms = [labRoom(), labRoom()];
      const state = floor(rules, rooms, boss);
      expect(validate(state, go(boss))?.message).toMatch(/Clear 1 rooms/);
      expect(stairwellsOnOffer(state)).toEqual([]);

      const first = rooms[0];
      if (!first) throw new Error("no room");
      const cleared = clearIt(must(must(state, FLIP).state, { type: "CHOOSE_ROOM", roomId: first.id, bottom: [] }).state);
      expect(cleared.cleared).toEqual([first]);
      expect(validate(cleared, go(boss))).toBeNull();
    });

    it("counts only rooms of the floor the team is on", () => {
      const boss = labStairwell();
      const earlier = labRoom({ tier: 2 });
      const state = floor({ ...CHOSEN, stairwellAfterCleared: 1 }, [labRoom()], boss, { cleared: [earlier] });
      expect(validate(state, go(boss))?.code).toBe("NotAnOption");
    });
  });

  describe("gap: the Floor deck runs out of rooms", () => {
    it("the Stairwell is all that is left, so the team must go to it", () => {
      const boss = labStairwell();
      for (const rules of [
        CHOSEN,
        { ...CHOSEN, stairwellAfterCleared: 5 },
        { ...CHOSEN, stairwellChoice: "afterReveal" as const },
      ]) {
        const state = floor(rules, [], boss);
        expect(validate(state, FLIP)?.code).toBe("FloorDeckEmpty");
        expect(validate(state, go(boss))).toBeNull();
        expect(must(state, go(boss)).state.activeRoom).toEqual(boss);
      }
    });

    it("the Roof under these rules is its Stairwell alone", () => {
      const [start] = createInitialState(10032, CARD_CONTENT, { rules: CHOSEN });
      const boss = { ...labStairwell(), tier: 5 as const };
      const top: GameState = { ...start, floor: 5, floorDeck: [], stairwells: [boss], ...hands({ deck: cards(10) }) };
      const roof = clearIt(must(top, go(boss)).state);
      expect(roof.floor).toBe(6);
      expect(roof.floorDeck).toEqual([]);
      expect(roof.stairwells.map((r) => r.name)).toEqual(["The Supreme Commander"]);
      expect(validate(roof, FLIP)?.code).toBe("FloorDeckEmpty");
    });
  });

  describe("gap: when in the turn (stairwellChoice)", () => {
    const AFTER: Partial<RuleOptions> = { ...CHOSEN, stairwellChoice: "afterReveal" };

    it("afterReveal: the Stairwell cannot be chosen before the rooms are revealed", () => {
      const boss = labStairwell();
      const state = floor(AFTER, [labRoom(), labRoom()], boss);
      expect(stairwellsOnOffer(state)).toEqual([]);
      expect(validate(state, go(boss))?.message).toMatch(/once the rooms are revealed/);
    });

    it("afterReveal: it is one more card to enter, and every revealed room goes to the bottom", () => {
      const boss = labStairwell();
      const rooms = [labRoom(), labRoom(), labRoom(), labRoom()];
      const revealed = must(floor(AFTER, rooms, boss), FLIP).state;
      expect(revealed.pending?.kind).toBe("ChooseRoom");
      expect(stairwellsOnOffer(revealed)).toEqual([boss]);
      const after = must(revealed, go(boss)).state;
      expect(after.activeRoom).toEqual(boss);
      expect(after.floorDeck).toHaveLength(4);
      expect(after.floorDeck[0]).toEqual(rooms[3]);
      expect(after.stairwells).toEqual([]);
    });

    it("afterReveal: a room may still be entered instead", () => {
      const boss = labStairwell();
      const rooms = [labRoom(), labRoom()];
      const revealed = must(floor(AFTER, rooms, boss), FLIP).state;
      const first = rooms[0];
      if (!first) throw new Error("no room");
      const after = must(revealed, { type: "CHOOSE_ROOM", roomId: first.id, bottom: [] }).state;
      expect(after.activeRoom).toEqual(first);
      expect(after.stairwells).toEqual([boss]);
    });

    it("afterReveal: one room left is still a choice between it and the Stairwell", () => {
      const boss = labStairwell();
      const revealed = must(floor(AFTER, [labRoom()], boss), FLIP).state;
      expect(revealed.pending?.kind).toBe("ChooseRoom");
      expect(stairwellsOnOffer(revealed)).toEqual([boss]);
    });

    it("afterReveal: an Ambush room revealed must be entered, so the Stairwell is not on offer", () => {
      const boss = labStairwell();
      const revealed = must(floor(AFTER, [labRoom(), labRoom({ keywords: ["Ambush"] })], boss), FLIP).state;
      expect(stairwellsOnOffer(revealed)).toEqual([]);
      expect(validate(revealed, go(boss))?.code).toBe("NotAnOption");
    });

    it("afterReveal: when the players name orders, the answer names where every revealed room goes", () => {
      const boss = labStairwell();
      const rooms = [labRoom(), labRoom(), labRoom()];
      const revealed = must(floor(AFTER, rooms, boss, { simplified: false }), FLIP).state;
      expect(validate(revealed, go(boss))?.code).toBe("NotAnOption");
      const order = [rooms[2], rooms[0], rooms[1]] as Room[];
      const after = must(revealed, go(boss, order)).state;
      expect(after.floorDeck).toEqual(order);
    });

    it("afterReveal: stairwellAfterCleared holds the offer back", () => {
      const boss = labStairwell();
      const revealed = must(floor({ ...AFTER, stairwellAfterCleared: 1 }, [labRoom(), labRoom()], boss), FLIP).state;
      expect(stairwellsOnOffer(revealed)).toEqual([]);
    });
  });

  describe("gap: a Relentless Stairwell (stairwellRelentless)", () => {
    it("setAside: a Fled one is set aside again like any other", () => {
      const boss = labStairwell({ keywords: ["Relentless"] });
      const rooms = [labRoom()];
      const after = play(must(floor(CHOSEN, rooms, boss), go(boss)).state, [END]).state;
      expect(after.stairwells).toEqual([boss]);
      expect(after.floorDeck).toEqual(rooms);
    });

    it("floorDeck: a Fled one goes on top of the Floor deck as printed, and is met like a room from then on", () => {
      const boss = labStairwell({ keywords: ["Relentless"] });
      const rooms = [labRoom()];
      const rules = { ...CHOSEN, stairwellRelentless: "floorDeck" as const };
      const { state: after, events } = play(must(floor(rules, rooms, boss), go(boss)).state, [END]);
      expect(after.stairwells).toEqual([]);
      expect(after.floorDeck).toEqual([boss, ...rooms]);
      expect(events.map((e) => e.type)).toContain("FLED_TO_TOP");
      const revealed = must(after, FLIP).state;
      expect(revealed.pending?.kind === "ChooseRoom" && revealed.pending.options).toEqual([boss, ...rooms]);
    });
  });
});

describe("stairwellFlee: forbidden (issue #344, the note of 2026-12-23)", () => {
  const NO_FLEE: Partial<RuleOptions> = { stairwellFlee: "forbidden" };
  const flee = [{ type: "ExhaustFromDeck", who: "both", amount: 1 } as const];

  /** The team is facing `room` in Play with nothing played. */
  const facing = (rules: Partial<RuleOptions>, room: Room, over: Partial<GameState> = {}): GameState =>
    lab(rules, { activeRoom: room, floorDeck: [labRoom(), labRoom()], simplified: true, ...hands({ deck: cards(10), hand: cards(2) }), ...over });

  it("a Stairwell is Fled as today under the rulebook's rules", () => {
    const boss = labStairwell({ flee });
    const { state, events } = play(facing({}, boss), [END]);
    expect(events.map((e) => e.type)).toContain("ROOM_FLED");
    expect(state.floorDeck.at(-1)).toEqual(boss);
    expect(state.Red.exhaust).toHaveLength(1);
  });

  it("an ordinary Room is still Fled", () => {
    const room = labRoom({ flee });
    const { state, events } = play(facing(NO_FLEE, room), [END]);
    expect(events.map((e) => e.type)).toContain("ROOM_FLED");
    expect(events.map((e) => e.type)).not.toContain("FLEE_FORBIDDEN");
    expect(state.phase).toBe("Turn Start");
  });

  it("meeting a challenge Clears the Stairwell as ever", () => {
    const after = clearIt(facing(NO_FLEE, labStairwell({ flee, ascends: false })));
    expect(after.phase).toBe("Turn Start");
    expect(after.heldRoom).toBeNull();
    expect(after.Red.exhaust).toEqual([]);
  });

  describe("gap: facing it and meeting no challenge (stairwellStand)", () => {
    it("runLost: the run is lost", () => {
      const boss = labStairwell({ flee });
      const { state, events } = play(facing(NO_FLEE, boss), [END]);
      expect(state.phase).toBe("GameOver");
      expect(state.outcome).toBe("Defeat");
      expect(events.map((e) => e.type)).toEqual([
        "PHASE_ENDED",
        "PHASE_STARTED",
        "FLEE_FORBIDDEN",
        "PHASE_ENDED",
        "GAME_OVER",
      ]);
      expect(state.Red.exhaust).toEqual([]);
    });

    it("payFleeAndStay: the Flee line is the price, and the Stairwell is faced again next turn", () => {
      const boss = labStairwell({ flee });
      const rules = { ...NO_FLEE, stairwellStand: "payFleeAndStay" as const };
      const start = facing(rules, boss);
      const { state, events } = play(start, [END]);
      expect(events.map((e) => e.type)).toContain("FLEE_FORBIDDEN");
      expect(events.map((e) => e.type)).toContain("ROOM_HELD");
      expect(events.map((e) => e.type)).not.toContain("ROOM_FLED");
      expect(state.Red.exhaust).toHaveLength(1);
      expect(state.Gray.exhaust).toHaveLength(1);
      expect(state.heldRoom).toEqual(boss);
      expect(state.floorDeck).toEqual(start.floorDeck);
      expect(state.phase).toBe("Turn Start");

      const again = must(state, FLIP);
      expect(again.state.activeRoom).toEqual(boss);
      expect(again.state.heldRoom).toBeNull();
      expect(again.state.phase).toBe("Play");
      expect(again.state.floorDeck).toEqual(start.floorDeck);
      expect(again.events.some((e) => e.type === "ROOMS_REVEALED")).toBe(false);
      expect(again.state.Red.hand).toHaveLength(5);
    });

    it("stay: nothing is resolved, and the Stairwell is faced again next turn", () => {
      const boss = labStairwell({ flee });
      const { state } = play(facing({ ...NO_FLEE, stairwellStand: "stay" }, boss), [END]);
      expect(state.Red.exhaust).toEqual([]);
      expect(state.heldRoom).toEqual(boss);
      expect(must(state, FLIP).state.activeRoom).toEqual(boss);
    });

    it("a held Stairwell that is then beaten ascends", () => {
      const [start] = createInitialState(10033, CARD_CONTENT, { rules: { ...NO_FLEE, stairwellStand: "stay" } });
      const boss = { ...labStairwell({ flee }), tier: 1 as const };
      const held = play({ ...start, phase: "Play", turn: 1, activeRoom: boss, ...hands({ deck: cards(10) }) }, [END]).state;
      expect(held.heldRoom).toEqual(boss);
      const after = clearIt(must(held, FLIP).state);
      expect(after.floor).toBe(2);
      expect(after.heldRoom).toBeNull();
      expect(after.cleared).toContainEqual(boss);
    });

    it("a held Stairwell is not entered a second time: its Toxic does not land again", () => {
      const boss = labStairwell({ keywords: ["Toxic"] });
      const held = play(facing({ ...NO_FLEE, stairwellStand: "stay" }, boss), [END]).state;
      const pool = held.pools.badStuff.length;
      expect(must(held, FLIP).state.pools.badStuff).toHaveLength(pool);
    });
  });

  describe("gap: the Roof (roofFlee)", () => {
    const roof = (rules: Partial<RuleOptions>) =>
      facing(rules, labStairwell({ flee, tier: null }), { floor: 6 });

    it("forbidden: the Roof's Stairwell follows the same rule", () => {
      expect(play(roof(NO_FLEE), [END]).state.outcome).toBe("Defeat");
    });

    it("allowed: the Roof's Stairwell may be Fled as today", () => {
      const { state, events } = play(roof({ ...NO_FLEE, roofFlee: "allowed" }), [END]);
      expect(state.phase).toBe("Turn Start");
      expect(events.map((e) => e.type)).toContain("ROOM_FLED");
    });

    it("allowed: the numbered floors' Stairwells still cannot be Fled", () => {
      const state = facing({ ...NO_FLEE, roofFlee: "allowed" }, labStairwell({ flee }));
      expect(play(state, [END]).state.outcome).toBe("Defeat");
    });
  });

  describe("with stairwell: chosen", () => {
    it("the team picks its moment, cannot Flee, and stays until the Stairwell falls", () => {
      const boss = labStairwell({ flee });
      const rules: Partial<RuleOptions> = { ...CHOSEN, ...NO_FLEE, stairwellStand: "payFleeAndStay" };
      const rooms = [labRoom(), labRoom()];
      const entered = must(floor(rules, rooms, boss), go(boss)).state;
      const held = play(entered, [{ type: "END_PLAY" }]).state;
      expect(held.heldRoom).toEqual(boss);
      expect(held.stairwells).toEqual([]);
      // Held: no going back to the rooms, and nothing to go to.
      expect(stairwellsOnOffer(held)).toEqual([]);
      const again = must(held, FLIP).state;
      expect(again.activeRoom).toEqual(boss);
      expect(again.pending).toBeNull();
      expect(again.floorDeck).toEqual(rooms);
    });

    it("runLost: choosing the Stairwell too early loses the run", () => {
      const boss = labStairwell({ flee });
      const entered = must(floor({ ...CHOSEN, ...NO_FLEE }, [labRoom()], boss), go(boss)).state;
      const result = execute(entered, END);
      expect(result.ok && result.state.outcome).toBe("Defeat");
    });
  });
});
