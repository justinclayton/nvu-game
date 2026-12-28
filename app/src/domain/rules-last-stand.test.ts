/* The archive's last stand as a switch (design/old/initial-design-archive/
 * issues/17-last-stand.md, in its final amended form), with one test per
 * reading of each gap in mapping it onto today's piles (rules.ts).
 */

import { describe, expect, it } from "vitest";
import { cards, lab, labRoom, labStairwell } from "./__fixtures__/switches";
import { must, play, player, standIn } from "./__fixtures__/rig";
import { execute, validate } from "./engine";
import { costOf, inLastStand } from "./queries";
import type { RuleOptions } from "./rules";
import type { Card, Command, GameState } from "./types";

const ON: Partial<RuleOptions> = { lastStand: "deckAndDiscardEmpty" };
const PILE: Partial<RuleOptions> = { lastStand: "deckEmpty" };
const END: Command = { type: "END_PLAY" };

const costly = (): Card => standIn({ cost: 2, oomph: 3, scramble: 0 });
const playFree = (c: "Red" | "Gray", card: Card): Command => ({
  type: "PLAY_CARD",
  character: c,
  cardId: card.id,
  payWith: [],
});

/** Red has no deck and no discard pile and holds `hand`; Gray is healthy. The room asks for Oomph 3. */
function redOut(rules: Partial<RuleOptions>, hand: readonly Card[], over: Partial<GameState> = {}): GameState {
  return lab(rules, {
    activeRoom: labRoom(),
    floorDeck: [labRoom(), labRoom()],
    simplified: true,
    Red: player({ hand }),
    Gray: player({ deck: cards(10), hand: cards(2) }),
    ...over,
  });
}

describe("lastStand: off (today)", () => {
  it("an empty deck and discard pile changes nothing about what a card costs", () => {
    const card = costly();
    const state = redOut({}, [card, ...cards(2)]);
    expect(inLastStand(state, "Red")).toBe(false);
    expect(costOf(state, "Red", card)).toBe(2);
  });

  it("Fleeing with no deck is an ordinary Flee", () => {
    const { state } = play(redOut({}, cards(2)), [END]);
    expect(state.phase).toBe("Turn Start");
    expect(state.Red.down).toBe(false);
  });
});

describe("gap: what 'deck is empty' means today (lastStand)", () => {
  const withDiscard = (rules: Partial<RuleOptions>) =>
    redOut(rules, cards(2), { Red: player({ hand: cards(2), discard: cards(3) }) });

  it("deckAndDiscardEmpty: last stand while there is nothing left to draw", () => {
    expect(inLastStand(redOut(ON, cards(2)), "Red")).toBe(true);
    expect(inLastStand(withDiscard(ON), "Red")).toBe(false);
    expect(inLastStand(redOut(ON, cards(2)), "Gray")).toBe(false);
  });

  it("deckEmpty: last stand while the deck pile is empty, whatever the discard pile holds", () => {
    expect(inLastStand(redOut(PILE, cards(2)), "Red")).toBe(true);
    expect(inLastStand(withDiscard(PILE), "Red")).toBe(true);
  });

  it("deckEmpty: a draw that reshuffles the discard pile ends it", () => {
    const state = lab(PILE, {
      phase: "Turn Start",
      turn: 0,
      simplified: true,
      floorDeck: [labRoom()],
      Red: player({ hand: cards(2), discard: cards(6) }),
      Gray: player({ deck: cards(10) }),
    });
    expect(inLastStand(state, "Red")).toBe(true);
    const { state: after, events } = must(state, { type: "FLIP_ROOM" });
    expect(after.Red.deck).toHaveLength(3);
    expect(inLastStand(after, "Red")).toBe(false);
    expect(events.at(-1)).toEqual({ type: "LAST_STAND_ENDED", character: "Red" });
  });

  it("a Down character is not in last stand", () => {
    const state = redOut(ON, [], { Red: player({ down: true }) });
    expect(inLastStand(state, "Red")).toBe(false);
  });
});

