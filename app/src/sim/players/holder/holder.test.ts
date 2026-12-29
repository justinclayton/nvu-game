import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { execute, validate } from "@domain/engine";
import { metThresholds, statPool } from "@domain/queries";
import { shuffle } from "@domain/rng";
import { createInitialState, mintCard } from "@domain/setup";
import type { Card, Command, GameState, Room } from "@domain/types";
import { legalCommands } from "../../moves";
import { policySeed } from "../../rng";
import { simulate } from "../../run";
import { visibleKey } from "../strong/determinize";
import { WorthTable } from "../strong/values";
import { HolderModel } from "./model";
import { createHolderPlayer } from "./player";

/** Whole runs are played here; the machine may be busy. */
const SLOW = 120_000;

const FAST = { turn: 50, ahead: 25, aheadWorlds: 1, gateWorlds: 2 } as const;

/** The rule every probe rule set shares: a Flee discards the hand. */
const HAND_RULE = { fleeHand: "discarded", badStuffPoolEmpty: "exhaust1" } as const;

/** The states a short run passes through where the player has a real choice. */
function decisionStates(seed: number, limit: number): GameState[] {
  const out: GameState[] = [];
  simulate(seed, createHolderPlayer({ budget: FAST }), CARD_CONTENT, {
    maxCommands: limit,
    rules: HAND_RULE,
    onStep(before) {
      if (legalCommands(before).length > 1) out.push(before);
    },
  });
  return out;
}

/** The same table with every face-down pile in another order and another engine seed. */
function reshuffled(state: GameState, salt: number): GameState {
  const faceUp = new Set<string>();
  const walk = (value: unknown): void => {
    if (value === null || typeof value !== "object") return;
    if (Array.isArray(value)) return value.forEach(walk);
    const record = value as Record<string, unknown>;
    if (typeof record["id"] === "string") faceUp.add(record["id"]);
    Object.values(record).forEach(walk);
  };
  walk(state.pending);
  walk(state.thisTurn.questions);
  walk(state.unfinishedPlay);
  let seed = salt;
  const mix = <T extends { readonly id: string }>(items: readonly T[]): T[] => {
    const hidden = items.filter((x) => !faceUp.has(x.id));
    const [mixed, next] = shuffle(hidden, seed);
    seed = next;
    let at = 0;
    return items.map((x) => (faceUp.has(x.id) ? x : (mixed[at++] as T)));
  };
  return {
    ...state,
    seed: salt * 31 + 7,
    floorDeck: mix(state.floorDeck),
    Red: { ...state.Red, deck: mix(state.Red.deck) },
    Gray: { ...state.Gray, deck: mix(state.Gray.deck) },
    pools: {
      Red: mix(state.pools.Red),
      Gray: mix(state.pools.Gray),
      goodStuff: mix(state.pools.goodStuff),
      badStuff: mix(state.pools.badStuff),
    },
  };
}

function stuff(name: string, copy: number): Card {
  const face = CARD_CONTENT.cards.find((c) => c.name === name);
  if (!face) throw new Error(`no card named ${name}`);
  return mintCard(face, copy);
}

/** A Play phase in a room that asks `oomph`, with `extra` added to Red's hand. */
function inRoom(seed: number, oomph: number, extra: readonly Card[]): GameState {
  let [state] = createInitialState(seed, CARD_CONTENT, { rules: HAND_RULE });
  for (let i = 0; i < 4 && state.phase !== "Play"; i++) {
    const command = legalCommands(state)[0];
    if (!command) throw new Error("nothing legal");
    const r = execute(state, command);
    if (!r.ok) throw new Error(r.reason.message);
    state = r.state;
  }
  const room = state.activeRoom;
  if (!room) throw new Error("no room");
  const plain: Room = {
    ...room,
    keywords: [],
    text: "",
    challenges: [
      {
        thresholds: [
          { requires: { oomph, scramble: 0 }, outcome: "Clear.", clears: true, fleeFree: false, ascends: false, effects: [] },
        ],
      },
    ],
  };
  return { ...state, activeRoom: plain, Red: { ...state.Red, hand: [...state.Red.hand, ...extra] } };
}

