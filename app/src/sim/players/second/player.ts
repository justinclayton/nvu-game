/* The second player: a planning expert system, built from the rulebook, the
 * card list and the engine alone.
 *
 * It plays both characters as one team and does four things, none of them a
 * rollout:
 *
 *   1. forgets what the table cannot see (`blind.ts`),
 *   2. in the Play phase, enumerates every line the two hands allow and takes
 *      the one that leaves the team standing best (`planner.ts`),
 *   3. at a room choice, deals a few possible draws, plans each revealed room
 *      in each, and enters the room with the best average,
 *   4. at every other choice (a reward, a Scrap, an Exhaust, anything a rule
 *      switch adds), tries each legal answer in the engine and keeps the one
 *      the judgement (`evaluate.ts`) likes best, looking one answer further
 *      when the first leads straight to another question.
 *
 * The judgement is hand-reasoned and reads cards through profiles the engine
 * itself measured (`profile.ts`), so no card or room is known by name and a
 * command type it has never seen is handled like any other: executed, scored.
 */

import type { Command, GameState } from "@domain/types";
import { legalCommands } from "../../moves";
import type { Policy } from "../../policy";
import type { Rng } from "../../rng";
import { canonical, determinize } from "./blind";
import { DEFAULT_WEIGHTS, worth, type Weights } from "./evaluate";
import { attempt, distinct, plan, tableKey, type PlannerHooks } from "./planner";
import { Profiles } from "./profile";

export interface SecondPlayerOptions {
  /**
   * The strength and time knob, 1 and up. It scales the engine calls a turn's
   * plan may spend and the number of possible draws a room choice is tried in.
   */
  readonly effort?: number;
  readonly weights?: Partial<Weights>;
}

export const DEFAULT_EFFORT = 2;

interface Settings {
  readonly planBudget: number;
  readonly roomBudget: number;
  readonly worlds: number;
  readonly finalists: number;
}

function settingsFor(effort: number): Settings {
  const e = Math.max(1, Math.floor(effort));
  return {
    planBudget: 400 * e,
    roomBudget: 150 * e,
    worlds: Math.min(8, e),
    finalists: Math.min(6, 1 + e),
  };
}

interface Following {
  readonly commands: readonly Command[];
  readonly expected: readonly string[];
  /** The next command to hand back. */
  readonly at: number;
}

const SETTLE_STEPS = 40;

/** The policy, and a count of the engine calls its lookahead has made: its cost, whatever the machine. */
export interface SecondPlayer extends Policy {
  readonly stats: { engineCalls: number; fallbacks: number };
}

