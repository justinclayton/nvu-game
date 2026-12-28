/* The Play phase: talk through a few ways to play the hand, pick one, play its first card.
 *
 * A "line" is a sequence of plays aimed at one printed threshold of the room
 * in front of the pair. The pair thinks of `params.lines` of them. Each is
 * built card by card off the printed faces, misread by `cardNoise`, backing
 * up from a dead end only while `params.effort` lasts. With them goes the
 * line of playing nothing more. Each line is then carried to the end of the
 * turn on the copy of the table and judged by what it wins and loses,
 * misjudged by `evalNoise`. Nothing past the end of this turn is looked at.
 */

import type { Rng } from "../../rng";
import type { NoviceParams } from "./levels";
import { gaussian } from "./noise";
import { answer, settle } from "./pending";
import {
  digest,
  legal as legalOf,
  linesOf,
  poolOf,
  tryExecute,
  type Card,
  type Command,
  type GameState,
  type Stats,
} from "./port";
import { changeValue, printedToward, shortfall, sizeOf, VALUES } from "./value";

type Play = Extract<Command, { type: "PLAY_CARD" }>;

const isPlay = (c: Command): c is Play => c.type === "PLAY_CARD";
const isEnd = (c: Command): boolean => c.type === "END_PLAY";

function findCard(state: GameState, id: string): Card | undefined {
  return state.Red.hand.find((c) => c.id === id) ?? state.Gray.hand.find((c) => c.id === id);
}

/**
 * What a card is worth holding on to while the turn still needs `need`. A
 * pair that pays carelessly keeps the big number; a careful one keeps the
 * card that gives most for the cards it takes to play.
 */
function keepWorth(card: Card, need: Stats, params: NoviceParams): number {
  const toward = printedToward(card, need);
  const perCard = (2 * toward) / (1 + card.cost);
  return (
    (1 - params.payCare) * toward + params.payCare * perCard + 0.2 * (card.oomph + card.scramble) + (card.cost === 0 ? 0.3 : 0)
  );
}

/** The ways to pay for one card, the one that gives up least first, as far as the pair can tell. */
function paymentsByCost(
  state: GameState,
  ways: readonly Play[],
  need: Stats,
  params: NoviceParams,
  rng: Rng,
  tag: string,
): readonly Play[] {
  if (ways.length < 2) return ways;
  const slop = (1 - params.payCare) * 1.5;
  const priced = ways.map((way) => {
    let cost = 0;
    for (const id of way.payWith) {
      const card = findCard(state, id);
      cost += (card ? keepWorth(card, need, params) : 0) + slop * Math.abs(gaussian(rng, `${tag}:pay:${id}`));
    }
    return { way, cost };
  });
  priced.sort((a, b) => a.cost - b.cost);
  return priced.map((x) => x.way);
}

/** A pair working a line out this hard also asks "what if we paid with something else". */
const SECOND_PAYMENT_FROM = 40;

interface Candidate {
  readonly command: Command;
  readonly paid: number;
  /** A play that adds nothing itself, made to let the partner play (Lockstep). */
  readonly filler: boolean;
  readonly guess: number;
}

/** What a card looks like it would add before it is played: its printed numbers, and a hunch for a card whose worth is in its text. */
function looksLike(card: Card | undefined, need: Stats): number {
  if (!card) return 0.5;
  const printed = printedToward(card, need);
  if (printed > 0) return printed;
  if (card.conditionalStat) return 2.5;
  return card.text.length > 0 && card.kind !== "bad_stuff" ? 0.6 : 0;
}

/**
 * The moves worth trying next toward `target`, most promising first as the
 * pair reads the cards. Nothing is executed here: the order comes off the
 * printed faces, misread by `cardNoise`.
 */
