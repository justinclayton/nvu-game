/* The search: one turn, played out on a determinized copy.
 *
 * `execute` is the simulator and `legalCommands` the move list; nothing here
 * re-implements a rule. A Play phase is searched best-first over commands,
 * deduped on `searchKey`; every command that leaves the Play phase (today,
 * `END_PLAY`) is followed through Outcome and Cleanup with quick answers and
 * the position it lands on is scored by the `Model`. A command the player has
 * never seen is just another edge: it is executed and scored like the rest.
 *
 * Two things keep it cheap. An edge is executed only when it is the most
 * promising one left, by a guess that costs no engine call. And "stop here"
 * is scored at once only where it could matter (the start, and wherever the
 * set of met lines has just changed); the other stops wait for spare budget.
 */

import { execute } from "@domain/engine";
import { contributionOf, metThresholds, statPool } from "@domain/queries";
import type { Card, Command, GameState, Pending, Room } from "@domain/types";
import { legalCommands } from "../../moves";
import { searchKey, visibleKey } from "./determinize";
import type { Model } from "./model";

/* ------------------------------------------------- same-name symmetry */

function cardNames(state: GameState): Map<string, string> {
  const map = new Map<string, string>();
  const add = (cards: readonly { readonly id: string; readonly name: string }[]) => {
    for (const c of cards) map.set(c.id, c.name);
  };
  add(state.Red.hand);
  add(state.Gray.hand);
  add(state.Red.discard);
  add(state.Gray.discard);
  const p = state.pending;
  if (p) {
    if ("options" in p) {
      for (const o of p.options) {
        if (typeof o === "object" && "id" in o) map.set(o.id, o.name);
      }
    }
    if ("cards" in p) add(p.cards);
  }
  return map;
}

/** Two commands that differ only in which copy of a card they name share a signature. */
export function signatureOf(command: Command, names: ReadonlyMap<string, string>): string {
  const n = (id: string | null): string => (id === null ? "~" : (names.get(id) ?? id));
  switch (command.type) {
    case "PLAY_CARD":
      return `P|${command.character}|${n(command.cardId)}|${command.payWith.map(n).sort().join(",")}`;
    case "CHOOSE_CARDS":
      return `C|${command.cardIds.map(n).sort().join(",")}`;
    case "ORDER_CARDS":
      return `O|${command.cardIds.map(n).join(",")}`;
    case "EXHAUST_CARD":
      return `X|${n(command.cardId)}`;
    case "TAKE_REWARD":
      return `T|${n(command.cardId)}`;
    case "CHOOSE_ROOM":
      return `R|${command.roomId}`;
    default: {
      // A command this player has never seen: one that enters a room is told apart by the room alone.
      const open = command as { readonly type: string; readonly roomId?: unknown };
      return typeof open.roomId === "string" ? `${open.type}|${open.roomId}` : JSON.stringify(command);
    }
  }
}

/** The legal list with interchangeable commands folded to the first of each. */
export function distinct(state: GameState, legal: readonly Command[]): readonly Command[] {
  if (legal.length <= 1) return legal;
  const names = cardNames(state);
  const seen = new Set<string>();
  const out: Command[] = [];
  for (const c of legal) {
    // A discard pile's copy and a hand's copy of one name are different choices for an Exhaust.
    const where =
      c.type === "EXHAUST_CARD" && c.cardId !== null
        ? state.Red.hand.some((x) => x.id === c.cardId) || state.Gray.hand.some((x) => x.id === c.cardId)
          ? "h"
          : "d"
        : "";
    const sig = signatureOf(c, names) + where;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(c);
  }
  return out;
}

/* ------------------------------------------------------- quick answers */

function idsRate(model: Model, state: GameState, ids: readonly string[], cards: readonly Card[]): number {
  let total = 0;
  for (const id of ids) {
    const card = cards.find((c) => c.id === id);
    if (card) total += model.rate(state, card);
  }
  return total;
}

/**
 * An answer picked without looking ahead: used inside a search, where a
 * thousand positions each need their Outcome settled. The real decision, when
 * it comes up at the table, is made by `decide`.
 */
