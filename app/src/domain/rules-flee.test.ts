/* The Flee chain switches: `fleeHand`, `fledRoom`, `badStuffPays`.
 *
 * Every value but the default is a MACHINE-MADE proposal (rules.ts), there to
 * be measured: after a Flee the next turn is a Flee far more often than after
 * a Clear, and these are the rules that could change why.
 */

import { describe, expect, it } from "vitest";
import { cards, hands, lab, labRoom, labStairwell } from "./__fixtures__/switches";
import { must, play, player, standIn } from "./__fixtures__/rig";
import { validate } from "./engine";
import { payOptions } from "./queries";
import { DEFAULT_RULES, resolveRules, type RuleOptions } from "./rules";
import type { Card, Command, GameState } from "./types";

const END: Command = { type: "END_PLAY" };
const bad = (): Card => standIn({ kind: "bad_stuff", cost: 0, oomph: 0, scramble: 0 });

/** Both players hold cards, facing a room they will not meet, with one more room under it. */
function facing(rules: Partial<RuleOptions>, over: Partial<GameState> = {}): GameState {
  return lab(rules, {
    activeRoom: labRoom({ oomph: 99 }),
    floorDeck: [labRoom()],
    simplified: true,
    ...hands({ deck: cards(6), hand: cards(3) }),
    ...over,
  });
}

describe("the defaults are today's game", () => {
  it("every Flee chain switch is off", () => {
    expect(DEFAULT_RULES).toMatchObject({ fleeHand: "kept", fledRoom: "bottom", badStuffPays: "never" });
    expect(resolveRules({})).toEqual(DEFAULT_RULES);
  });

  it("a Flee with nothing played leaves the same hand (the frozen hand)", () => {
    const before = facing({});
    const { state } = play(before, [END]);
    expect(state.Red.hand).toEqual(before.Red.hand);
    expect(state.Gray.hand).toEqual(before.Gray.hand);
    expect(state.Red.discard).toEqual([]);
    expect(state.floorDeck.at(-1)).toEqual(before.activeRoom);
  });
});

describe("fleeHand: discarded (machine-made)", () => {
  it("a Flee moves every card in both hands to the discard piles", () => {
    const before = facing({ fleeHand: "discarded" });
    const { state, events } = play(before, [END]);
    for (const c of ["Red", "Gray"] as const) {
      expect(state[c].hand).toEqual([]);
      expect(state[c].discard).toEqual(before[c].hand);
      expect(state[c].exhaust).toEqual([]);
    }
    expect(events.filter((e) => e.type === "CARD_DISCARDED" && e.from === "hand")).toHaveLength(6);
    expect(state.phase).toBe("Turn Start");
  });

  it("the next turn draws a new hand", () => {
    // Nothing else in the Floor deck, so the Fled room is the one room revealed and is entered at once.
    const before = facing({ fleeHand: "discarded" }, { floorDeck: [] });
    const fled = play(before, [END]).state;
    const next = play(fled, [{ type: "FLIP_ROOM" }]).state;
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Red.hand.some((c) => before.Red.hand.includes(c))).toBe(false);
  });

  it("Bad Stuff is discarded with the rest", () => {
    const stuck = bad();
    const before = facing({ fleeHand: "discarded" }, { Red: player({ deck: cards(6), hand: [...cards(2), stuck] }) });
    const { state } = play(before, [END]);
    expect(state.Red.hand).toEqual([]);
    expect(state.Red.discard).toContain(stuck);
  });

  it("a Clear leaves the hand alone", () => {
    const before = facing({ fleeHand: "discarded" }, { activeRoom: labRoom() });
    const [first] = before.Red.hand;
    if (!first) throw new Error("no card");
    const { state } = play(before, [{ type: "PLAY_CARD", character: "Red", cardId: first.id, payWith: [] }, END]);
    expect(state.cleared).toHaveLength(1);
    expect(state.Red.hand).toEqual(before.Red.hand.slice(1));
    expect(state.Gray.hand).toEqual(before.Gray.hand);
  });

  it("costs no card: a character whose only cards are in hand is not Down", () => {
    const before = facing({ fleeHand: "discarded" }, { Red: player({ hand: cards(2) }) });
    const { state } = play(before, [END]);
    expect(state.outcome).toBeNull();
    expect(state.Red.discard).toHaveLength(2);
  });

  it("counts a Stairwell that could not be Fled as a Flee", () => {
    const before = facing(
      { fleeHand: "discarded", stairwellFlee: "forbidden", stairwellStand: "stay" },
      { activeRoom: labStairwell({ oomph: 99 }) },
    );
    const { state } = play(before, [END]);
    expect(state.heldRoom).toEqual(before.activeRoom);
    expect(state.Red.hand).toEqual([]);
  });
});

