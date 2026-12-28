import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { execute, validate } from "@domain/engine";
import { shuffle } from "@domain/rng";
import { createInitialState } from "@domain/setup";
import type { Command, GameState } from "@domain/types";
import { legalCommands } from "../../moves";
import { policySeed } from "../../rng";
import { simulate } from "../../run";
import { determinize, visibleKey } from "./determinize";
import { createStrongPlayer } from "./player";
import { distinct } from "./search";

/** Whole runs are played here; the machine may be busy. */
const SLOW = 60_000;

const FAST = { turn: 120, ahead: 50, worlds: 1, aheadWorlds: 1, gateWorlds: 1 } as const;

/** The states a short run passes through where the player has a real choice. */
function decisionStates(seed: number, limit: number): GameState[] {
  const out: GameState[] = [];
  simulate(seed, createStrongPlayer({ budget: FAST }), CARD_CONTENT, {
    maxCommands: limit,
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

describe("the strong player", () => {
  it("plays a run to its end with commands the engine accepts", () => {
    const run = simulate(10_001, createStrongPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 3000 });
    expect(run.stopped).toBe("GameOver");
    expect(run.rejection).toBeNull();
    expect(run.floor).toBeGreaterThanOrEqual(2);
  }, SLOW);

  it("is deterministic: the same seed plays the same commands", () => {
    const a = simulate(10_002, createStrongPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 150 });
    const b = simulate(10_002, createStrongPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 150 });
    expect(b.commands).toEqual(a.commands);
  });

  it("reads several worlds a decision, more at a way up, and still plays the same run twice", () => {
    const wide = { turn: 60, ahead: 30, worlds: 2, aheadWorlds: 2, gateWorlds: 2 } as const;
    const a = simulate(10_004, createStrongPlayer({ budget: wide }), CARD_CONTENT, { maxCommands: 400 });
    const b = simulate(10_004, createStrongPlayer({ budget: wide }), CARD_CONTENT, { maxCommands: 400 });
    expect(a.rejection).toBeNull();
    expect(b.commands).toEqual(a.commands);
  }, SLOW);

  it("chooses the same command whatever order the face-down piles lie in", () => {
    const states = decisionStates(10_003, 110).filter((_, i) => i % 2 === 0);
    expect(states.length).toBeGreaterThan(15);
    let compared = 0;
    for (const state of states) {
      const legal = legalCommands(state);
      const rng = policySeed(4242);
      const [chosen] = createStrongPlayer({ budget: FAST }).choose(state, legal, rng);
      for (const salt of [1, 99]) {
        const other = reshuffled(state, salt);
        expect(visibleKey(other)).toBe(visibleKey(state));
        const [again] = createStrongPlayer({ budget: FAST }).choose(other, legalCommands(other), rng);
        expect(again).toEqual(chosen);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(30);
  }, SLOW);

  it("answers from the legal list even when the list holds a command it has never seen", () => {
    const [start] = createInitialState(10_004, CARD_CONTENT);
    const unknown = { type: "DO_SOMETHING_NEW", amount: 3 } as unknown as Command;
    const legal = [unknown, ...legalCommands(start)];
    const [chosen] = createStrongPlayer({ budget: FAST }).choose(start, legal, policySeed(1));
    // The engine refuses the unknown command, so the player scores it as nothing and picks a real one.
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
    const run = simulate(10_005, createStrongPlayer({ budget: FAST }), CARD_CONTENT, { maxCommands: 3000, rules });
    expect(run.rejection).toBeNull();
    expect(run.stopped).toBe("GameOver");
    expect(run.commands.some((c) => c.type === "GO_TO_STAIRWELL")).toBe(true);
    expect(run.floor).toBeGreaterThanOrEqual(2);
  }, SLOW);

  it("keeps playing when the card numbers change", () => {
    const content = {
      ...CARD_CONTENT,
      cards: CARD_CONTENT.cards.map((c) => (c.kind === "player" ? { ...c, oomph: c.oomph + 1, cost: Math.max(0, c.cost - 1) } : c)),
      rooms: CARD_CONTENT.rooms.map((r) => ({
        ...r,
        challenges: r.challenges.map((ch) => ({
          thresholds: ch.thresholds.map((t) => ({
            ...t,
            requires: { oomph: Math.ceil(t.requires.oomph * 0.6), scramble: Math.ceil(t.requires.scramble * 0.6) },
          })),
        })),
      })),
    };
    const run = simulate(10_006, createStrongPlayer({ budget: FAST }), content, { maxCommands: 3000 });
    expect(run.rejection).toBeNull();
    expect(run.stopped).toBe("GameOver");
    expect(run.floor).toBeGreaterThanOrEqual(4);
  }, SLOW);
});

describe("determinize", () => {
  it("keeps what the table can see and replaces what it cannot", () => {
    const [start] = createInitialState(10_007, CARD_CONTENT);
    const flipped = execute(start, { type: "FLIP_ROOM" });
    if (!flipped.ok) throw new Error("flip refused");
    const state = flipped.state;
    const [world] = determinize(state, 77);
    expect(visibleKey(world)).toBe(visibleKey(state));
    expect(world.seed).not.toBe(state.seed);
    // The revealed rooms are face up on top of the Floor deck and stay there.
    const shown = state.pending?.kind === "ChooseRoom" ? state.pending.options.map((r) => r.id) : [];
    expect(shown.length).toBeGreaterThan(0);
    expect(world.floorDeck.slice(0, shown.length).map((r) => r.id)).toEqual(shown);
    expect([...world.Red.deck].map((c) => c.id).sort()).toEqual([...state.Red.deck].map((c) => c.id).sort());
    // Two hidden orders of one table determinize to the same world.
    const [a] = determinize(reshuffled(state, 5), 77);
    expect(a.Red.deck.map((c) => c.id)).toEqual(world.Red.deck.map((c) => c.id));
    expect(a.floorDeck.map((r) => r.id)).toEqual(world.floorDeck.map((r) => r.id));
    expect(a.pools.goodStuff.map((c) => c.id)).toEqual(world.pools.goodStuff.map((c) => c.id));
  });

  it("folds interchangeable commands: four Shoves are one choice", () => {
    const [start] = createInitialState(10_008, CARD_CONTENT);
    let s = start;
    for (const c of [{ type: "FLIP_ROOM" } as Command]) {
      const r = execute(s, c);
      if (r.ok) s = r.state;
    }
    const room = legalCommands(s)[0];
    if (!room) throw new Error("no room");
    const entered = execute(s, room);
    if (!entered.ok) throw new Error("enter refused");
    const legal = legalCommands(entered.state);
    const folded = distinct(entered.state, legal);
    expect(folded.length).toBeLessThan(legal.length);
    expect(folded.some((c) => c.type === "END_PLAY")).toBe(true);
  });
});
