/* The move generator under the rule options: `legalCommands` lists the new
 * command, `GO_TO_STAIRWELL`, wherever the engine would take it and nowhere
 * else, and the new question (a last stand's exit cost) like any other. */

import { describe, expect, it } from "vitest";
import { cards, hands, lab, labRoom, labStairwell } from "@domain/__fixtures__/switches";
import { must, player } from "@domain/__fixtures__/rig";
import { validate } from "@domain/engine";
import type { RuleOptions } from "@domain/rules";
import type { Command, GameState, Room } from "@domain/types";
import { legalCommands } from "./moves";

const start = (rules: Partial<RuleOptions>, rooms: readonly Room[], stairwells: readonly Room[], over: Partial<GameState> = {}) =>
  lab(rules, { phase: "Turn Start", turn: 0, simplified: true, floorDeck: rooms, stairwells, ...hands({ deck: cards(8) }), ...over });

const allPass = (state: GameState) => {
  for (const command of legalCommands(state)) expect(validate(state, command), command.type).toBeNull();
};

describe("legalCommands and the Stairwell", () => {
  it("offers only the flip under the rulebook's rules", () => {
    expect(legalCommands(start({}, [labRoom()], []))).toEqual([{ type: "FLIP_ROOM" }]);
  });

  it("chosen, before the reveal: the flip first, then the Stairwell", () => {
    const boss = labStairwell();
    const state = start({ stairwell: "chosen" }, [labRoom(), labRoom()], [boss]);
    expect(legalCommands(state)).toEqual([
      { type: "FLIP_ROOM" },
      { type: "GO_TO_STAIRWELL", roomId: boss.id, bottom: [] },
    ]);
    allPass(state);
  });

  it("chosen, not yet unlocked: only the flip", () => {
    const state = start({ stairwell: "chosen", stairwellAfterCleared: 1 }, [labRoom()], [labStairwell()]);
    expect(legalCommands(state)).toEqual([{ type: "FLIP_ROOM" }]);
  });

  it("chosen, the Floor deck empty: only the Stairwell, so there is always a move", () => {
    const boss = labStairwell();
    for (const rules of [
      { stairwell: "chosen" as const, stairwellAfterCleared: 3 },
      { stairwell: "chosen" as const, stairwellChoice: "afterReveal" as const },
    ]) {
      const state = start(rules, [], [boss]);
      expect(legalCommands(state)).toEqual([{ type: "GO_TO_STAIRWELL", roomId: boss.id, bottom: [] }]);
      allPass(state);
    }
  });

  it("chosen, after the reveal: the Stairwell is listed with the rooms", () => {
    const boss = labStairwell();
    const rooms = [labRoom(), labRoom(), labRoom()];
    const rules: Partial<RuleOptions> = { stairwell: "chosen", stairwellChoice: "afterReveal" };
    expect(legalCommands(start(rules, rooms, [boss]))).toEqual([{ type: "FLIP_ROOM" }]);

    const revealed = must(start(rules, rooms, [boss]), { type: "FLIP_ROOM" }).state;
    const legal = legalCommands(revealed);
    expect(legal.filter((c) => c.type === "CHOOSE_ROOM")).toHaveLength(3);
    expect(legal.filter((c) => c.type === "GO_TO_STAIRWELL")).toEqual([
      { type: "GO_TO_STAIRWELL", roomId: boss.id, bottom: [] },
    ]);
    allPass(revealed);
  });

  it("chosen, after the reveal, orders named: one command per order the revealed rooms can go under", () => {
    const boss = labStairwell();
    const rooms = [labRoom(), labRoom(), labRoom()];
    const rules: Partial<RuleOptions> = { stairwell: "chosen", stairwellChoice: "afterReveal" };
    const revealed = must(start(rules, rooms, [boss], { simplified: false }), { type: "FLIP_ROOM" }).state;
    const goes = legalCommands(revealed).filter((c) => c.type === "GO_TO_STAIRWELL");
    expect(goes).toHaveLength(6);
    expect(new Set(goes.map((c) => JSON.stringify(c))).size).toBe(6);
    allPass(revealed);
  });

  it("a held Stairwell: only the flip, which faces it again", () => {
    const boss = labStairwell();
    const state = start({ stairwell: "chosen", stairwellFlee: "forbidden", stairwellStand: "stay" }, [], [], {
      heldRoom: boss,
    });
    expect(legalCommands(state)).toEqual([{ type: "FLIP_ROOM" }]);
    expect(must(state, { type: "FLIP_ROOM" }).state.activeRoom).toEqual(boss);
  });

  it("lists every GO_TO_STAIRWELL the engine would take: no other Stairwell, room or order is accepted", () => {
    const boss = labStairwell();
    const other = labStairwell();
    const rooms = [labRoom(), labRoom()];
    const state = start({ stairwell: "chosen" }, rooms, [boss]);
    const tries: Command[] = [
      { type: "GO_TO_STAIRWELL", roomId: other.id, bottom: [] },
      { type: "GO_TO_STAIRWELL", roomId: (rooms[0] as Room).id, bottom: [] },
      { type: "GO_TO_STAIRWELL", roomId: boss.id, bottom: rooms.map((r) => r.id) },
    ];
    for (const command of tries) expect(validate(state, command)).not.toBeNull();
    const inPlay = must(state, { type: "GO_TO_STAIRWELL", roomId: boss.id, bottom: [] }).state;
    expect(validate(inPlay, { type: "GO_TO_STAIRWELL", roomId: boss.id, bottom: [] })?.code).toBe("WrongPhase");
  });
});

describe("legalCommands and a last stand's exit cost", () => {
  it("lists every pair of cards that could pay it", () => {
    const hand = cards(4);
    let s = lab(
      { lastStand: "deckAndDiscardEmpty" },
      { activeRoom: labRoom(), floorDeck: [labRoom()], simplified: true, Red: player({ hand }), Gray: player({ deck: cards(8) }) },
    );
    for (const card of hand) s = must(s, { type: "PLAY_CARD", character: "Red", cardId: card.id, payWith: [] }).state;
    const asked = must(s, { type: "END_PLAY" }).state;
    const legal = legalCommands(asked);
    expect(legal).toHaveLength(6);
    expect(legal.every((c) => c.type === "CHOOSE_CARDS" && c.cardIds.length === 2)).toBe(true);
    allPass(asked);
  });
});