function candidates(
  state: GameState,
  target: Stats,
  params: NoviceParams,
  rng: Rng,
  tag: string,
  afterFiller: boolean,
): readonly Candidate[] {
  const options = legalOf(state);
  const need = shortfall(poolOf(state), target);
  const byCard = new Map<string, Play[]>();
  const out: (Candidate & { readonly order: number })[] = [];
  let unnamed = 0;
  for (const c of options) {
    if (isPlay(c)) {
      const key = `${c.character}:${c.cardId}`;
      const list = byCard.get(key);
      if (list) list.push(c);
      else byCard.set(key, [c]);
    } else if (!isEnd(c) && unnamed < 6) {
      // A move this player has no name for: tried like any play, and kept if it helps.
      out.push({ command: c, paid: 0, filler: false, guess: 0.5, order: 0.5 - unnamed * 0.01 });
      unnamed += 1;
    }
  }
  const fillers: (Candidate & { readonly order: number })[] = [];
  for (const [key, ways] of byCard) {
    const payments = paymentsByCost(state, ways, need, params, rng, tag);
    const play = payments[0] as Play;
    const card = findCard(state, play.cardId);
    const guess = looksLike(card, need);
    const paid = play.payWith.length;
    if (guess > 0) {
      const order = guess - 0.4 * paid + params.cardNoise * gaussian(rng, `${tag}:${key}`);
      out.push({ command: play, paid, filler: false, guess, order });
      const other = payments[1];
      if (other && params.effort >= SECOND_PAYMENT_FROM) {
        out.push({ command: other, paid, filler: false, guess, order: order - 4 });
      }
    } else {
      fillers.push({
        command: play,
        paid,
        filler: true,
        guess: 0,
        order: -paid - (card ? keepWorth(card, need, params) : 0),
      });
    }
  }
  out.sort((a, b) => b.order - a.order);
  // A card that adds nothing is worth playing only to open the way for one that does:
  // when a hand still holds help for this line that the rules will not let it play right now.
  if (!afterFiller && fillers.length > 0) {
    const playable = new Set([...byCard.keys()].map((k) => k.slice(k.indexOf(":") + 1)));
    const stuck = [...state.Red.hand, ...state.Gray.hand].some(
      (card) => printedToward(card, need) > 0 && !playable.has(card.id),
    );
    if (stuck) {
      fillers.sort((a, b) => b.order - a.order);
      out.push(...fillers.slice(0, 2));
    }
  }
  return out;
}

/** Past this many plays a line stops growing; no hand plays more. */
const LONGEST_LINE = 9;

interface Line {
  /** The first move of the line, or null for "play nothing more". */
  readonly first: Command | null;
  readonly end: GameState;
  readonly plays: number;
}

/**
 * One way of playing toward `target`: follow the most promising card, and
 * the next, until the line is met. When a path runs dry the pair backs up
 * and tries the next card, for as long as `effort` lasts; with little effort
 * this is the first idea and nothing else. What comes back is the path that
 * got closest.
 */
function buildLine(state: GameState, target: Stats, params: NoviceParams, rng: Rng, tag: string): Line {
  let effort = params.effort;
  let best: Line & { readonly short: number } = {
    first: null,
    end: state,
    plays: 0,
    short: sizeOf(shortfall(poolOf(state), target)),
  };
  const visit = (s: GameState, first: Command | null, plays: number, afterFiller: boolean): boolean => {
    const short = sizeOf(shortfall(poolOf(s), target));
    if (!afterFiller && (short < best.short || (short === best.short && plays < best.plays))) {
      best = { first, end: s, plays, short };
    }
    if (short === 0) return true;
    if (plays >= LONGEST_LINE) return false;
    const hand = s.Red.hand.length + s.Gray.hand.length;
    for (const move of candidates(s, target, params, rng, tag, afterFiller)) {
      if (effort <= 0) return false;
      effort -= 1;
      const step = tryExecute(s, move.command);
      if (!step) continue;
      const after = settle(step.state, params, rng);
      const toward = short - sizeOf(shortfall(poolOf(after), target));
      const drew = after.Red.hand.length + after.Gray.hand.length - (hand - 1 - move.paid);
      if (toward <= 0 && drew <= 0 && !move.filler) continue;
      if (visit(after, first ?? move.command, plays + 1, move.filler)) return true;
    }
    return false;
  };
  visit(state, null, 0, false);
  return best;
}

