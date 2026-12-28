/* The rules-options object: `DEFAULT_RULES` is today's game, and each knob
 * moves the one number it names. The switches have their own files:
 * rules-stairwell.test.ts, rules-last-stand.test.ts, rules-down.test.ts,
 * rules-bad-stuff.test.ts; whole runs are in sim/rules-default.test.ts and the
 * random-play sweep in sim/rules-fuzz.test.ts.
 */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "../content";
import { cards, hands, lab, labRoom } from "./__fixtures__/switches";
import { play, rig } from "./__fixtures__/rig";
import { capReached, drawTargetFor } from "./queries";
import {
  DEFAULT_RULES,
  isDefaultRules,
  nonDefaultRules,
  resolveRules,
  type RuleOptions,
  RULE_KEYS,
  RULE_VALUES,
  UnknownRuleError,
} from "./rules";
import { createInitialState } from "./setup";

describe("DEFAULT_RULES is the rulebook", () => {
  it("is what a run gets when it names no rules", () => {
    const [bare] = createInitialState(7, CARD_CONTENT);
    const [empty] = createInitialState(7, CARD_CONTENT, { rules: {} });
    const [explicit] = createInitialState(7, CARD_CONTENT, { rules: DEFAULT_RULES });
    expect(bare.rules).toEqual(DEFAULT_RULES);
    expect(empty).toEqual(bare);
    expect(explicit).toEqual(bare);
  });

  it("states the rulebook's numbers", () => {
    expect(DEFAULT_RULES).toMatchObject({
      roomsRevealed: 3,
      handSize: 5,
      dimHandSize: 4,
      levelUpReveal: 3,
      goodStuffReveal: 3,
      capLimit: 3,
      unstableExhaust: 2,
      heavyExhaust: 1,
    });
  });

  it("has every switch at today's behaviour", () => {
    expect(DEFAULT_RULES).toMatchObject({
      stairwell: "shuffled",
      stairwellFlee: "allowed",
      lastStand: "off",
      down: "runLost",
      badStuffPoolEmpty: "nothing",
      fleeHand: "kept",
      fledRoom: "bottom",
      badStuffPays: "never",
    });
  });
});

describe("resolveRules", () => {
  it("lays the named options over the defaults", () => {
    const rules = resolveRules({ handSize: 6, down: "outForFloor" });
    expect(rules).toEqual({ ...DEFAULT_RULES, handSize: 6, down: "outForFloor" });
    expect(isDefaultRules(rules)).toBe(false);
    expect(nonDefaultRules(rules)).toEqual({ handSize: 6, down: "outForFloor" });
  });

  it("records nothing for the rulebook's own rules", () => {
    expect(nonDefaultRules(resolveRules())).toEqual({});
    expect(isDefaultRules(resolveRules({ handSize: 5 }))).toBe(true);
  });

  it("refuses an option or a value that does not exist", () => {
    expect(() => resolveRules({ handSize: 0 })).toThrow(UnknownRuleError);
    expect(() => resolveRules({ handSize: 2.5 })).toThrow(UnknownRuleError);
    expect(() => resolveRules({ down: "revived" as never })).toThrow(UnknownRuleError);
    expect(() => resolveRules({ gravity: "off" } as never)).toThrow(UnknownRuleError);
  });

  it("accepts every value it lists", () => {
    for (const key of RULE_KEYS) {
      const allowed = RULE_VALUES[key];
      const values: readonly unknown[] = Array.isArray(allowed) ? allowed : [(allowed as { min: number }).min, 9];
      for (const value of values) {
        expect(resolveRules({ [key]: value })[key]).toBe(value);
      }
    }
  });

  it("is plain JSON", () => {
    const rules = resolveRules({ stairwell: "chosen", lastStandExitCost: 1 });
    expect(JSON.parse(JSON.stringify(rules))).toEqual(rules);
  });
});