describe("in last stand", () => {
  it("is announced when the deck runs out", () => {
    const state = lab(ON, {
      phase: "Turn Start",
      turn: 0,
      simplified: true,
      floorDeck: [labRoom()],
      Red: player({ deck: cards(3) }),
      Gray: player({ deck: cards(10) }),
    });
    const { state: after, events } = must(state, { type: "FLIP_ROOM" });
    expect(after.Red.hand).toHaveLength(3);
    expect(inLastStand(after, "Red")).toBe(true);
    expect(events.at(-1)).toEqual({ type: "LAST_STAND_BEGAN", character: "Red" });
  });

  it("every card in that character's hand is played at no cost", () => {
    const card = costly();
    const state = redOut(ON, [card, ...cards(2)]);
    expect(costOf(state, "Red", card)).toBe(0);
    const after = must(state, playFree("Red", card)).state;
    expect(after.Red.hand).toHaveLength(2);
    expect(after.Red.discard).toEqual([]);
    expect(after.playZone.map((p) => p.card)).toEqual([card]);
  });

  it("their partner pays costs normally", () => {
    const card = costly();
    const state = redOut(ON, cards(2), { Gray: player({ deck: cards(10), hand: [card, ...cards(2)] }) });
    expect(costOf(state, "Gray", card)).toBe(2);
    expect(validate(state, playFree("Gray", card))?.code).toBe("WrongPayment");
  });

  it("a free play does not use up a one-shot free play", () => {
    const card = costly();
    const state = redOut(ON, [card]);
    const armed = { ...state, thisTurn: { ...state.thisTurn, freePlays: 1 } };
    expect(must(armed, playFree("Red", card)).state.thisTurn.freePlays).toBe(1);
  });

  it("lasts as long as the deck is empty: the cards are still free next turn", () => {
    const card = costly();
    const start = redOut(ON, [card, ...cards(1)]);
    const played = must(start, playFree("Red", start.Red.hand[1] as Card)).state;
    const next = clear(played, []);
    // Red's one played card was the whole exit cost, so the deck is still empty.
    expect(next.Red.deck).toEqual([]);
    const flipped = must(next, { type: "FLIP_ROOM" }).state;
    const inPlay = flipped.pending ? must(flipped, firstRoom(flipped)).state : flipped;
    expect(inLastStand(inPlay, "Red")).toBe(true);
    expect(costOf(inPlay, "Red", card)).toBe(0);
  });
});

/** End the Play phase and answer the last stand's exit-cost question with `cost`, if it is asked. */
function clear(state: GameState, cost: readonly Card[]): GameState {
  const ended = must(state, END).state;
  if (ended.pending?.kind !== "ChooseCards" || !ended.pending.lastStandExit) return ended;
  return must(ended, { type: "CHOOSE_CARDS", cardIds: cost.map((c) => c.id) }).state;
}

function firstRoom(state: GameState): Command {
  if (state.pending?.kind !== "ChooseRoom") throw new Error("no rooms revealed");
  const room = state.pending.options[0];
  if (!room) throw new Error("no rooms revealed");
  return { type: "CHOOSE_ROOM", roomId: room.id, bottom: [] };
}

describe("Fleeing in last stand", () => {
  it("puts that character Down, which loses the run under today's Down", () => {
    const { state, events } = play(redOut(ON, cards(2)), [END]);
    expect(state.Red.down).toBe(true);
    expect(state.outcome).toBe("Defeat");
    expect(events.find((e) => e.type === "WENT_DOWN")).toMatchObject({
      character: "Red",
      cause: "Fled while in last stand",
    });
  });

  it("with both in last stand under today's Down, the run is lost once", () => {
    const { state, events } = play(redOut(ON, cards(2), { Gray: player({ hand: cards(1) }) }), [END]);
    expect(state.outcome).toBe("Defeat");
    expect(events.filter((e) => e.type === "GAME_OVER")).toHaveLength(1);
    expect(events.filter((e) => e.type === "WENT_DOWN")).toHaveLength(1);
  });

  it("leaves a partner who is not in last stand standing", () => {
    const { state } = play(redOut({ ...ON, down: "outForFloor" }, cards(2)), [END]);
    expect(state.Red.down).toBe(true);
    expect(state.Gray.down).toBe(false);
  });

  it("a Stairwell that cannot be Fled and is held is not a Flee", () => {
    const rules = { ...ON, stairwellFlee: "forbidden" as const, stairwellStand: "stay" as const };
    const { state } = play(redOut(rules, cards(2), { activeRoom: labStairwell() }), [END]);
    expect(state.Red.down).toBe(false);
    expect(state.heldRoom).not.toBeNull();
  });
});