/** Carry a line to the end of the turn on the copy: pass, then answer whatever the Outcome asks. */
function finishTurn(state: GameState, params: NoviceParams, rng: Rng): { state: GameState; events: readonly { type: string }[] } {
  let s = state;
  const events: { type: string }[] = [];
  for (let i = 0; i < 24; i++) {
    if (s.outcome !== null || s.phase === "GameOver") break;
    if (s.floor !== state.floor || s.turn !== state.turn) break;
    const options = legalOf(s);
    if (options.length === 0 || options.some((c) => c.type === "FLIP_ROOM")) break;
    if (i > 0 && s.pending === null && s.phase === "Turn Start") break;
    const command =
      s.pending === null ? (options.find(isEnd) ?? options[options.length - 1]) : answer(s, options, params, rng, true);
    if (!command) break;
    const step = tryExecute(s, command);
    if (!step) break;
    events.push(...step.events);
    s = step.state;
  }
  return { state: s, events };
}

function judge(start: GameState, line: Line, params: NoviceParams, rng: Rng, tag: string): number {
  const done = finishTurn(line.end, params, rng);
  const what = digest(done.events as Parameters<typeof digest>[0]);
  let score = changeValue(start, done.state, params, what.ascended);
  if (what.ascended) score += VALUES.ascend;
  if (what.cleared || what.ascended) {
    score += VALUES.clear;
  } else {
    // Cards put down for nothing feel wasted, unless the pair has seen that a
    // hand held through a Flee is the same hand that just fell short.
    const held = done.state.Red.hand.length + done.state.Gray.hand.length;
    score -= line.plays * VALUES.wasted * (1 - params.cycleSense);
    score -= held * params.cycleSense * (VALUES.stale + VALUES.kept * params.payCare);
  }
  return score + params.evalNoise * gaussian(rng, `${tag}:judge`);
}

/** The thresholds worth aiming at, easiest first, and last of all "everything on the card". */
function targetsOf(state: GameState): readonly Stats[] {
  const room = state.activeRoom;
  if (!room) return [];
  const pool = poolOf(state);
  const open = linesOf(room)
    .map((l) => l.requires)
    .filter((r) => sizeOf(shortfall(pool, r)) > 0);
  const seen = new Set<string>();
  const unique = open.filter((r) => {
    const key = `${r.oomph}/${r.scramble}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  unique.sort((a, b) => sizeOf(shortfall(pool, a)) - sizeOf(shortfall(pool, b)));
  if (unique.length > 1) {
    const all = {
      oomph: Math.max(...unique.map((r) => r.oomph)),
      scramble: Math.max(...unique.map((r) => r.scramble)),
    };
    if (!seen.has(`${all.oomph}/${all.scramble}`)) unique.push(all);
  }
  return unique;
}

/** One way of playing the hand the pair weighed, for a report or a test to read. */
export interface Weighed {
  /** The line's first move; null is "play nothing more". */
  readonly first: Command | null;
  readonly plays: number;
  /** What the pool would read when the line is played out. */
  readonly pool: Stats;
  readonly score: number;
}

/** Every line the pair weighs this move, in the order they thought of them. */
export function weighPlay(state: GameState, legal: readonly Command[], params: NoviceParams, rng: Rng): readonly Weighed[] {
  const stop = legal.find(isEnd);
  const targets = targetsOf(state);
  const lines: { line: Line; tag: string }[] = [];
  if (stop) lines.push({ line: { first: null, end: state, plays: 0 }, tag: "stop" });
  if (targets.length > 0) {
    for (let i = 0; i < params.lines; i++) {
      const target = targets[i % targets.length] as Stats;
      const tag = `line${i}`;
      const line = buildLine(state, target, params, rng, tag);
      if (line.first) lines.push({ line, tag });
    }
  }
  return lines.map(({ line, tag }) => ({
    first: line.first,
    plays: line.plays,
    pool: poolOf(line.end),
    score: judge(state, line, params, rng, tag),
  }));
}

/** One move of the Play phase. `rng` is the turn's seed: the same seed thinks the same thoughts. */
export function choosePlay(state: GameState, legal: readonly Command[], params: NoviceParams, rng: Rng): Command {
  const stop = legal.find(isEnd);
  let best: Command | null = null;
  let bestScore = -Infinity;
  for (const line of weighPlay(state, legal, params, rng)) {
    if (line.score > bestScore + 1e-9) {
      bestScore = line.score;
      best = line.first ?? stop ?? null;
    }
  }
  const fallback = best ?? stop ?? legal[0];
  if (!fallback) throw new Error("novice: the Play phase offered nothing");
  return fallback;
}