export function quickAnswer(model: Model, state: GameState, legal: readonly Command[]): Command {
  const first = legal[0];
  if (!first) throw new Error("strong: nothing legal to answer with");
  const pending: Pending | null = state.pending;
  if (!pending || legal.length === 1) return first;
  switch (pending.kind) {
    case "TakeReward": {
      const deck = model.deck(state, pending.character);
      let best: Card | null = null;
      for (const c of pending.cards) {
        if (!best || model.rate(state, c) > model.rate(state, best)) best = c;
      }
      const wanted = best && model.rate(state, best) > Math.min(deck.meanRate, Math.max(0, deck.worstRate) + 0.01) ? best.id : null;
      return legal.find((c) => c.type === "TAKE_REWARD" && c.cardId === wanted) ?? first;
    }
    case "ChooseGoodStuff": {
      let best: Card | null = null;
      for (const c of pending.options) {
        if (!best || model.rate(state, c) > model.rate(state, best)) best = c;
      }
      return legal.find((c) => c.type === "CHOOSE_CARDS" && c.cardIds.length === 1 && c.cardIds[0] === best?.id) ?? first;
    }
    case "ChooseCards": {
      const taken = pending.levelUp?.taken;
      const mean = model.deck(state, pending.character).meanRate;
      // What a loss of this card is measured against: the card gained, or the deck's average.
      const bar = taken ? model.rate(state, taken) : pending.source === null ? mean * 0.9 : Infinity;
      let pick: Command | null = null;
      let pickRate = Infinity;
      let none: Command | null = null;
      for (const c of legal) {
        if (c.type !== "CHOOSE_CARDS") continue;
        if (c.cardIds.length === 0) {
          none = c;
          continue;
        }
        const r = idsRate(model, state, c.cardIds, pending.options);
        if (r < pickRate) {
          pickRate = r;
          pick = c;
        }
      }
      if (pending.optional && none && (pending.source !== null && !taken ? true : pickRate >= bar)) return none;
      return pick ?? none ?? first;
    }
    case "ChooseExhaust": {
      const deck = model.deck(state, pending.character);
      const hand = new Set(state[pending.character].hand.map((c) => c.id));
      let pick: Command | null = null;
      let pickRate = Infinity;
      for (const c of legal) {
        if (c.type !== "EXHAUST_CARD") continue;
        let r: number;
        if (c.cardId === null) r = deck.meanRate;
        else {
          const card = pending.options.find((o) => o.id === c.cardId);
          r = card ? model.rate(state, card) + (hand.has(card.id) ? 0.2 : 0) : deck.meanRate;
        }
        if (r < pickRate) {
          pickRate = r;
          pick = c;
        }
      }
      return pick ?? first;
    }
    case "ChooseDraw": {
      let pick: Command = first;
      let most = -1;
      for (const c of legal) {
        if (c.type === "CHOOSE_DRAW" && c.count > most) {
          most = c.count;
          pick = c;
        }
      }
      return pick;
    }
    default:
      return first;
  }
}

/* ---------------------------------------------------------- the budget */

export interface Budget {
  /** Engine calls left. */
  left: number;
}

function step(state: GameState, command: Command, budget: Budget): GameState | null {
  budget.left -= 1;
  try {
    const r = execute(state, command);
    return r.ok ? r.state : null;
  } catch {
    return null;
  }
}

function legalOf(state: GameState): readonly Command[] {
  try {
    return legalCommands(state);
  } catch {
    return [];
  }
}

/** Is this a place a turn rests: the next turn's start, or the end of the run? */
const atRest = (s: GameState): boolean => s.phase === "GameOver" || s.phase === "Turn Start" || s.phase === "Play";

/** Outcome and Cleanup, answered quickly, down to the next turn's start. */
export function settle(model: Model, state: GameState, budget: Budget): GameState {
  let s = state;
  for (let i = 0; i < 60 && !atRest(s); i++) {
    const legal = legalOf(s);
    if (legal.length === 0) break;
    const next = step(s, quickAnswer(model, s, legal), budget);
    if (!next) break;
    s = next;
  }
  return s;
}

/* ------------------------------------------------------ the turn search */

interface Node {
  readonly state: GameState;
  readonly parent: Node | null;
  readonly via: Command | null;
  readonly rootSig: string | null;
  readonly score: number;
  /** Which printed lines the pool meets here. */
  readonly met: string;
}

interface Edge {
  readonly node: Node;
  readonly command: Command;
  readonly priority: number;
}

export interface PlanStep {
  /** `visibleKey` of the state the command is for. */
  readonly key: string;
  readonly command: Command;
}

export interface TurnResult {
  readonly command: Command;
  readonly value: number;
  /** Best value found under each root command, by signature. */
  readonly byRoot: ReadonlyMap<string, { readonly command: Command; readonly value: number }>;
  /** The line the best value was found on, root first. */
  readonly line: readonly PlanStep[];
  readonly spent: number;
  /** The most both stats reached together on any position searched: `min(Oomph, Scramble)` at its highest. */
  readonly peakBoth: number;
}

/** A cheap guess at how good a pool is against a room: a met Clearing line, or how far the nearest is. */
function lineScore(room: Room | null, oomph: number, scramble: number): number {
  if (!room) return 0;
  let best = -Infinity;
  for (const challenge of room.challenges) {
    for (const t of challenge.thresholds) {
      if (!t.clears) continue;
      const lack = Math.max(0, t.requires.oomph - oomph) + Math.max(0, t.requires.scramble - scramble);
      const score = lack === 0 ? 40 + 6 * t.effects.length + (t.ascends ? 30 : 0) : -4 * lack;
      if (score > best) best = score;
    }
  }
  return best === -Infinity ? 0 : best;
}

function metOf(state: GameState): string {
  const room = state.activeRoom;
  if (!room) return "";
  const met = metThresholds(state);
  if (met.length === 0) return "";
  let out = "";
  let i = 0;
  for (const challenge of room.challenges) {
    for (const t of challenge.thresholds) {
      if (met.includes(t)) out += `${String(i)},`;
      i++;
    }
  }
  return out;
}