describe("fleeHand: discardedButBadStuff (machine-made)", () => {
  it("everything but Bad Stuff is discarded", () => {
    const stuck = bad();
    const before = facing({ fleeHand: "discardedButBadStuff" }, { Red: player({ deck: cards(6), hand: [...cards(2), stuck] }) });
    const { state } = play(before, [END]);
    expect(state.Red.hand).toEqual([stuck]);
    expect(state.Red.discard).toHaveLength(2);
    expect(state.Gray.hand).toEqual([]);
  });
});

describe("fledRoom: removed (machine-made)", () => {
  it("a Fled Room leaves the floor: not under the Floor deck, not on the Rooms pile", () => {
    const before = facing({ fledRoom: "removed" });
    const { state, events } = play(before, [END]);
    expect(state.floorDeck).toEqual(before.floorDeck);
    expect(state.cleared).toEqual([]);
    expect(state.roomSupply).toContain(before.activeRoom);
    expect(events.some((e) => e.type === "FLED_OUT_OF_FLOOR")).toBe(true);
    expect(events.some((e) => e.type === "FLED_TO_BOTTOM")).toBe(false);
  });

  it("a Fled Stairwell still goes to the bottom", () => {
    const before = facing({ fledRoom: "removed" }, { activeRoom: labStairwell({ oomph: 99 }) });
    const { state } = play(before, [END]);
    expect(state.floorDeck.at(-1)).toEqual(before.activeRoom);
  });

  it("a Relentless room still goes on top", () => {
    const before = facing({ fledRoom: "removed" }, { activeRoom: labRoom({ oomph: 99, keywords: ["Relentless"] }) });
    const { state } = play(before, [END]);
    expect(state.floorDeck[0]).toEqual(before.activeRoom);
  });

  it("the Flee line is still paid", () => {
    const before = facing(
      { fledRoom: "removed" },
      { activeRoom: labRoom({ oomph: 99, flee: [{ type: "ExhaustFromDeck", who: "both", amount: 1 }] }) },
    );
    const ended = play(before, [END]);
    const total = (s: GameState) => s.Red.exhaust.length + s.Gray.exhaust.length;
    let s = ended.state;
    for (let i = 0; i < 4 && s.pending?.kind === "ChooseExhaust"; i++) s = must(s, { type: "EXHAUST_CARD", cardId: null }).state;
    expect(total(s)).toBe(2);
  });
});

describe("badStuffPays: allowed (machine-made)", () => {
  const setup = (rules: Partial<RuleOptions>) => {
    const dear = standIn({ cost: 1, oomph: 3, scramble: 0 });
    const stuck = bad();
    const state = lab(rules, { activeRoom: labRoom(), Red: player({ hand: [dear, stuck], deck: cards(3) }) });
    return { dear, stuck, state };
  };

  it("under the rulebook Bad Stuff cannot pay", () => {
    const { dear, stuck, state } = setup({});
    expect(payOptions(state, "Red", dear.id)).toEqual([]);
    expect(validate(state, { type: "PLAY_CARD", character: "Red", cardId: dear.id, payWith: [stuck.id] })).not.toBeNull();
  });

  it("allowed, it pays like any card and goes to the discard pile", () => {
    const { dear, stuck, state } = setup({ badStuffPays: "allowed" });
    expect(payOptions(state, "Red", dear.id)).toEqual([stuck]);
    const command: Command = { type: "PLAY_CARD", character: "Red", cardId: dear.id, payWith: [stuck.id] };
    expect(validate(state, command)).toBeNull();
    const after = must(state, command).state;
    expect(after.Red.discard).toEqual([stuck]);
    expect(after.scrapyard).toEqual([]);
  });
});
