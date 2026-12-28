/* The archive's Down as a switch (design/old/initial-design-archive/issues/
 * 14-down-and-revive.md, "Answer, 2026-08-29"): out for the rest of the floor,
 * instead of today's "one character Down and the run is lost".
 */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "../content";
import { cards, hands, lab, labRoom, labStairwell } from "./__fixtures__/switches";
import { keepFirstGoodStuff, levelUpThrough, must, play, player } from "./__fixtures__/rig";
import { validate } from "./engine";
import { playableCards } from "./queries";
import type { RoomEffect } from "./printed";
import type { RuleOptions } from "./rules";
import { createInitialState } from "./setup";
import type { Card, Command, GameState, Room } from "./types";

const OUT: Partial<RuleOptions> = { down: "outForFloor" };
const SHARE: Partial<RuleOptions> = { down: "outForFloor", downShare: "survivor" };
const END: Command = { type: "END_PLAY" };

/** Red holds one card and has nothing else; the room's Flee line takes it. Gray is healthy. */
function redOnTheEdge(rules: Partial<RuleOptions>, over: Partial<GameState> = {}): GameState {
  return lab(rules, {
    activeRoom: labRoom({ flee: [{ type: "ExhaustFromDeck", who: "Red", amount: 1 }] }),
    floorDeck: [labRoom(), labRoom()],
    simplified: true,
    Red: player({ hand: cards(1) }),
    Gray: player({ deck: cards(10), hand: cards(3) }),
    ...over,
  });
}

/** Red is already Down; Gray is healthy and facing `room`. */
function redDown(rules: Partial<RuleOptions>, room: Room, over: Partial<GameState> = {}): GameState {
  return lab(rules, {
    activeRoom: room,
    floorDeck: [labRoom(), labRoom()],
    simplified: true,
    Red: player({ down: true, discard: cards(2) }),
    Gray: player({ deck: cards(10), hand: cards(3) }),
    ...over,
  });
}

describe("down: runLost (today)", () => {
  it("one character out of cards and the run is lost", () => {
    const { state, events } = play(redOnTheEdge({}), [END]);
    expect(state.Red.down).toBe(true);
    expect(state.phase).toBe("GameOver");
    expect(state.outcome).toBe("Defeat");
    expect(events.find((e) => e.type === "WENT_DOWN")).not.toHaveProperty("out");
  });
});

