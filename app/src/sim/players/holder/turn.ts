/* One Play phase, planned the way a person holding Good Stuff plans it.
 *
 * A person reads the room's lines, reads the two hands, and works out which
 * cards to play and which to pay with so the pool meets a line and the cards
 * worth keeping stay in hand. That sum needs no engine: each card in hand is
 * kept, played or paid with, and a hand is small enough to try every way.
 * `sketches` does that sum for each line (and each pair of lines) the room
 * prints, off numbers the engine reads out for the table as it is now
 * (`contributionOf`, `costOf`, the pool).
 *
 * A sketch is only arithmetic: it does not know what a card's text does. So
 * each sketch is then played out on the copy of the table through `execute`,
 * and scored by the model like any other line. The strong player's search runs
 * beside it for what the arithmetic cannot see (a draw, a free play), and the
 * best line found either way is the plan.
 */

import { execute } from "@domain/engine";
import { contributionOf, costOf, statPool } from "@domain/queries";
import type { Card, CardId, Character, Command, GameState, Room } from "@domain/types";
import { legalCommands } from "../../moves";
import { visibleKey } from "../strong/determinize";
import { quickAnswer, searchTurn, settle, type Budget, type PlanStep } from "../strong/search";
import type { HolderModel } from "./model";

export interface TurnPlan {
  readonly command: Command;
  readonly value: number;
  /** The whole line, root first. */
  readonly line: readonly PlanStep[];
}

const CHARS: readonly Character[] = ["Red", "Gray"];

/** What a card in hand would do, read for the table as it is. */
interface Option {
  readonly card: Card;
  /** Pool change if played: what it adds, less what holding it was giving. */
  readonly playO: number;
  readonly playS: number;
  /** Pool change if it leaves the hand without being played. */
  readonly leaveO: number;
  readonly leaveS: number;
  readonly cost: number;
  readonly canPay: boolean;
  /** What the hand loses when the card leaves it. */
  readonly loss: number;
}

/** One way to use a hand: the pool change, the plays, and what it gives up. */
interface Use {
  readonly o: number;
  readonly s: number;
  readonly plays: number;
  readonly loss: number;
  readonly played: readonly Card[];
  readonly paid: readonly Card[];
}

/** Hands larger than this have their dearest cards left out of the sum: they are kept. */
const MOST_CARDS = 9;

function optionsOf(model: HolderModel, state: GameState, c: Character): Option[] {
  const mean = model.deck(state, c).meanRate;
  const w = model.holder;
  const out: Option[] = [];
  for (const card of state[c].hand) {
    const worth = model.worth.of(state, card);
    const gain = contributionOf(state, { owner: c, card });
    const held = worth.heldOomph + worth.heldScramble;
    const loss = worth.dead
      ? -3 * w.bad
      : held > 0
        ? (w.standing - w.owned) * held + w.balance * Math.min(3, held)
        : Math.max(0, w.hand * (worth.rate - mean)) + 0.05;
    out.push({
      card,
      playO: gain.oomph - worth.heldOomph,
      playS: gain.scramble - worth.heldScramble,
      leaveO: -worth.heldOomph,
      leaveS: -worth.heldScramble,
      cost: Math.max(0, costOf(state, c, card)),
      canPay: !worth.dead && !/can't be used to pay/i.test(card.text),
      loss,
    });
  }
  // The dearest cards to lose are the first to be kept out of the sum.
  out.sort((a, b) => a.loss - b.loss);
  return out.slice(0, MOST_CARDS);
}

/** Every way to keep, play or pay with each card of one hand, with the worse of two equal ones dropped. */
function usesOf(options: readonly Option[], perPlay: number, perPlayedCard: number): Use[] {
  const best = new Map<string, Use>();
  const played: Card[] = [];
  const paid: Card[] = [];
  // A payment may come before the card it pays for in the order walked, so the debt may run either way.
  const walk = (i: number, o: number, s: number, owed: number, loss: number): void => {
    if (Math.abs(owed) > options.length - i) return;
    if (i === options.length) {
      if (owed !== 0) return;
      const key = `${String(o)},${String(s)},${String(played.length)}`;
      const known = best.get(key);
      if (!known || loss < known.loss) best.set(key, { o, s, plays: played.length, loss, played: [...played], paid: [...paid] });
      return;
    }
    const x = options[i] as Option;
    walk(i + 1, o, s, owed, loss);
    played.push(x.card);
    walk(i + 1, o + x.playO, s + x.playS, owed + x.cost, loss + x.loss + perPlay + perPlayedCard);
    played.pop();
    if (x.canPay) {
      paid.push(x.card);
      walk(i + 1, o + x.leaveO, s + x.leaveS, owed - 1, loss + x.loss);
      paid.pop();
    }
  };
  walk(0, 0, 0, 0, 0);
  // Drop a use another beats on every count.
  const all = [...best.values()].sort((a, b) => a.loss - b.loss);
  const kept: Use[] = [];
  for (const u of all) {
    if (!kept.some((k) => k.o >= u.o && k.s >= u.s && k.plays === u.plays && k.loss <= u.loss)) kept.push(u);
  }
  return kept;
}

interface Sketch {
  readonly red: Use;
  readonly gray: Use;
  readonly loss: number;
}

