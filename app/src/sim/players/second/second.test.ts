import { CARD_CONTENT } from "@content/index";
import { execute } from "@domain/engine";
import type { CardContent } from "@domain/printed";
import type { RuleOptions } from "@domain/rules";
import { createInitialState, mintCard } from "@domain/setup";
import type { Card, Command, GameState } from "@domain/types";
import { describe, expect, it } from "vitest";
import { legalCommands } from "../../moves";
import { greedyPolicy } from "../../policy";
import { policySeed } from "../../rng";
import { simulate } from "../../run";
import { canonical, determinize } from "./blind";
import { DEFAULT_WEIGHTS, standing } from "./evaluate";
import { createSecondPlayer } from "./player";
import { Profiles } from "./profile";

/* ------------------------------------------------------------ helpers */

/** Every decision point of one run, with the rng the player was handed there. */
function decisionPoints(seed: number, limit: number): { state: GameState; legal: readonly Command[]; rng: number }[] {
  const player = createSecondPlayer({ effort: 1 });
  const [initial] = createInitialState(seed, CARD_CONTENT);
  const points: { state: GameState; legal: readonly Command[]; rng: number }[] = [];
  let state = initial;
  let rng = policySeed(seed);
  while (points.length < limit && state.phase !== "GameOver") {
    const legal = legalCommands(state);
    if (legal.length === 0) break;
    if (legal.length > 1) points.push({ state, legal, rng });
    const [command, next] = player.choose(state, legal, rng);
    rng = next;
    const result = execute(state, command);
    if (!result.ok) throw new Error(result.reason.message);
    state = result.state;
  }
  return points;
}

/**
 * The same table with everything face down in another order: each hidden pile
 * rotated and reversed around the cards a pending choice is showing, and the
 * engine's seed changed. Written here, apart from the player's own `blind.ts`.
 */
function reorderHidden(state: GameState): GameState {
  const shown = JSON.stringify(state.pending ?? null);
  const isShown = (id: string) => shown.includes(JSON.stringify(id));
  const stir = <T extends { readonly id: string }>(pile: readonly T[]): readonly T[] => {
    const hidden = pile.filter((c) => !isShown(c.id)).reverse();
    if (hidden.length > 2) hidden.push(hidden.shift() as T);
    let at = 0;
    return pile.map((c) => (isShown(c.id) ? c : (hidden[at++] as T)));
  };
  return {
    ...state,
    seed: (state.seed ^ 0x2545f491) | 0,
    floorDeck: stir(state.floorDeck),
    Red: { ...state.Red, deck: stir(state.Red.deck) },
    Gray: { ...state.Gray, deck: stir(state.Gray.deck) },
    pools: {
      Red: stir(state.pools.Red),
      Gray: stir(state.pools.Gray),
      goodStuff: stir(state.pools.goodStuff),
      badStuff: stir(state.pools.badStuff),
    },
  };
}

const ids = (cards: readonly { readonly id: string }[]): string => cards.map((c) => c.id).join(",");

const faceOf = (name: string): Card => {
  const face = CARD_CONTENT.cards.find((c) => c.name === name);
  if (!face) throw new Error(`no card named ${name}`);
  return mintCard(face, 1);
};

/** The card list with every threshold divided by `by`, rounded up: the same game, easier numbers. */
function easier(content: CardContent, by: number): CardContent {
  const scale = (n: number) => (n > 0 ? Math.max(1, Math.ceil(n / by)) : 0);
  return {
    ...content,
    rooms: content.rooms.map((room) => ({
      ...room,
      challenges: room.challenges.map((challenge) => ({
        thresholds: challenge.thresholds.map((t) => ({
          ...t,
          requires: { oomph: scale(t.requires.oomph), scramble: scale(t.requires.scramble) },
        })),
      })),
    })),
  };
}

/* -------------------------------------------------- honest information */