describe("the holder", () => {
  it("plays a run to its end with commands the engine accepts", () => {
    const run = simulate(10_101, createHolderPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 5000 });
    expect(run.rejection).toBeNull();
    expect(run.stopped).toBe("GameOver");
    expect(run.floor).toBeGreaterThanOrEqual(2);
  }, SLOW);

  it("plays a run to its end when a Flee discards the hand", () => {
    const run = simulate(10_102, createHolderPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 5000, rules: HAND_RULE });
    expect(run.rejection).toBeNull();
    expect(run.stopped).toBe("GameOver");
    expect(run.floor).toBeGreaterThanOrEqual(2);
  }, SLOW);

  it("is deterministic: the same seed plays the same commands", () => {
    const a = simulate(10_103, createHolderPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 150 });
    const b = simulate(10_103, createHolderPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 150 });
    expect(b.commands).toEqual(a.commands);
  }, SLOW);

  it("chooses the same command whatever order the face-down piles lie in", () => {
    const states = decisionStates(10_104, 260).filter((_, i) => i % 3 === 0);
    expect(states.length).toBeGreaterThan(20);
    const kinds = new Set<string>();
    let compared = 0;
    for (const state of states) {
      const legal = legalCommands(state);
      const rng = policySeed(4242);
      const [chosen] = createHolderPlayer({ budget: FAST }).choose(state, legal, rng);
      kinds.add(`${state.phase}/${state.pending?.kind ?? "-"}`);
      for (const salt of [1, 99]) {
        const other = reshuffled(state, salt);
        expect(visibleKey(other)).toBe(visibleKey(state));
        const [again] = createHolderPlayer({ budget: FAST }).choose(other, legalCommands(other), rng);
        expect(again).toEqual(chosen);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(40);
    // Rooms, plays and rewards are all among the choices checked.
    expect(kinds.has("Play/-")).toBe(true);
    expect(kinds.has("Turn Start/ChooseRoom")).toBe(true);
    expect(kinds.has("Outcome/TakeReward")).toBe(true);
  }, SLOW);

  it("values the same table the same whatever order the face-down piles lie in", () => {
    const model = new HolderModel(new WorthTable());
    for (const state of decisionStates(10_105, 120).filter((_, i) => i % 5 === 0)) {
      expect(model.value(reshuffled(state, 7))).toBeCloseTo(model.value(state), 9);
    }
  }, SLOW);

  it("keeps a card that gives a stat for being held when the room can be Cleared without playing it", () => {
    const glove = stuff("Power Glove", 91);
    const state = inRoom(10_106, 3, [glove]);
    // The glove alone meets the line: nothing needs to be played.
    expect(statPool(state).oomph).toBe(3);
    expect(metThresholds(state).some((t) => t.clears)).toBe(true);
    let s = state;
    let rng = policySeed(1);
    const policy = createHolderPlayer({ budget: FAST });
    for (let i = 0; i < 12 && s.phase === "Play"; i++) {
      const [command, next] = policy.choose(s, legalCommands(s), rng);
      rng = next;
      if (command.type === "PLAY_CARD") {
        expect(command.cardId).not.toBe(glove.id);
        expect(command.payWith).not.toContain(glove.id);
      }
      const r = execute(s, command);
      if (!r.ok) throw new Error(r.reason.message);
      s = r.state;
    }
    expect(s.cleared.length).toBe(state.cleared.length + 1);
    expect(s.Red.hand.some((c) => c.id === glove.id)).toBe(true);
  }, SLOW);

  it("counts what stands in hand: a held glove is worth more in hand than in the discard pile", () => {
    const glove = stuff("Power Glove", 92);
    const [start] = createInitialState(10_107, CARD_CONTENT);
    const model = new HolderModel(new WorthTable());
    const inHand: GameState = { ...start, Red: { ...start.Red, hand: [...start.Red.hand, glove] } };
    const inDiscard: GameState = { ...start, Red: { ...start.Red, discard: [...start.Red.discard, glove] } };
    expect(model.holds(start, glove)).toBe(true);
    expect(model.value(inHand)).toBeGreaterThan(model.value(inDiscard));
    expect(model.value(inDiscard)).toBeGreaterThan(model.value(start));
  });

  it("answers from the legal list even when the list holds a command it has never seen", () => {
    const [start] = createInitialState(10_108, CARD_CONTENT);
    const unknown = { type: "DO_SOMETHING_NEW", amount: 3 } as unknown as Command;
    const legal = [unknown, ...legalCommands(start)];
    const [chosen] = createHolderPlayer({ budget: FAST }).choose(start, legal, policySeed(1));
    expect(validate(start, chosen)).toBeNull();
  });

  it("keeps playing under switched rules: a chosen Stairwell, no Flee from it, Down for the floor", () => {
    const rules = {
      stairwell: "chosen",
      stairwellFlee: "forbidden",
      stairwellStand: "payFleeAndStay",
      down: "outForFloor",
      lastStand: "deckAndDiscardEmpty",
      badStuffPoolEmpty: "exhaust1",
    } as const;
    const run = simulate(10_109, createHolderPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 5000, rules });
    expect(run.rejection).toBeNull();
    expect(run.stopped).toBe("GameOver");
    expect(run.commands.some((c) => c.type === "GO_TO_STAIRWELL")).toBe(true);
  }, SLOW);
});