/** How many ways to pay for one card are kept: the cheapest by what the payers are worth. */
const PAYMENTS_KEPT = 2;

/**
 * Best-first over one Play phase. `root` must already be determinized. The
 * search stops when `cap` engine calls are spent or nothing is left.
 */
export function searchTurn(model: Model, root: GameState, budget: Budget, cap: number): TurnResult | null {
  const start = budget.left;
  const softStop = start - Math.floor(cap * 0.8);
  const hardStop = start - cap;
  const seen = new Set<string>([searchKey(root)]);
  const edges: Edge[] = [];
  const waiting: Edge[] = [];
  const byRoot = new Map<string, { command: Command; value: number }>();
  let best: { node: Node; last: Command; value: number } | null = null;
  const rootNames = cardNames(root);
  let peakBoth = 0;

  const leaf = (node: Node, command: Command, after: GameState): void => {
    const value = model.value(settle(model, after, budget));
    const rootSig = node.rootSig ?? signatureOf(command, rootNames);
    const slot = byRoot.get(rootSig);
    if (!slot) byRoot.set(rootSig, { command: node.parent === null ? command : rootCommandOf(node), value });
    else if (value > slot.value) slot.value = value;
    if (!best || value > best.value) best = { node, last: command, value };
  };

  const rootCommandOf = (node: Node): Command => {
    let walk = node;
    while (walk.parent && walk.parent.parent && walk.via) walk = walk.parent;
    return walk.via as Command;
  };

  const run = (edge: Edge): void => {
    const next = step(edge.node.state, edge.command, budget);
    if (!next) return;
    const node = edge.node;
    if (next.phase !== "Play") {
      leaf(node, edge.command, next);
      return;
    }
    const key = searchKey(next);
    if (seen.has(key)) return;
    seen.add(key);
    const rootSig = node.rootSig ?? signatureOf(edge.command, rootNames);
    open({ state: next, parent: node, via: edge.command, rootSig, score: edge.priority, met: next.pending ? node.met : metOf(next) });
  };

  const open = (node: Node): void => {
    const state = node.state;
    const legal = distinct(state, legalOf(state));
    if (state.pending) {
      for (const command of legal) edges.push({ node, command, priority: node.score + 5 });
      return;
    }
    const pool = statPool(state);
    peakBoth = Math.max(peakBoth, Math.min(pool.oomph, pool.scramble));
    const cards = state.Red.hand.length + state.Gray.hand.length;
    const eager = node.parent === null || node.met !== node.parent.met;
    const plays = new Map<string, Edge[]>();
    for (const command of legal) {
      if (command.type !== "PLAY_CARD") {
        // A command that is not a play ends the phase today; scored now or when budget is spare.
        const edge = { node, command, priority: node.score };
        if (eager) run(edge);
        else waiting.push(edge);
        continue;
      }
      const hand = state[command.character].hand;
      const card = hand.find((c) => c.id === command.cardId);
      if (!card) continue;
      const gain = contributionOf(state, { owner: command.character, card });
      const worth = model.worth.of(state, card);
      let paid = 0;
      for (const id of command.payWith) {
        const payer = state.Red.hand.find((c) => c.id === id) ?? state.Gray.hand.find((c) => c.id === id);
        if (payer) paid += model.rate(state, payer);
      }
      const priority =
        lineScore(state.activeRoom, pool.oomph + gain.oomph, pool.scramble + gain.scramble) +
        (cards - 1 - command.payWith.length) +
        2 * worth.draws -
        0.3 * paid;
      const slot = `${command.character}|${card.name}`;
      const list = plays.get(slot) ?? [];
      list.push({ node, command, priority });
      plays.set(slot, list);
    }
    for (const list of plays.values()) {
      list.sort((a, b) => b.priority - a.priority);
      for (const edge of list.slice(0, PAYMENTS_KEPT)) edges.push(edge);
    }
  };

  const take = (from: Edge[]): Edge => {
    let at = 0;
    for (let i = 1; i < from.length; i++) {
      if ((from[i] as Edge).priority > (from[at] as Edge).priority) at = i;
    }
    const edge = from[at] as Edge;
    from[at] = from[from.length - 1] as Edge;
    from.pop();
    return edge;
  };

  open({ state: root, parent: null, via: null, rootSig: null, score: 0, met: root.pending ? "" : metOf(root) });
  while (edges.length > 0 && budget.left > softStop) run(take(edges));
  while (waiting.length > 0 && budget.left > hardStop) run(take(waiting));
  while (edges.length > 0 && budget.left > hardStop) run(take(edges));

  const found = best as { node: Node; last: Command; value: number } | null;
  if (!found) return null;
  const line: PlanStep[] = [{ key: visibleKey(found.node.state), command: found.last }];
  let walk: Node = found.node;
  while (walk.parent && walk.via) {
    line.unshift({ key: visibleKey(walk.parent.state), command: walk.via });
    walk = walk.parent;
  }
  const first = line[0] as PlanStep;
  return { command: first.command, value: found.value, byRoot, line, spent: start - budget.left, peakBoth };
}
