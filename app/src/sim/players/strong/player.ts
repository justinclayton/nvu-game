/* The strong player: a `Policy` that plays both characters as one team.
 *
 * Every decision is made the same way. The state is copied with its hidden
 * piles reshuffled by the player's own rng (`determinize`), each legal command
 * is tried on the copy through `execute`, the rest of the turn is searched or
 * settled, and the position reached is scored by the `Model`. Several copies
 * are averaged when the knob allows. A line found for a Play phase is followed
 * for as long as the table looks the way the line expected; the moment
 * something hidden turns up different, the player searches again.
 */

import { execute } from "@domain/engine";
import type { Command, GameState } from "@domain/types";
import { legalCommands } from "../../moves";
import type { Policy } from "../../policy";
import type { Rng } from "../../rng";
import { determinize, visibleKey } from "./determinize";
import { DEFAULT_WEIGHTS, Model, type Weights } from "./model";
import { distinct, searchTurn, settle, type Budget, type PlanStep } from "./search";
import { WorthTable } from "./values";

export interface StrongBudget {
  /** Engine calls one Play-phase search may spend, per determinization. */
  readonly turn: number;
  /** Engine calls one look-ahead search may spend (which room to enter, and the like). */
  readonly ahead: number;
  /** Determinizations averaged for a Play-phase decision. */
  readonly worlds: number;
  /** Determinizations averaged for every other decision. */
  readonly aheadWorlds: number;
  /**
   * A Play phase in a room with a way up is read in this many times the worlds:
   * the floor, or the run, turns on it, and such turns are few.
   */
  readonly gateWorlds: number;
}

export const BUDGETS = {
  fast: { turn: 150, ahead: 60, worlds: 1, aheadWorlds: 1, gateWorlds: 1 },
  default: { turn: 400, ahead: 150, worlds: 1, aheadWorlds: 2, gateWorlds: 3 },
  best: { turn: 1000, ahead: 300, worlds: 2, aheadWorlds: 4, gateWorlds: 4 },
} as const satisfies Record<string, StrongBudget>;

export type BudgetName = keyof typeof BUDGETS;

export interface StrongOptions {
  /** A named setting or exact numbers. Default: `"default"`. */
  readonly budget?: BudgetName | StrongBudget;
  readonly weights?: Partial<Weights>;
  readonly name?: string;
  /** Called with every decision that was weighed: the options and what each was judged worth. */
  readonly onDecision?: (decision: Decision) => void;
}

export interface Decision {
  readonly state: GameState;
  readonly options: readonly { readonly command: Command; readonly value: number }[];
  readonly chosen: Command;
}

/** Whether the room on the table prints a line that goes up. */
function atGate(state: GameState): boolean {
  return state.activeRoom?.challenges.some((c) => c.thresholds.some((t) => t.ascends)) ?? false;
}

/** Turns on one floor before the player starts to worry less about stamina and more about getting out. */
const PATIENCE = 30;

const same = (a: Command, b: Command): boolean => JSON.stringify(a) === JSON.stringify(b);

