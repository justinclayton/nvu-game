import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { execute } from "@domain/engine";
import type { CardContent } from "@domain/printed";
import { shuffle } from "@domain/rng";
import { createInitialState } from "@domain/setup";
import type { Command, GameState } from "@domain/types";
import { legalCommands } from "../../moves";
import type { Policy } from "../../policy";
import { policySeed, type Rng } from "../../rng";
import { simulate } from "../../run";
import { DEFAULT_LEVEL, LEVEL_NAMES, LEVELS, novice, noviceAt, novicePolicy } from "./index";
import { RunRecorder, summarize } from "./stats";
import { tableView } from "./view";

/** Development seeds only: 10000 to 19999. */
const SEEDS = [10000, 10001, 10002];

/** Every decision of one run: the state, what was legal, the seed handed over, and what was chosen. */
function decisions(seed: number, policy: Policy, limit = 400) {
  const [initial] = createInitialState(seed, CARD_CONTENT);
  let state = initial;
  let rng = policySeed(seed);
  const out: { state: GameState; legal: readonly Command[]; rng: Rng; chosen: Command }[] = [];
  while (state.phase !== "GameOver" && out.length < limit) {
    const legal = legalCommands(state);
    const [chosen, next] = policy.choose(state, legal, rng);
    out.push({ state, legal, rng, chosen });
    rng = next;
    const result = execute(state, chosen);
    if (!result.ok) throw new Error(result.reason.message);
    state = result.state;
  }
  return out;
}

/** The same table with every face-down pile in another order and the engine's seed changed. */
function reorderHidden(state: GameState, salt: number): GameState {
  const shown = JSON.stringify([state.pending, state.resolution, state.thisTurn, state.unfinishedPlay]);
  let seed = salt;
  const mixUp = <T extends { readonly id: string }>(pile: readonly T[]): readonly T[] => {
    const loose = pile.filter((x) => !shown.includes(JSON.stringify(x.id)));
    const [dealt, next] = shuffle(loose, seed);
    seed = next;
    let i = 0;
    return pile.map((x) => (shown.includes(JSON.stringify(x.id)) ? x : (dealt[i++] as T)));
  };
  return {
    ...state,
    seed: salt ^ 0x1234567,
    floorDeck: mixUp(state.floorDeck),
    roomSupply: mixUp(state.roomSupply),
    Red: { ...state.Red, deck: mixUp(state.Red.deck) },
    Gray: { ...state.Gray, deck: mixUp(state.Gray.deck) },
    pools: {
      Red: mixUp(state.pools.Red),
      Gray: mixUp(state.pools.Gray),
      goodStuff: mixUp(state.pools.goodStuff),
      badStuff: mixUp(state.pools.badStuff),
    },
  };
}