describe("down: outForFloor (archive ticket 14)", () => {
  it("a Down character is out, and the run goes on", () => {
    const { state, events } = play(redOnTheEdge(OUT), [END]);
    expect(state.Red.down).toBe(true);
    expect(state.phase).toBe("Turn Start");
    expect(state.outcome).toBeNull();
    expect(events.find((e) => e.type === "WENT_DOWN")).toMatchObject({ character: "Red", out: true });
    expect(events.some((e) => e.type === "GAME_OVER")).toBe(false);
  });

  it("going Down discards the hand", () => {
    const hand = cards(3);
    // Last stand is the quickest way Down with cards still in hand: an Exhaust lands and the hand is discarded.
    const state = lab({ ...OUT, lastStand: "deckAndDiscardEmpty" }, {
      activeRoom: labRoom({ keywords: ["Heavy"] }),
      Red: player({ hand }),
      Gray: player({ deck: cards(10) }),
    });
    const { state: after } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: (hand[0] as Card).id, payWith: [] },
    ]);
    expect(after.Red.down).toBe(true);
    expect(after.Red.hand).toEqual([]);
    expect(after.Red.discard).toEqual(hand.slice(1));
  });

  it("while Down a character does nothing: no draw, no play, and the partner plays on", () => {
    const down = play(redOnTheEdge(OUT), [END]).state;
    const flipped = must(down, { type: "FLIP_ROOM" }).state;
    const room = flipped.pending?.kind === "ChooseRoom" ? flipped.pending.options[0] : undefined;
    const inPlay = room ? must(flipped, { type: "CHOOSE_ROOM", roomId: room.id, bottom: [] }).state : flipped;
    expect(inPlay.phase).toBe("Play");
    expect(inPlay.Red.hand).toEqual([]);
    expect(inPlay.Gray.hand).toHaveLength(5);
    expect(playableCards(inPlay, "Gray")).toHaveLength(5);
    expect(playableCards(inPlay, "Red")).toEqual([]);
  });

  it("a Down character cannot be made to play", () => {
    const [card] = cards(1);
    const state = redDown(OUT, labRoom(), { Red: player({ down: true, hand: [card as Card] }) });
    expect(validate(state, { type: "PLAY_CARD", character: "Red", cardId: (card as Card).id, payWith: [] })?.code).toBe(
      "CharacterIsDown",
    );
  });

  it("the run ends at the start of the turn after both are Down, not in the middle of resolving", () => {
    const both = redDown(OUT, labRoom({ flee: [{ type: "ExhaustFromDeck", who: "both", amount: 1 }] }), {
      Gray: player({ hand: cards(1) }),
    });
    const { state, events } = play(both, [END]);
    expect(state.Gray.down).toBe(true);
    expect(state.phase).toBe("GameOver");
    expect(state.outcome).toBe("Defeat");
    const types = events.map((e) => e.type);
    // The turn is resolved to its end first; the game ends where the next would begin.
    expect(types.indexOf("WENT_DOWN")).toBeLessThan(types.indexOf("TURN_ENDED"));
    expect(types.slice(-2)).toEqual(["TURN_ENDED", "GAME_OVER"]);
  });

  it("with one character standing the turn is still offered", () => {
    const state = play(redOnTheEdge(OUT), [END]).state;
    expect(validate(state, { type: "FLIP_ROOM" })).toBeNull();
  });

  it("ascending heals both, a Down character included", () => {
    const [start] = createInitialState(10040, CARD_CONTENT, { rules: OUT });
    const boss = { ...labStairwell(), tier: 1 as const };
    const state: GameState = {
      ...start,
      phase: "Play",
      turn: 1,
      activeRoom: boss,
      Red: player({ down: true, discard: cards(2), exhaust: cards(5) }),
      Gray: player({ deck: cards(6), hand: cards(2), exhaust: cards(1) }),
    };
    const card = state.Gray.hand[0] as Card;
    const after = play(state, [{ type: "PLAY_CARD", character: "Gray", cardId: card.id, payWith: [] }, END]).state;
    expect(after.floor).toBe(2);
    expect(after.Red.down).toBe(false);
    expect(after.Red.deck).toHaveLength(7);
    expect(after.Red.exhaust).toEqual([]);
    expect(after.Gray.deck).toHaveLength(9);
  });

  it("both Down on the turn the Stairwell falls is not a loss: ascending comes first", () => {
    const [start] = createInitialState(10041, CARD_CONTENT, { rules: OUT });
    const boss: Room = {
      ...labStairwell({ oomph: 0, effects: [{ type: "ExhaustFromDeck", who: "both", amount: 1 }] }),
      tier: 1,
    };
    const state: GameState = {
      ...start,
      phase: "Play",
      turn: 1,
      activeRoom: boss,
      Red: player({ down: true, exhaust: cards(4) }),
      Gray: player({ hand: cards(1), exhaust: cards(4) }),
    };
    const after = play(state, [END]).state;
    expect(after.outcome).toBeNull();
    expect(after.floor).toBe(2);
    expect(after.Red.down).toBe(false);
    expect(after.Gray.down).toBe(false);
  });

  it("nothing brings a character back mid-floor: there is no revive", () => {
    let state = play(redOnTheEdge(OUT), [END]).state;
    for (let turn = 0; turn < 8; turn++) {
      const flipped = must(state, { type: "FLIP_ROOM" }).state;
      const room = flipped.pending?.kind === "ChooseRoom" ? flipped.pending.options[0] : undefined;
      const inPlay = room ? must(flipped, { type: "CHOOSE_ROOM", roomId: room.id, bottom: [] }).state : flipped;
      expect(playableCards(inPlay, "Red")).toEqual([]);
      state = play(inPlay, [END]).state;
      expect(state.Red.down).toBe(true);
      expect(state.Red.hand).toEqual([]);
    }
  });
});