describe("the numeric knobs", () => {
  const withRules = (seed: number, rules: Partial<RuleOptions>) =>
    createInitialState(seed, CARD_CONTENT, { rules })[0];

  it("roomsRevealed: that many rooms are turned up", () => {
    for (const n of [2, 3, 4]) {
      const { state } = play(withRules(10010, { roomsRevealed: n }), [{ type: "FLIP_ROOM" }]);
      expect(state.pending?.kind).toBe("ChooseRoom");
      if (state.pending?.kind === "ChooseRoom") expect(state.pending.options).toHaveLength(n);
    }
  });

  it("roomsRevealed 1: the top room is entered with nothing to choose", () => {
    const { state } = play(withRules(10010, { roomsRevealed: 1 }), [{ type: "FLIP_ROOM" }]);
    expect(state.pending?.kind).not.toBe("ChooseRoom");
    expect(state.phase).toBe("Play");
  });

  it("handSize: both players draw up to it", () => {
    for (const n of [4, 5, 7]) {
      const start = withRules(10011, { handSize: n, roomsRevealed: 1 });
      const plain = start.floorDeck.findIndex((r) => r.keywords.length === 0);
      const top = start.floorDeck[plain];
      if (!top) throw new Error("no plain room");
      const state = play({ ...start, floorDeck: [top, ...start.floorDeck.filter((r) => r !== top)] }, [
        { type: "FLIP_ROOM" },
      ]).state;
      expect(state.Red.hand).toHaveLength(n);
      expect(state.Gray.hand).toHaveLength(n);
    }
  });

  it("dimHandSize: the draw target under a Dim room", () => {
    const dim = labRoom({ keywords: ["Dim"] });
    expect(drawTargetFor(rig({ activeRoom: dim }))).toBe(4);
    expect(drawTargetFor(lab({ dimHandSize: 3 }, { activeRoom: dim }))).toBe(3);
    expect(drawTargetFor(lab({ dimHandSize: 3 }, { activeRoom: labRoom() }))).toBe(5);
  });

  it("capLimit: how many cards a Cap room lets into the play zone", () => {
    const cap = labRoom({ keywords: ["Cap"] });
    const two = cards(2).map((card) => ({ owner: "Red" as const, card }));
    expect(capReached(rig({ activeRoom: cap, playZone: two }))).toBe(false);
    expect(capReached(lab({ capLimit: 2 }, { activeRoom: cap, playZone: two }))).toBe(true);
  });

  it("heavyExhaust: what each play costs off the deck in a Heavy room", () => {
    for (const n of [0, 1, 2]) {
      const [card] = cards(1);
      if (!card) throw new Error("no card");
      const state = lab(
        { heavyExhaust: n },
        { activeRoom: labRoom({ keywords: ["Heavy"] }), ...hands({ deck: cards(3), hand: [card] }, {}) },
      );
      const after = play(state, [{ type: "PLAY_CARD", character: "Red", cardId: card.id, payWith: [] }]).state;
      expect(after.Red.exhaust).toHaveLength(n);
    }
  });

  it("unstableExhaust: what an Unstable room takes from each player", () => {
    for (const n of [1, 2, 3]) {
      const state = lab(
        { unstableExhaust: n },
        {
          activeRoom: labRoom({ keywords: ["Unstable"] }),
          Red: hands({ deck: cards(5) }).Red,
          Gray: hands({ deck: cards(5) }).Gray,
          floorDeck: [labRoom()],
        },
      );
      const after = play(state, [{ type: "END_PLAY" }]).state;
      expect(after.Red.exhaust).toHaveLength(n);
      expect(after.Gray.exhaust).toHaveLength(n);
    }
  });

  it("levelUpReveal and goodStuffReveal: how many cards each reveal turns up", () => {
    const paying = labRoom({
      oomph: 0,
      effects: [
        { type: "LevelUp", who: "Red" },
        { type: "TakeGoodStuff", who: "Red", count: 1 },
      ],
    });
    const state = lab(
      { levelUpReveal: 2, goodStuffReveal: 4 },
      { activeRoom: paying, floorDeck: [labRoom()], ...hands({ deck: cards(5) }) },
    );
    const revealed = play(state, [{ type: "END_PLAY" }]);
    expect(revealed.state.pending?.kind).toBe("TakeReward");
    if (revealed.state.pending?.kind === "TakeReward") expect(revealed.state.pending.cards).toHaveLength(2);
    let s = play(revealed.state, [{ type: "TAKE_REWARD", cardId: null }]).state;
    if (s.pending?.kind === "OrderCards") {
      s = play(s, [{ type: "ORDER_CARDS", cardIds: s.pending.cards.map((c) => c.id) }]).state;
    }
    expect(s.pending?.kind).toBe("ChooseGoodStuff");
    if (s.pending?.kind === "ChooseGoodStuff") expect(s.pending.options).toHaveLength(4);
  });
});