/** The pool each line of the room asks for, and each pair of lines from different challenges. */
function goalsOf(room: Room): { oomph: number; scramble: number }[] {
  const lines = room.challenges.map((c) => c.thresholds.map((t) => t.requires));
  const out = new Map<string, { oomph: number; scramble: number }>();
  const add = (g: { oomph: number; scramble: number }): void => void out.set(`${String(g.oomph)},${String(g.scramble)}`, g);
  lines.flat().forEach(add);
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      for (const a of lines[i] ?? []) {
        for (const b of lines[j] ?? []) add({ oomph: Math.max(a.oomph, b.oomph), scramble: Math.max(a.scramble, b.scramble) });
      }
    }
  }
  return [...out.values()];
}

/** The cheapest way, by the arithmetic, to meet each goal the hands can meet. */
function sketches(model: HolderModel, state: GameState): Sketch[] {
  const room = state.activeRoom;
  if (!room) return [];
  const keywords = room.keywords as readonly string[];
  const w = model.holder;
  // What a play costs beyond the card: a card off the deck (Heavy), the card itself (Draining).
  const perPlay = keywords.includes("Heavy") ? state.rules.heavyExhaust * (w.exhausted + 0.6) : 0;
  const perPlayedCard = keywords.includes("Draining") ? w.exhausted + 0.6 : 0;
  const red = usesOf(optionsOf(model, state, "Red"), perPlay, perPlayedCard);
  const gray = usesOf(optionsOf(model, state, "Gray"), perPlay, perPlayedCard);
  const pool = statPool(state);
  const inZone = state.playZone.length;
  const room3 = keywords.includes("Cap") ? state.rules.capLimit - inZone : Infinity;
  const lockstep = keywords.includes("Lockstep");
  const out: Sketch[] = [];
  for (const goal of goalsOf(room)) {
    let best: Sketch | null = null;
    for (const r of red) {
      for (const g of gray) {
        if (pool.oomph + r.o + g.o < goal.oomph || pool.scramble + r.s + g.s < goal.scramble) continue;
        if (r.plays + g.plays > room3) continue;
        if (lockstep && Math.abs(r.plays - g.plays) > 1) continue;
        const loss = r.loss + g.loss;
        if (!best || loss < best.loss) best = { red: r, gray: g, loss };
      }
    }
    if (best && !out.some((s) => s.red === best?.red && s.gray === best.gray)) out.push(best);
  }
  return out;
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

/** Plays a sketch out on the copy. Null when the table would not have it. */
function playOut(model: HolderModel, root: GameState, sketch: Sketch, budget: Budget): TurnPlan | null {
  const line: PlanStep[] = [];
  let s = root;
  const todo: Record<Character, Card[]> = { Red: [...sketch.red.played], Gray: [...sketch.gray.played] };
  const purse: Record<Character, Card[]> = { Red: [...sketch.red.paid], Gray: [...sketch.gray.paid] };
  // Cheap cards first: a card that costs nothing may make the next one cheaper, never dearer.
  for (const c of CHARS) todo[c].sort((a, b) => a.cost - b.cost);
  let last: Character | null = s.thisTurn.lastPlayer;
  const take = (command: Command): boolean => {
    const next = step(s, command, budget);
    if (!next) return false;
    line.push({ key: visibleKey(s), command });
    s = next;
    return true;
  };
  for (let guard = 0; guard < 40 && todo.Red.length + todo.Gray.length > 0; guard++) {
    // Whoever has more left goes next, and not the same player twice when both still have cards.
    const order: Character[] = todo.Red.length >= todo.Gray.length ? ["Red", "Gray"] : ["Gray", "Red"];
    const who = order.find((c) => todo[c].length > 0 && (c !== last || todo[c === "Red" ? "Gray" : "Red"].length === 0)) ?? order[0];
    if (!who) return null;
    const card = todo[who].shift();
    if (!card) return null;
    const hand = s[who].hand;
    if (!hand.some((x) => x.id === card.id)) return null;
    const cost = Math.max(0, costOf(s, who, card));
    const payWith: CardId[] = [];
    while (payWith.length < cost) {
      const payer = purse[who].shift();
      if (!payer) return null;
      if (s[who].hand.some((x) => x.id === payer.id)) payWith.push(payer.id);
    }
    if (!take({ type: "PLAY_CARD", character: who, cardId: card.id, payWith })) return null;
    last = who;
    // A card that asks something is answered the quick way, as the search would.
    for (let i = 0; i < 12 && s.pending && s.phase === "Play"; i++) {
      const legal = legalOf(s);
      if (legal.length === 0 || !take(quickAnswer(model, s, legal))) return null;
    }
    if (s.phase !== "Play") return null;
  }
  const end = legalOf(s).find((c) => c.type === "END_PLAY");
  if (!end) return null;
  const after = step(s, end, budget);
  if (!after) return null;
  line.push({ key: visibleKey(s), command: end });
  const value = model.value(settle(model, after, budget));
  const first = line[0];
  return first ? { command: first.command, value, line } : null;
}

/**
 * The best line found for this Play phase. `root` must already be
 * determinized. `cap` is the engine calls the strong player's search may
 * spend beside the sketches.
 */
export function planTurn(model: HolderModel, root: GameState, budget: Budget, cap: number, sketch = true): TurnPlan | null {
  let best: TurnPlan | null = null;
  if (sketch && !root.pending && root.phase === "Play") {
    for (const sketch of sketches(model, root)) {
      const plan = playOut(model, root, sketch, budget);
      if (plan && (!best || plan.value > best.value)) best = plan;
    }
  }
  const found = searchTurn(model, root, budget, cap);
  if (found && (!best || found.value > best.value)) best = { command: found.command, value: found.value, line: found.line };
  return best;
}
