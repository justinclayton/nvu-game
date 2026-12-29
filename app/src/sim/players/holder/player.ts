/* The holder: a `Policy` that plays the way the blind agent playtesters did.
 *
 * It is the strong player's machinery (a determinized copy, the turn search,
 * quick answers inside the search) under a different evaluation
 * (`HolderModel`): Good Stuff with a `Holding:` stat line is kept in hand and
 * counted every turn, so the player
 *
 *   - does not play or pay with such a card unless the turn is lost without it,
 *   - takes it whenever it is offered, and enters the rooms that pay Good Stuff,
 *   - works a floor's rooms before it takes the way up,
 *   - takes a Level Up only when the card is clearly better than one it can Scrap,
 *   - and Clears on the plays that leave the best hand behind.
 *
 * Honest information, as for every player: each decision is read on a copy
 * whose face-down piles were reshuffled by the player's own rng, and the
 * evaluation reads piles as multisets only.
 */

import { execute } from "@domain/engine";
import type { Card, Command, GameState, Room } from "@domain/types";
import { legalCommands } from "../../moves";
import type { Policy } from "../../policy";
import type { Rng } from "../../rng";
import { determinize, visibleKey } from "../strong/determinize";
import { distinct, settle, type Budget, type PlanStep } from "../strong/search";
import { WorthTable } from "../strong/values";
import { HOLDER_WEIGHTS, HolderModel, type HolderWeights } from "./model";
import { planTurn } from "./turn";

export interface HolderBudget {
  /** Engine calls one Play-phase search may spend, per determinization. */
  readonly turn: number;
  /** Engine calls one look-ahead search may spend (which room to enter, and the like). */
  readonly ahead: number;
  /** Determinizations averaged for every other decision. */
  readonly aheadWorlds: number;
  /** Determinizations a choice of rooms is read in when one of them is a way up. */
  readonly gateWorlds: number;
}

export const HOLDER_BUDGETS = {
  fast: { turn: 60, ahead: 25, aheadWorlds: 1, gateWorlds: 2 },
  default: { turn: 120, ahead: 50, aheadWorlds: 2, gateWorlds: 4 },
  best: { turn: 600, ahead: 250, aheadWorlds: 4, gateWorlds: 6 },
} as const satisfies Record<string, HolderBudget>;

export type HolderBudgetName = keyof typeof HOLDER_BUDGETS;

export interface HolderOptions {
  /** A named setting or exact numbers. Default: `"default"`. */
  readonly budget?: HolderBudgetName | HolderBudget;
  readonly weights?: Partial<HolderWeights>;
  /**
   * How much better than passing a room must look before the way up is left
   * for later: with a room like that on the table, a Stairwell is not entered.
   */
  readonly roomWorth?: number;
  /** How much a Level Up must add before it is taken. */
  readonly rewardWorth?: number;
  /** Take a Good Stuff card whenever one is offered: the best of them, never none. */
  readonly takeStuff?: boolean;
  /** What a room may cost and still be entered ahead of a way up that is not sure. */
  readonly roomLoss?: number;
  /** The share of copies in which a way up must work before it is tried with nothing better to do. */
  readonly gamble?: number;
  /** Turns on one floor after which the way up is taken as soon as it is offered. */
  readonly patience?: number;
  /** Whether the hand arithmetic of turn.ts is used beside the search. Default true. */
  readonly sketch?: boolean;
  readonly name?: string;
}

const same = (a: Command, b: Command): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The room a command walks into, when it names one. */
function roomOf(state: GameState, command: Command): Room | null {
  const id = (command as { readonly roomId?: unknown }).roomId;
  if (typeof id !== "string") return null;
  const pending = state.pending;
  const shown: readonly Room[] =
    pending?.kind === "ChooseRoom" ? [...pending.options, ...(pending.stairwells ?? [])] : [];
  return (
    shown.find((r) => r.id === id) ??
    state.stairwells.find((r) => r.id === id) ??
    state.floorDeck.find((r) => r.id === id) ??
    null
  );
}