describe("the novice player", () => {
  it("has the three named levels and defaults to novice", () => {
    expect(LEVEL_NAMES).toEqual(expect.arrayContaining(["first-game", "novice", "regular"]));
    expect(DEFAULT_LEVEL).toBe("novice");
    expect(novice.name).toBe("novice");
  });

  it.each(LEVEL_NAMES)("plays whole runs at level %s without a refused or missing move", (level) => {
    for (const seed of SEEDS) {
      const result = simulate(seed, noviceAt(level), CARD_CONTENT);
      expect(result.rejection).toBeNull();
      expect(result.stopped).toBe("GameOver");
    }
  });

  it("plays the same run again from the same seed", () => {
    const a = simulate(10007, novice, CARD_CONTENT);
    const b = simulate(10007, novice, CARD_CONTENT);
    expect(b.commands).toEqual(a.commands);
    expect(a.commandCount).toBeGreaterThan(10);
  });

  it("finishes a run well under two seconds", () => {
    const started = performance.now();
    for (const seed of SEEDS) simulate(seed, novice, CARD_CONTENT);
    expect((performance.now() - started) / SEEDS.length).toBeLessThan(2000);
  });

  it("chooses the same move however the face-down piles are ordered", () => {
    let checked = 0;
    const kinds = new Set<string>();
    for (const seed of [10003, 10004]) {
      for (const d of decisions(seed, novice)) {
        if (d.legal.length < 2) continue;
        for (const salt of [1, 99]) {
          const [again] = novice.choose(reorderHidden(d.state, salt + checked), d.legal, d.rng);
          expect(again).toEqual(d.chosen);
        }
        kinds.add(d.state.pending?.kind ?? d.state.phase);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(100);
    // Room choices, plays and rewards were all among the decisions checked.
    expect([...kinds]).toEqual(expect.arrayContaining(["ChooseRoom", "Play", "TakeReward"]));
  });

  it("looks at a table whose hidden piles and seed are not the engine's", () => {
    const [state] = createInitialState(10005, CARD_CONTENT);
    const a = tableView(state, 7);
    const b = tableView(reorderHidden(state, 5), 7);
    expect(b).toEqual(a);
    expect(a.seed).not.toBe(state.seed);
    expect(a.Red.deck.map((c) => c.id).sort()).toEqual(state.Red.deck.map((c) => c.id).sort());
  });

  it("never picks a move the engine refuses, even one it has no name for", () => {
    const madeUp = { type: "MADE_UP_MOVE" } as unknown as Command;
    for (const d of decisions(10006, novice, 120)) {
      const [chosen] = novice.choose(d.state, [madeUp, ...d.legal], d.rng);
      expect(chosen).not.toEqual(madeUp);
      expect(d.legal).toContainEqual(chosen);
    }
  });

  it("answers a question it has no rule of thumb for by trying the answers", () => {
    const found = decisions(10008, novice).find((d) => d.state.pending?.kind === "TakeReward");
    expect(found).toBeDefined();
    if (!found?.state.pending) return;
    // The same question under a name the player has never seen.
    const renamed = { ...found.state, pending: { ...found.state.pending, kind: "SomethingNew" } } as unknown as GameState;
    const [chosen] = novice.choose(renamed, found.legal, found.rng);
    expect(found.legal).toContainEqual(chosen);
    // Trying the answers shows a card gained beats none, so it does not decline.
    expect(chosen).not.toEqual({ type: "TAKE_REWARD", cardId: null });
  });

  it("follows changed numbers: with every threshold at 1 it wins, with every threshold at 99 it cannot", () => {
    const withThresholds = (value: number): CardContent => ({
      ...CARD_CONTENT,
      rooms: CARD_CONTENT.rooms.map((room) => ({
        ...room,
        challenges: room.challenges.map((ch) => ({
          thresholds: ch.thresholds.map((t) => ({
            ...t,
            requires: {
              oomph: t.requires.oomph > 0 ? value : 0,
              scramble: t.requires.scramble > 0 ? value : 0,
            },
          })),
        })),
      })),
    });
    const easy = SEEDS.map((seed) => simulate(seed, novice, withThresholds(1)));
    expect(easy.filter((r) => r.outcome === "Victory").length).toBe(SEEDS.length);
    const hard = SEEDS.map((seed) => simulate(seed, novice, withThresholds(99)));
    expect(hard.every((r) => r.outcome === "Defeat" && r.floor === 1)).toBe(true);
  });

  it("takes any dial setting, not only the named ones", () => {
    const sloppy = novicePolicy({ ...LEVELS.novice, lines: 1, evalNoise: 6 }, "sloppy");
    const result = simulate(10009, sloppy, CARD_CONTENT);
    expect(result.policy).toBe("sloppy");
    expect(result.stopped).toBe("GameOver");
  });
});

describe("the run recorder", () => {
  it("counts turns, Flees and the Flee that follows a Flee off the event stream", () => {
    const recorder = new RunRecorder();
    const result = simulate(10010, novice, CARD_CONTENT, {
      onStep: (before, _command, after, events) => recorder.step(before, after, events),
    });
    const stats = recorder.finish(result.final);
    expect(stats.turns).toBe(result.turn);
    expect(stats.outcome).toBe(result.outcome);
    expect(stats.flees).toBe(stats.rows.filter((r) => r.fled).length);
    expect(stats.fleeAfterFlee).toBeLessThanOrEqual(stats.afterFlee);
    const summary = summarize([stats]);
    expect(summary.runs).toBe(1);
    expect(summary.fleeShare).toBeCloseTo(stats.flees / stats.turns);
    expect(Object.values(summary.floorReached).reduce((a, b) => a + b, 0)).toBe(1);
  });
});