export function createSecondPlayer(options: SecondPlayerOptions = {}): SecondPlayer {
  const stats = { engineCalls: 0, fallbacks: 0 };
  const effort = options.effort ?? DEFAULT_EFFORT;
  const settings = settingsFor(effort);
  const weights: Weights = { ...DEFAULT_WEIGHTS, ...options.weights };
  const profiles = new Profiles();
  let following: Following | null = null;

  const value = (s: GameState): number => worth(s, profiles, weights);

  /** The answer the judgement likes best, with what it leads to. */
  const bestAnswer = (s: GameState): readonly [Command, GameState, number] | null => {
    let best: readonly [Command, GameState, number] | null = null;
    for (const command of distinct(s, legalCommands(s))) {
      const next = attempt(s, command);
      stats.engineCalls++;
      if (!next) continue;
      const v = value(next);
      if (best === null || v > best[2]) best = [command, next, v];
    }
    return best;
  };

  /** Answer a state's questions one by one, each by the judgement, until none is left. */
  const settle = (start: GameState): number => {
    let s = start;
    for (let step = 0; step < SETTLE_STEPS && s.pending && s.phase !== "GameOver" && s.phase !== "Play"; step++) {
      const best = bestAnswer(s);
      if (!best) break;
      s = best[1];
    }
    return value(s);
  };

  const hooks: PlannerHooks = { worth: value, settle };

  /** What a command leads to, looking as far as the kind of place it lands calls for. */
  const lookAhead = (s: GameState, depth: number, budget: number): number => {
    if (s.phase === "GameOver") return value(s);
    if (s.phase === "Play") {
      if (depth <= 0) return value(s);
      const made = plan(s, { budget, finalists: Math.min(2, settings.finalists) }, hooks);
      stats.engineCalls += made.calls;
      return made.value;
    }
    if (depth <= 0 || !s.pending) return value(s);
    let best = -Infinity;
    for (const command of distinct(s, legalCommands(s))) {
      const next = attempt(s, command);
      stats.engineCalls++;
      if (!next) continue;
      best = Math.max(best, lookAhead(next, depth - 1, budget));
    }
    return best === -Infinity ? value(s) : best;
  };

  const choose = (state: GameState, legal: readonly Command[], rng: Rng): readonly [Command, Rng] => {
    const only = legal[0];
    if (!only) throw new Error("second: nothing legal to choose from");
    if (state.turn === 0 && state.floor === 1 && state.phase === "Turn Start" && !state.pending) {
      // A new run may bring new rules and new cards: measure them afresh.
      profiles.clear();
      following = null;
    }
    if (legal.length === 1 && !following) return [only, rng];

    const canon = canonical(state);

    // A plan made earlier this turn still stands if the table is the one it expected.
    if (following) {
      const { commands, expected, at } = following;
      const next = commands[at];
      const expectedNow = at === 0 ? null : expected[at - 1];
      if (next && expectedNow === tableKey(canon, false)) {
        const wanted = JSON.stringify(next);
        if (legal.some((c) => JSON.stringify(c) === wanted)) {
          following = { commands, expected, at: at + 1 };
          return [next, rng];
        }
      }
      following = null;
    }
    if (legal.length === 1) return [only, rng];

    if (state.phase === "Play") {
      const [world, after] = determinize(canon, rng);
      const made = plan(world, { budget: settings.planBudget, finalists: settings.finalists }, hooks);
      stats.engineCalls += made.calls;
      const first = made.commands[0];
      if (first) {
        following = { commands: made.commands, expected: made.expected, at: 1 };
        return [first, after];
      }
      return [only, after];
    }

    // Everything else: try each answer and judge where it leads. A choice that
    // draws cards (entering a room) is tried in several possible worlds.
    const options = distinct(canon, legal);
    const entersPlay = options.some((c) => c.type === "CHOOSE_ROOM") || !state.pending;
    const worlds = entersPlay ? settings.worlds : 1;
    const depth = state.pending ? 1 : 2;
    const totals = options.map(() => 0);
    const counts = options.map(() => 0);
    let seed = rng;
    for (let k = 0; k < worlds; k++) {
      const [world, after] = determinize(canon, seed);
      seed = after;
      options.forEach((command, i) => {
        const next = attempt(world, command);
        stats.engineCalls++;
        if (!next) return;
        totals[i] = (totals[i] ?? 0) + lookAhead(next, depth, settings.roomBudget);
        counts[i] = (counts[i] ?? 0) + 1;
      });
    }
    let best: Command | null = null;
    let bestValue = -Infinity;
    options.forEach((command, i) => {
      const n = counts[i] ?? 0;
      if (n === 0) return;
      const mean = (totals[i] ?? 0) / n;
      if (mean > bestValue) {
        best = command;
        bestValue = mean;
      }
    });
    if (best) return [best, seed];
    throw new Error("second: no answer the engine would take");
  };

  /** Whatever happens inside, hand back something the engine will take. */
  const chooseSafely = (state: GameState, legal: readonly Command[], rng: Rng): readonly [Command, Rng] => {
    try {
      return choose(state, legal, rng);
    } catch {
      // Counted, so a batch or a test can see that it happened.
      stats.fallbacks++;
      following = null;
      const fallback = legal.find((c) => attempt(state, c) !== null) ?? legal[0];
      if (!fallback) throw new Error("second: nothing legal to choose from");
      return [fallback, rng];
    }
  };

  return { name: `second-e${String(effort)}`, choose: chooseSafely, stats };
}

/** The second player at its default setting. */
export const secondPlayer: SecondPlayer = createSecondPlayer();