describe("the second player sees only what the table sees", () => {
  const points = decisionPoints(10003, 90);

  it("covers room choices, plays and reward choices", () => {
    const kinds = new Set(points.map((p) => p.state.pending?.kind ?? p.state.phase));
    expect(kinds.has("ChooseRoom")).toBe(true);
    expect(kinds.has("Play")).toBe(true);
    expect(kinds.has("TakeReward")).toBe(true);
  }, 120_000);

  it("reorders something at most decision points", () => {
    const moved = points.filter((p) => {
      const other = reorderHidden(p.state);
      return ids(other.Red.deck) !== ids(p.state.Red.deck) || ids(other.pools.Gray) !== ids(p.state.pools.Gray);
    });
    expect(moved.length).toBeGreaterThan(points.length / 2);
  }, 120_000);

  it("chooses the same command when every hidden pile is reordered and the seed changed", () => {
    for (const { state, legal, rng } of points) {
      const other = reorderHidden(state);
      const [a, rngA] = createSecondPlayer({ effort: 1 }).choose(state, legal, rng);
      const [b, rngB] = createSecondPlayer({ effort: 1 }).choose(other, legalCommands(other), rng);
      expect(b).toEqual(a);
      expect(rngB).toBe(rngA);
    }
  }, 120_000);

  it("maps two tables that differ only in hidden order to one canonical state", () => {
    for (const { state } of points.slice(0, 30)) {
      expect(canonical(reorderHidden(state))).toEqual(canonical(state));
    }
  }, 120_000);

  it("deals a world that keeps every pile's cards and leaves shown cards where they lie", () => {
    const point = points.find((p) => p.state.pending?.kind === "TakeReward");
    if (!point || point.state.pending?.kind !== "TakeReward") throw new Error("no Level Up in the sample");
    const pending = point.state.pending;
    const [world] = determinize(canonical(point.state), 12345);
    const pool = world.pools[pending.character];
    expect(ids(pool.slice(0, pending.cards.length))).toBe(ids(pending.cards));
    expect([...pool].map((c) => c.id).sort()).toEqual([...point.state.pools[pending.character]].map((c) => c.id).sort());
    expect([...world.Red.deck].map((c) => c.id).sort()).toEqual([...point.state.Red.deck].map((c) => c.id).sort());
    expect(world.seed).not.toBe(point.state.seed);
  }, 120_000);
});

/* ----------------------------------------------------------- whole runs */

describe("the second player plays whole runs", () => {
  it("finishes a run with every command accepted and no fallback, and replays it exactly", () => {
    const player = createSecondPlayer({ effort: 1 });
    const first = simulate(10001, player, CARD_CONTENT);
    expect(first.stopped).toBe("GameOver");
    expect(first.rejection).toBeNull();
    expect(player.stats.fallbacks).toBe(0);
    // The same instance again, and a fresh one: the same seed is the same game.
    expect(simulate(10001, player, CARD_CONTENT).commands).toEqual(first.commands);
    expect(simulate(10001, createSecondPlayer({ effort: 1 }), CARD_CONTENT).commands).toEqual(first.commands);
  }, 120_000);

  it("climbs higher than the greedy bot on today's rules", () => {
    const seeds = [10000, 10001, 10002];
    const floors = (policy: typeof greedyPolicy) =>
      seeds.reduce((sum, seed) => sum + simulate(seed, policy, CARD_CONTENT, { maxCommands: 1500 }).floor, 0);
    expect(floors(createSecondPlayer({ effort: 1 }))).toBeGreaterThan(floors(greedyPolicy) + 2);
  }, 120_000);

  it("wins when the same rooms ask for a third of the numbers", () => {
    const content = easier(CARD_CONTENT, 3);
    const player = createSecondPlayer({ effort: 1 });
    const runs = [10010, 10011].map((seed) => simulate(seed, player, content));
    expect(runs.map((r) => r.rejection)).toEqual([null, null]);
    expect(runs.filter((r) => r.outcome === "Victory").length).toBe(2);
  }, 120_000);

  it("spends more engine calls at a higher effort", () => {
    const low = createSecondPlayer({ effort: 1 });
    const high = createSecondPlayer({ effort: 3 });
    expect(low.name).not.toBe(high.name);
    simulate(10002, low, CARD_CONTENT, { maxCommands: 120 });
    simulate(10002, high, CARD_CONTENT, { maxCommands: 120 });
    expect(high.stats.engineCalls).toBeGreaterThan(low.stats.engineCalls);
  }, 120_000);
});

/* -------------------------------------------------- commands never seen */

describe("the second player meets a command it has never seen", () => {
  const points = decisionPoints(10004, 12);

  it("judges it by executing it, and passes over one the engine cannot run", () => {
    for (const { state, legal, rng } of points) {
      const unknown = { type: "GO_TO_THE_STAIRWELL" } as unknown as Command;
      const player = createSecondPlayer({ effort: 1 });
      const [chosen] = player.choose(state, [unknown, ...legal], rng);
      expect(chosen).not.toEqual(unknown);
      expect(execute(state, chosen).ok).toBe(true);
      expect(player.stats.fallbacks).toBe(0);
    }
  }, 120_000);
});

/* ---------------------------------------------------- rule switches */