describe("surviving: the room is Cleared", () => {
  /** Red plays every card in hand for free; Gray plays one. */
  function allIn(rules: Partial<RuleOptions>, redHand: readonly Card[], keep = 0, over: Partial<GameState> = {}): GameState {
    let s = redOut(rules, redHand, over);
    for (const card of redHand.slice(keep)) s = must(s, playFree("Red", card)).state;
    const grays = s.Gray.hand[0];
    if (grays) s = must(s, playFree("Gray", grays)).state;
    return s;
  }

  it("asks which cards are the exit cost, Exhausts them, and shuffles the rest of the play zone into the deck", () => {
    const hand = cards(4);
    const ended = must(allIn(ON, hand), END);
    const pending = ended.state.pending;
    expect(pending?.kind).toBe("ChooseCards");
    if (pending?.kind !== "ChooseCards") return;
    expect(pending.lastStandExit).toEqual({ character: "Red" });
    expect(pending.count).toBe(2);
    expect(pending.options).toEqual(hand);

    const cost = [hand[0], hand[3]] as Card[];
    const { state, events } = must(ended.state, { type: "CHOOSE_CARDS", cardIds: cost.map((c) => c.id) });
    expect(state.Red.exhaust).toEqual(cost);
    expect([...state.Red.deck].sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      [hand[1], hand[2]].sort((a, b) => (a as Card).id.localeCompare((b as Card).id)),
    );
    expect(state.Red.discard).toEqual([]);
    expect(state.Red.down).toBe(false);
    expect(state.phase).toBe("Turn Start");
    expect(events.find((e) => e.type === "LAST_STAND_SURVIVED")).toMatchObject({ character: "Red", exhausted: cost });
    // Gray's card is discarded as at any Cleanup.
    expect(state.Gray.discard).toHaveLength(1);
    expect(inLastStand(state, "Red")).toBe(false);
  });

  it("refuses an answer that is not exactly the exit cost", () => {
    const hand = cards(4);
    const ended = must(allIn(ON, hand), END).state;
    const one = execute(ended, { type: "CHOOSE_CARDS", cardIds: [(hand[0] as Card).id] });
    expect(one.ok).toBe(false);
  });

  it("is never unpayable: with no more cards than the cost, all of them go and nothing is asked", () => {
    const hand = cards(2);
    const { state } = must(allIn(ON, hand), END);
    expect(state.pending).toBeNull();
    expect(state.Red.exhaust).toEqual(hand);
    expect(state.Red.deck).toEqual([]);
    expect(state.Red.down).toBe(false);
  });

  it("lastStandExitCost: the number of cards the exit costs", () => {
    const free = must(allIn({ ...ON, lastStandExitCost: 0 }, cards(3)), END).state;
    expect(free.pending).toBeNull();
    expect(free.Red.deck).toHaveLength(3);
    expect(free.Red.exhaust).toEqual([]);

    const one = must(allIn({ ...ON, lastStandExitCost: 1 }, cards(3)), END).state;
    expect(one.pending?.kind === "ChooseCards" && one.pending.count).toBe(1);
  });

  it("Stuff in the play zone shuffles back like any other card", () => {
    const stuff = standIn({ kind: "good_stuff", cost: 0, oomph: 3, scramble: 0 });
    const hand = [stuff, ...cards(2)];
    const state = clear(allIn(ON, hand), hand.slice(1));
    expect(state.Red.deck).toEqual([stuff]);
  });

  it("shuffles back in a Draining room too: the cards that would have been Exhausted", () => {
    const hand = cards(3);
    const state = clear(allIn(ON, hand, 0, { activeRoom: labRoom({ keywords: ["Draining"] }) }), hand.slice(0, 2));
    expect(state.Red.deck).toEqual([hand[2]]);
    expect(state.Red.exhaust).toEqual(hand.slice(0, 2));
    // Gray's played card is Exhausted by the room as printed.
    expect(state.Gray.exhaust).toHaveLength(1);
  });

  describe("gap: which cards 'would have been exhausted' (lastStandReturns)", () => {
    it("playZone: the hand is held and stays in hand", () => {
      const hand = cards(4);
      const ended = must(allIn(ON, hand, 1), END).state;
      expect(ended.pending?.kind === "ChooseCards" && ended.pending.options).toEqual(hand.slice(1));
      const state = must(ended, { type: "CHOOSE_CARDS", cardIds: hand.slice(1, 3).map((c) => c.id) }).state;
      expect(state.Red.hand).toEqual([hand[0]]);
      expect(state.Red.deck).toEqual([hand[3]]);
    });

    it("handAndPlayZone: the hand shuffles back with the play zone", () => {
      const hand = cards(4);
      const ended = must(allIn({ ...ON, lastStandReturns: "handAndPlayZone" }, hand, 1), END).state;
      expect(ended.pending?.kind === "ChooseCards" && ended.pending.options).toEqual(hand);
      const state = must(ended, { type: "CHOOSE_CARDS", cardIds: hand.slice(1, 3).map((c) => c.id) }).state;
      expect(state.Red.hand).toEqual([]);
      expect(state.Red.deck).toHaveLength(2);
      expect(state.Red.exhaust).toEqual(hand.slice(1, 3));
    });
  });

  it("both characters in last stand each pay their own exit", () => {
    const red = cards(3);
    const gray = cards(3);
    let s = redOut(ON, red, { Gray: player({ hand: gray }) });
    for (const card of red) s = must(s, playFree("Red", card)).state;
    for (const card of gray) s = must(s, playFree("Gray", card)).state;
    const first = must(s, END).state;
    expect(first.pending?.kind === "ChooseCards" && first.pending.lastStandExit?.character).toBe("Red");
    const second = must(first, { type: "CHOOSE_CARDS", cardIds: red.slice(0, 2).map((c) => c.id) }).state;
    expect(second.pending?.kind === "ChooseCards" && second.pending.lastStandExit?.character).toBe("Gray");
    const done = must(second, { type: "CHOOSE_CARDS", cardIds: gray.slice(0, 2).map((c) => c.id) }).state;
    expect(done.phase).toBe("Turn Start");
    expect(done.Red.deck).toHaveLength(1);
    expect(done.Gray.deck).toHaveLength(1);
  });
});