export function createStrongPlayer(options: StrongOptions = {}): Policy {
  const budgetOption = options.budget ?? "default";
  const knobs: StrongBudget = typeof budgetOption === "string" ? BUDGETS[budgetOption] : budgetOption;
  const worth = new WorthTable();
  const model = new Model(worth, { ...DEFAULT_WEIGHTS, ...options.weights });
  const report = options.onDecision;
  let plan: readonly PlanStep[] = [];
  let floorSeen = -1;
  let floorSince = 0;

  /** The value of a position reached by a command outside the Play phase, looking through to the turn's end. */
  function ahead(state: GameState, budget: Budget, depth: number): number {
    const s = settle(model, state, budget);
    if (s.phase === "GameOver") return model.value(s);
    // Straight to the next turn's start: a reward, a Scrap. Worth measuring the decks for.
    if (s.phase === "Turn Start" && !s.pending) return model.value(s);
    if (s.phase === "Play") {
      const found = searchTurn(model, s, budget, knobs.ahead);
      return found ? found.value : model.value(s);
    }
    if (!s.pending || depth <= 0) return model.value(s);
    let best = -Infinity;
    for (const command of distinct(s, safeLegal(s))) {
      const next = tryStep(s, command, budget);
      if (!next) continue;
      const v = ahead(next, budget, depth - 1);
      if (v > best) best = v;
    }
    return best === -Infinity ? model.value(s) : best;
  }

  function choosePlay(state: GameState, legal: readonly Command[], rng: Rng): readonly [Command, Rng] {
    let r = rng;
    const commands = new Map<string, Command>();
    const lines: { command: Command; line: readonly PlanStep[] }[] = [];
    const read: { readonly values: Map<string, number>; readonly worst: number }[] = [];
    const worlds = knobs.worlds * (atGate(state) ? knobs.gateWorlds : 1);
    for (let w = 0; w < worlds; w++) {
      const [world, next] = determinize(state, r);
      r = next;
      const found = searchTurn(model, world, { left: Number.MAX_SAFE_INTEGER }, knobs.turn);
      if (!found) continue;
      lines.push({ command: found.command, line: found.line });
      const values = new Map<string, number>();
      let worst = Infinity;
      for (const [sig, slot] of found.byRoot) {
        if (slot.value === -Infinity) continue;
        worst = Math.min(worst, slot.value);
        values.set(sig, slot.value);
        if (!commands.has(sig)) commands.set(sig, slot.command);
      }
      read.push({ values, worst: worst === Infinity ? 0 : worst });
    }
    // The search does not open every first move in every world. A move it left
    // closed in a world counts there as that world's worst opened move, so a
    // move that wins in one world is not thrown out for being unread in another.
    const totals = [...commands].map(([sig, command]) => ({
      command,
      mean: read.reduce((n, world) => n + (world.values.get(sig) ?? world.worst), 0) / Math.max(1, read.length),
    }));
    let best: { command: Command; mean: number } | null = null;
    for (const t of totals) {
      if (!best || t.mean > best.mean) best = t;
    }
    const chosen = best?.command ?? lines[0]?.command ?? legal[0];
    if (!chosen) throw new Error("strong: Play phase offered no legal move");
    const answer = legal.find((c) => same(c, chosen)) ?? chosen;
    report?.({
      state,
      options: totals.map((t) => ({ command: t.command, value: t.mean })),
      chosen: answer,
    });
    const kept = lines.find((l) => same(l.command, chosen));
    plan = kept ? kept.line.slice(1) : [];
    return [answer, r];
  }

  function chooseAhead(state: GameState, legal: readonly Command[], rng: Rng): readonly [Command, Rng] {
    let r = rng;
    const options = distinct(state, legal);
    const sums = options.map(() => 0);
    const counts = options.map(() => 0);
    for (let w = 0; w < knobs.aheadWorlds; w++) {
      const [world, next] = determinize(state, r);
      r = next;
      options.forEach((command, i) => {
        const budget: Budget = { left: Number.MAX_SAFE_INTEGER };
        const after = tryStep(world, command, budget);
        if (!after) return;
        sums[i] = (sums[i] ?? 0) + ahead(after, budget, 2);
        counts[i] = (counts[i] ?? 0) + 1;
      });
    }
    let pick = 0;
    let bestMean = -Infinity;
    options.forEach((_, i) => {
      const n = counts[i] ?? 0;
      if (n === 0) return;
      const mean = (sums[i] ?? 0) / n;
      if (mean > bestMean) {
        bestMean = mean;
        pick = i;
      }
    });
    const chosen = options[pick] ?? legal[0];
    if (!chosen) throw new Error("strong: no legal move");
    plan = [];
    report?.({
      state,
      options: options.map((command, i) => ({ command, value: (counts[i] ?? 0) > 0 ? (sums[i] ?? 0) / (counts[i] ?? 1) : -Infinity })),
      chosen,
    });
    return [chosen, r];
  }

  return {
    name: options.name ?? "strong",
    choose(state, legal, rng) {
      const only = legal[0];
      if (!only) throw new Error("strong: asked to choose from an empty list");
      if (legal.length === 1) return [only, rng];

      // How long this floor has gone on, from what the player itself has watched.
      if (state.floor !== floorSeen || state.turn < floorSince) {
        floorSeen = state.floor;
        floorSince = state.turn;
      }
      model.urgency = Math.max(0, state.turn - floorSince - PATIENCE) / 10;

      const next = plan[0];
      if (next) {
        if (next.key === visibleKey(state)) {
          const planned = legal.find((c) => same(c, next.command));
          if (planned) {
            plan = plan.slice(1);
            return [planned, rng];
          }
        }
        plan = [];
      }
      if (state.phase === "Play") return choosePlay(state, legal, rng);
      return chooseAhead(state, legal, rng);
    },
  };
}

function safeLegal(state: GameState): readonly Command[] {
  try {
    return legalCommands(state);
  } catch {
    return [];
  }
}

function tryStep(state: GameState, command: Command, budget: Budget): GameState | null {
  budget.left -= 1;
  try {
    const r = execute(state, command);
    return r.ok ? r.state : null;
  } catch {
    return null;
  }
}