const goesUp = (room: Room): boolean => room.challenges.some((c) => c.thresholds.some((t) => t.ascends));

export function createHolderPlayer(options: HolderOptions = {}): Policy {
  const budgetOption = options.budget ?? "default";
  const knobs: HolderBudget = typeof budgetOption === "string" ? HOLDER_BUDGETS[budgetOption] : budgetOption;
  const model = new HolderModel(new WorthTable(), { ...HOLDER_WEIGHTS, ...options.weights });
  const roomWorth = options.roomWorth ?? 1;
  const rewardWorth = options.rewardWorth ?? 0.25;
  const takeStuff = options.takeStuff ?? false;
  const patience = options.patience ?? 25;
  const sketch = options.sketch ?? true;
  const roomLoss = options.roomLoss ?? 4;
  const gamble = options.gamble ?? 0.5;
  let plan: readonly PlanStep[] = [];
  let floorSeen = -1;
  let floorSince = 0;

  /** The value of a position reached by a command outside the Play phase, looking through to the turn's end. */
  function ahead(state: GameState, budget: Budget, depth: number): number {
    const s = settle(model, state, budget);
    if (s.phase === "GameOver") return model.value(s);
    // The next turn's rooms are not looked into: the position between turns is what is scored.
    if (s.phase === "Turn Start" && (!s.pending || s.pending.kind === "ChooseRoom")) return model.value(s);
    if (s.phase === "Play") {
      const found = planTurn(model, s, budget, knobs.ahead, sketch);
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
    const [world, r] = determinize(state, rng);
    const found = planTurn(model, world, { left: Number.MAX_SAFE_INTEGER }, knobs.turn, sketch);
    const chosen = found?.command ?? legal[0];
    if (!chosen) throw new Error("holder: Play phase offered no legal move");
    const answer = legal.find((c) => same(c, chosen)) ?? chosen;
    plan = found ? found.line.slice(1) : [];
    return [answer, r];
  }

  /**
   * Which card to lose to an Exhaust: Bad Stuff, then the card that plays worst,
   * from the discard pile before the hand. A card that gives a stat for being
   * held goes last. The top of the deck is unseen, so it counts as the deck's
   * average card.
   */
  function chooseExhaust(state: GameState, legal: readonly Command[]): Command | null {
    const pending = state.pending;
    if (pending?.kind !== "ChooseExhaust") return null;
    const p = state[pending.character];
    const inHand = new Set(p.hand.map((c) => c.id));
    const cost = (card: Card, hand: boolean): number => {
      const w = model.worth.of(state, card);
      if (w.dead) return -10;
      return w.rate + (hand ? 0.3 : 0) + (model.holds(state, card) ? (hand ? 100 : 20) : 0);
    };
    let pick: Command | null = null;
    let least = Infinity;
    for (const command of legal) {
      if (command.type !== "EXHAUST_CARD") continue;
      let c: number;
      if (command.cardId === null) {
        c = p.deck.length > 0 ? p.deck.reduce((n, card) => n + cost(card, false), 0) / p.deck.length : Infinity;
      } else {
        const card = pending.options.find((o) => o.id === command.cardId);
        c = card ? cost(card, inHand.has(card.id)) : Infinity;
      }
      if (c < least) {
        least = c;
        pick = command;
      }
    }
    return pick;
  }

  function chooseAhead(state: GameState, legal: readonly Command[], rng: Rng): readonly [Command, Rng] {
    let r = rng;
    const choices = distinct(state, legal);
    const up = (command: Command): boolean => {
      const room = roomOf(state, command);
      return room !== null && goesUp(room);
    };
    // A way up is a commit, so it is read in more copies of the table than anything else.
    const gate = choices.some(up);
    const worlds = gate ? Math.max(knobs.aheadWorlds, knobs.gateWorlds) : knobs.aheadWorlds;
    const here = model.value(state);
    const sums = choices.map(() => 0);
    const counts = choices.map(() => 0);
    const rose = choices.map(() => 0);
    for (let w = 0; w < worlds; w++) {
      const [world, next] = determinize(state, r);
      r = next;
      choices.forEach((command, i) => {
        const budget: Budget = { left: Number.MAX_SAFE_INTEGER };
        const after = tryStep(world, command, budget);
        if (!after) return;
        const value = ahead(after, budget, 2);
        sums[i] = (sums[i] ?? 0) + value;
        counts[i] = (counts[i] ?? 0) + 1;
        // Half a floor's worth better than now: the line went up, or won.
        if (value - here > model.holder.floor / 2) rose[i] = (rose[i] ?? 0) + 1;
      });
    }
    const means = choices.map((_, i) => ((counts[i] ?? 0) > 0 ? (sums[i] ?? 0) / (counts[i] ?? 1) : -Infinity));
    const bestOf = (keep: (command: Command, i: number) => boolean): number => {
      let pick = -1;
      choices.forEach((command, i) => {
        if (!keep(command, i)) return;
        if ((means[i] ?? -Infinity) === -Infinity) return;
        if (pick === -1 || (means[i] ?? -Infinity) > (means[pick] ?? -Infinity)) pick = i;
      });
      return pick;
    };
    let pick = bestOf(() => true);

    // The way up is a commit. It waits while a room on the table is worth working
    // (what a floor's rooms give is carried up, and a floor left behind gives
    // nothing more), and it is not entered on a maybe while a room can be
    // Cleared instead: a turn spent there reshapes the hands.
    if (pick !== -1 && gate && choices.some((c) => !up(c)) && state.turn - floorSince < patience) {
      const stairs = bestOf(up);
      const room = bestOf((c) => !up(c));
      const sure = stairs !== -1 && (rose[stairs] ?? 0) / Math.max(1, counts[stairs] ?? 1);
      const gain = room === -1 ? -Infinity : (means[room] ?? -Infinity) - here;
      // A command that names no room turns up the next ones: unseen, and worth a look while the floor has any.
      const unseen = room !== -1 && roomOf(state, choices[room] as Command) === null && state.floorDeck.length > 0;
      if (room !== -1 && (unseen || gain >= roomWorth)) pick = room;
      else if (room !== -1 && sure !== false && sure < 1 && gain > -roomLoss) pick = room;
      else if (room !== -1 && sure !== false && sure < gamble) pick = room;
      else if (stairs !== -1 && sure !== false && sure >= gamble) pick = stairs;
    }

    // A Level Up is taken when it adds something that can be told from nothing.
    if (state.pending?.kind === "TakeReward" && pick !== -1) {
      const none = choices.findIndex((c) => c.type === "TAKE_REWARD" && c.cardId === null);
      if (none !== -1 && (means[pick] ?? -Infinity) - (means[none] ?? -Infinity) < rewardWorth) pick = none;
    }

    // Good Stuff comes straight to the hand and costs nothing to take.
    if (takeStuff && state.pending?.kind === "ChooseGoodStuff") {
      const taking = bestOf((c) => c.type === "CHOOSE_CARDS" && c.cardIds.length > 0);
      if (taking !== -1) pick = taking;
    }

    const chosen = (pick === -1 ? undefined : choices[pick]) ?? legal[0];
    if (!chosen) throw new Error("holder: no legal move");
    plan = [];
    return [chosen, r];
  }

  return {
    name: options.name ?? "holder",
    choose(state, legal, rng) {
      const only = legal[0];
      if (!only) throw new Error("holder: asked to choose from an empty list");
      if (legal.length === 1) return [only, rng];

      // How long this floor has gone on, from what the player itself has watched.
      if (state.floor !== floorSeen || state.turn < floorSince) {
        floorSeen = state.floor;
        floorSince = state.turn;
      }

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
      model.mark(state);
      const exhaust = chooseExhaust(state, legal);
      if (exhaust) {
        plan = [];
        return [exhaust, rng];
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