describe("gap: an Exhaust while in last stand (lastStandExhaust)", () => {
  const heavy = (rules: Partial<RuleOptions>, over: Partial<GameState> = {}) =>
    redOut(rules, cards(3), { activeRoom: labRoom({ keywords: ["Heavy"] }), ...over });
  const playFirst = (state: GameState) => play(state, [playFree("Red", state.Red.hand[0] as Card)]);

  it("down: anything that would Exhaust a card puts the character Down, cards in hand or not", () => {
    const { state, events } = playFirst(heavy(ON));
    expect(state.Red.down).toBe(true);
    expect(state.outcome).toBe("Defeat");
    expect(events.find((e) => e.type === "WENT_DOWN")).toMatchObject({ cause: "Heavy: Exhausted in last stand" });
  });

  it("down: a bare Exhaust X from a Flee line that lands in last stand does the same", () => {
    const punishing = labRoom({ oomph: 0, effects: [{ type: "ExhaustFromDeck", who: "Red", amount: 1 }] });
    const { state } = play(redOut({ ...ON, down: "outForFloor" }, cards(3), { activeRoom: punishing }), [END]);
    expect(state.Red.down).toBe(true);
    expect(state.Red.exhaust).toEqual([]);
  });

  it("asToday: today's Exhaust rules stand, and the card comes from hand", () => {
    const { state } = playFirst(heavy({ ...ON, lastStandExhaust: "asToday" }));
    expect(state.Red.down).toBe(false);
    expect(state.Red.exhaust).toHaveLength(1);
    expect(state.Red.hand).toHaveLength(1);
  });

  it("deckEmpty + down: the discard pile is not reshuffled to save them", () => {
    const { state } = playFirst(heavy(PILE, { Red: player({ hand: cards(3), discard: cards(4) }) }));
    expect(state.Red.down).toBe(true);
    expect(state.Red.exhaust).toEqual([]);
  });

  it("deckEmpty + asToday: the discard pile reshuffles and the Exhaust comes off the new deck", () => {
    const state = playFirst(
      heavy({ ...PILE, lastStandExhaust: "asToday" }, { Red: player({ hand: cards(3), discard: cards(4) }) }),
    ).state;
    expect(state.Red.down).toBe(false);
    expect(state.Red.exhaust).toHaveLength(1);
    expect(state.Red.deck).toHaveLength(3);
  });

  it("a character Exhausted Down during Outcome does not also survive", () => {
    // Unstable takes its Exhaust at Outcome even on a Clear.
    const room = labRoom({ keywords: ["Unstable"] });
    const hand = cards(3);
    let s = redOut({ ...ON, down: "outForFloor" }, hand, { activeRoom: room });
    for (const card of hand) s = must(s, playFree("Red", card)).state;
    const { state, events } = play(s, [END]);
    expect(state.Red.down).toBe(true);
    expect(events.some((e) => e.type === "LAST_STAND_SURVIVED")).toBe(false);
    expect(state.Red.discard).toHaveLength(3);
  });
});