describe("the second player under rule switches it was not written for", () => {
  const run = (seed: number, rules: Partial<RuleOptions>) => {
    const player = createSecondPlayer({ effort: 1 });
    const result = simulate(seed, player, CARD_CONTENT, { rules, maxCommands: 2000 });
    return { result, player };
  };

  it("goes to a set-aside Stairwell by choice, before or after the reveal", () => {
    for (const stairwellChoice of ["beforeReveal", "afterReveal"] as const) {
      const { result, player } = run(10500, { stairwell: "chosen", stairwellChoice });
      expect(result.rejection).toBeNull();
      expect(result.stopped).toBe("GameOver");
      expect(player.stats.fallbacks).toBe(0);
      expect(result.commands.some((c) => c.type === "GO_TO_STAIRWELL")).toBe(true);
      // It farms the floor first: the first floor's Stairwell is not the first thing it does.
      expect(result.commands.findIndex((c) => c.type === "GO_TO_STAIRWELL")).toBeGreaterThan(8);
      expect(result.floor).toBeGreaterThan(2);
    }
  }, 120_000);

  it("plays on when a Stairwell cannot be Fled, a Down character sits out, or last stand is on", () => {
    const sets: Partial<RuleOptions>[] = [
      { stairwell: "chosen", stairwellFlee: "forbidden", stairwellStand: "payFleeAndStay" },
      { stairwell: "chosen", stairwellFlee: "forbidden", stairwellStand: "runLost" },
      { down: "outForFloor" },
      { lastStand: "deckEmpty", badStuffPoolEmpty: "exhaust1" },
      { handSize: 6, roomsRevealed: 2 },
    ];
    for (const rules of sets) {
      const { result, player } = run(10501, rules);
      expect(result.rejection).toBeNull();
      expect(result.stopped).toBe("GameOver");
      expect(player.stats.fallbacks).toBe(0);
    }
  }, 120_000);
});

/* ------------------------------------------------------- the judgement */

describe("card profiles are measured, not looked up", () => {
  const [state] = createInitialState(10000, CARD_CONTENT);
  const profiles = new Profiles();

  it("reads a plain card as printed", () => {
    expect(profiles.of(state, faceOf("Charge"))).toMatchObject({ cost: 2, oomph: 4, scramble: 0, draws: 0, exhausts: 0, dead: false });
  }, 120_000);

  it("sees a card Exhaust, draw and hold", () => {
    expect(profiles.of(state, faceOf("Overdrive"))).toMatchObject({ cost: 0, oomph: 3, exhausts: 1 });
    expect(profiles.of(state, faceOf("Peek Around Corner")).draws).toBe(1);
    expect(profiles.of(state, faceOf("Power Glove")).heldOomph).toBe(3);
  }, 120_000);

  it("sees a line that depends on the partner", () => {
    expect(profiles.of(state, faceOf("Fast Follow")).cost).toBe(0);
    expect(profiles.of(state, faceOf("Rhythm & Bruise")).oomph).toBe(4);
  }, 120_000);

  it("marks Bad Stuff as dead weight", () => {
    expect(profiles.of(state, faceOf("Torn Seal"))).toMatchObject({ oomph: 0, scramble: 0, dead: true });
  }, 120_000);

  it("still profiles a card whose numbers an overlay changed", () => {
    const stronger: Card = { ...faceOf("Charge"), oomph: 9 };
    expect(profiles.of(state, stronger).oomph).toBe(9);
  }, 120_000);
});

describe("the judgement", () => {
  const [state] = createInitialState(10000, CARD_CONTENT);
  const profiles = new Profiles();
  const total = (s: GameState) => standing(s, profiles, DEFAULT_WEIGHTS).total;

  it("prefers a deck with a better card in it", () => {
    const [weak, ...rest] = state.Red.deck;
    if (!weak) throw new Error("empty deck");
    const upgraded: GameState = { ...state, Red: { ...state.Red, deck: [{ ...faceOf("Reckless Swing") }, ...rest] } };
    expect(total(upgraded)).toBeGreaterThan(total(state));
  }, 120_000);

  it("counts a short deck against the team, and a lost run below everything", () => {
    const short: GameState = { ...state, Red: { ...state.Red, deck: state.Red.deck.slice(0, 3), exhaust: state.Red.deck.slice(3) } };
    expect(total(short)).toBeLessThan(total(state));
    const lost: GameState = { ...short, phase: "GameOver", outcome: "Defeat" };
    expect(total(lost)).toBeLessThan(total(short) - 1000);
  }, 120_000);

  it("does not depend on the order of a pile", () => {
    const flipped: GameState = { ...state, Red: { ...state.Red, deck: [...state.Red.deck].reverse() } };
    expect(total(flipped)).toBeCloseTo(total(state), 9);
  }, 120_000);
});