describe("what a Down character takes and gets", () => {
  const flee = (effects: readonly RoomEffect[]) => labRoom({ flee: effects });
  const paying = (effects: readonly RoomEffect[]) => labRoom({ oomph: 0, effects });

  it("no cards are added to a Down hand: Bad Stuff for both lands on the survivor only", () => {
    const { state } = play(redDown(OUT, flee([{ type: "DealBadStuff", who: "both", count: 1 }])), [END]);
    expect(state.Red.hand).toEqual([]);
    expect(state.Gray.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(1);
  });

  it("no rewards: Good Stuff and a Level Up for both go to the survivor alone", () => {
    const room = paying([
      { type: "TakeGoodStuff", who: "both", count: 1 },
      { type: "LevelUp", who: "both" },
    ]);
    const ran = levelUpThrough(keepFirstGoodStuff(play(redDown(OUT, room), [END])), true);
    const after = keepFirstGoodStuff(ran);
    expect(after.events.filter((e) => e.type === "GOOD_STUFF_REVEALED").map((e) => e.character)).toEqual(["Gray"]);
    expect(after.events.filter((e) => e.type === "REWARD_REVEALED").map((e) => e.character)).toEqual(["Gray"]);
    expect(after.state.Red.hand).toEqual([]);
  });

  it("a Level Up printed for the Down character alone reveals nothing", () => {
    const { state, events } = play(redDown(OUT, paying([{ type: "LevelUp", who: "Red" }])), [END]);
    expect(events.some((e) => e.type === "REWARD_REVEALED")).toBe(false);
    expect(state.pending).toBeNull();
  });

  it("a punishment for one player of the team's choice lands on the survivor without asking", () => {
    const { state } = play(redDown(OUT, flee([{ type: "ExhaustFromDeck", who: "one", amount: 2 }])), [END]);
    expect(state.pending).toBeNull();
    expect(state.Gray.exhaust).toHaveLength(2);
  });

  it("'whoever played least' lands on the survivor, though the Down character played nothing", () => {
    const state = redDown(OUT, flee([{ type: "ExhaustFromDeck", who: "leastOomph", amount: 1 }]));
    const card = state.Gray.hand[0] as Card;
    // Gray plays Oomph 3 against a room asking 6: more Oomph than Red's none, and still a Flee.
    const room = { ...(state.activeRoom as Room) };
    const harder: Room = {
      ...room,
      challenges: room.challenges.map((c) => ({
        thresholds: c.thresholds.map((t) => ({ ...t, requires: { oomph: 6, scramble: 0 } })),
      })),
    };
    const after = play({ ...state, activeRoom: harder }, [
      { type: "PLAY_CARD", character: "Gray", cardId: card.id, payWith: [] },
      END,
    ]).state;
    expect(after.Gray.exhaust).toHaveLength(1);
    expect(after.Red.exhaust).toEqual([]);
  });

  describe("gap: a punishment printed for both players (downShare)", () => {
    const both = flee([{ type: "ExhaustFromDeck", who: "both", amount: 1 }]);

    it("skipped: the survivor takes their own share once", () => {
      const { state } = play(redDown(OUT, both), [END]);
      expect(state.Gray.exhaust).toHaveLength(1);
      expect(state.Red.exhaust).toEqual([]);
    });

    it("survivor: the survivor takes the Down character's share as well", () => {
      const { state } = play(redDown(SHARE, both), [END]);
      expect(state.Gray.exhaust).toHaveLength(2);
      expect(state.Red.exhaust).toEqual([]);
    });

    it("survivor: Bad Stuff for both is two for the survivor", () => {
      const { state } = play(redDown(SHARE, flee([{ type: "DealBadStuff", who: "both", count: 1 }])), [END]);
      expect(state.Gray.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(2);
    });

    it("survivor: rewards are not doubled", () => {
      const ran = keepFirstGoodStuff(play(redDown(SHARE, paying([{ type: "TakeGoodStuff", who: "both", count: 1 }])), [END]));
      expect(ran.events.filter((e) => e.type === "GOOD_STUFF_REVEALED")).toHaveLength(1);
    });

    it("survivor: an Unstable room's Exhaust and a Toxic room's Bad Stuff follow the same reading", () => {
      const unstable = labRoom({ keywords: ["Unstable"] });
      expect(play(redDown(OUT, unstable), [END]).state.Gray.exhaust).toHaveLength(2);
      expect(play(redDown(SHARE, unstable), [END]).state.Gray.exhaust).toHaveLength(4);

      const toxic = labRoom({ keywords: ["Toxic"] });
      const entering = (rules: Partial<RuleOptions>) =>
        redDown(rules, toxic, { phase: "Turn Start", turn: 0, activeRoom: null, floorDeck: [toxic] });
      const bad = (s: GameState) => s.Gray.hand.filter((c) => c.kind === "bad_stuff").length;
      expect(bad(must(entering(OUT), { type: "FLIP_ROOM" }).state)).toBe(1);
      expect(bad(must(entering(SHARE), { type: "FLIP_ROOM" }).state)).toBe(2);
    });

    it("has no effect while both are standing", () => {
      const standing = lab(SHARE, {
        activeRoom: both,
        floorDeck: [labRoom()],
        simplified: true,
        ...hands({ deck: cards(5) }),
      });
      const { state } = play(standing, [END]);
      expect(state.Red.exhaust).toHaveLength(1);
      expect(state.Gray.exhaust).toHaveLength(1);
    });
  });
});

describe("last stand with outForFloor", () => {
  const BOTH: Partial<RuleOptions> = { down: "outForFloor", lastStand: "deckAndDiscardEmpty" };

  it("a Flee in last stand takes that character out for the floor, and their partner fights on", () => {
    const state = lab(BOTH, {
      activeRoom: labRoom(),
      floorDeck: [labRoom(), labRoom()],
      simplified: true,
      Red: player({ hand: cards(2) }),
      Gray: player({ deck: cards(10), hand: cards(2) }),
    });
    const { state: after, events } = play(state, [END]);
    expect(after.Red.down).toBe(true);
    expect(after.Red.hand).toEqual([]);
    expect(after.Red.discard).toHaveLength(2);
    expect(after.phase).toBe("Turn Start");
    expect(events.find((e) => e.type === "WENT_DOWN")).toMatchObject({ out: true, cause: "Fled while in last stand" });
    expect(validate(after, { type: "FLIP_ROOM" })).toBeNull();
  });

  it("both in last stand and a Flee: both are out, and the run ends as the next turn would begin", () => {
    const state = lab(BOTH, {
      activeRoom: labRoom(),
      floorDeck: [labRoom()],
      simplified: true,
      Red: player({ hand: cards(1) }),
      Gray: player({ hand: cards(1) }),
    });
    const { state: after } = play(state, [END]);
    expect(after.outcome).toBe("Defeat");
    expect(after.Red.down && after.Gray.down).toBe(true);
  });

  it("the survivor of a last stand is healed with their partner on ascending", () => {
    const [start] = createInitialState(10042, CARD_CONTENT, { rules: BOTH });
    const boss = { ...labStairwell(), tier: 1 as const };
    const hand = cards(3);
    let s: GameState = {
      ...start,
      phase: "Play",
      turn: 1,
      activeRoom: boss,
      Red: player({ hand, exhaust: cards(4) }),
      Gray: player({ down: true, discard: cards(3), exhaust: cards(2) }),
    };
    for (const card of hand) s = must(s, { type: "PLAY_CARD", character: "Red", cardId: card.id, payWith: [] }).state;
    const ended = must(s, END).state;
    expect(ended.pending?.kind === "ChooseCards" && ended.pending.lastStandExit?.character).toBe("Red");
    const after = must(ended, { type: "CHOOSE_CARDS", cardIds: hand.slice(0, 2).map((c) => c.id) }).state;
    expect(after.floor).toBe(2);
    expect(after.Red.deck).toHaveLength(7);
    expect(after.Gray.deck).toHaveLength(5);
    expect(after.Gray.down).toBe(false);
  });
});
