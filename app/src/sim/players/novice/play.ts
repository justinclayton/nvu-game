/* The Play phase: talk through a few ways to play the hand, pick one, play its first card.
 *
 * A "line" is a sequence of plays aimed at one printed threshold of the room
 * in front of the pair. The pair thinks of `params.lines` of them, each built
 * card by card with a noisy eye for which card helps most, plus the line of
 * playing nothing more. Each line is then carried to the end of the turn on
 * the copy of the table and judged by what it wins and loses. Nothing past
 * the end of this turn is looked at.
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

/** What a card is worth holding on to while the turn still needs `need`. */
const keepWorth = (card: Card, need: Stats): number =>
  printedToward(card, need) + 0.2 * (card.oomph + card.scramble) + (card.cost === 0 ? 0.3 : 0);

/** Of the ways to pay for one card, the one that gives up least, as far as the pair can tell. */
function cheapestPayment(
  state: GameState,
  ways: readonly Play[],
  need: Stats,
  params: NoviceParams,
  rng: Rng,
  tag: string,
): Play {
  let best = ways[0] as Play;
  let bestCost = Infinity;
  const slop = (1 - params.payCare) * 1.5;
  for (const way of ways) {
    let cost = 0;
    for (const id of way.payWith) {
      const card = findCard(state, id);
      cost += (card ? keepWorth(card, need) : 0) + slop * Math.abs(gaussian(rng, `${tag}:pay:${id}`));
    }
    if (cost < bestCost - 1e-9) {
      best = way;
      bestCost = cost;
    }
  }
  return best;
}

interface Candidate {
  readonly command: Command;
  readonly state: GameState;
  readonly score: number;
}

/** The next step of a line: the play (or any other offered move) that seems to close most of `target`. */
function nextStep(
  state: GameState,
  target: Stats,
  params: NoviceParams,
  rng: Rng,
  tag: string,
): Candidate | null {
  const options = legalOf(state);
  const need = shortfall(poolOf(state), target);
  const before = sizeOf(need);
  const handBefore = state.Red.hand.length + state.Gray.hand.length;

  const byCard = new Map<string, Play[]>();
  const others: Command[] = [];
  for (const c of options) {
    if (isPlay(c)) {
      const key = `${c.character}:${c.cardId}`;
      const list = byCard.get(key);
      if (list) list.push(c);
      else byCard.set(key, [c]);
    } else if (!isEnd(c)) {
      // A move this player has no name for: tried like any play.
      others.push(c);
    }
  }
  const moves: { command: Command; label: string; paid: number }[] = [];
  for (const [key, ways] of byCard) {
    const play = cheapestPayment(state, ways, need, params, rng, tag);
    moves.push({ command: play, label: key, paid: play.payWith.length });
  }
  others.slice(0, 6).forEach((command, i) => moves.push({ command, label: `${command.type}:${i}`, paid: 0 }));

  let best: Candidate | null = null;
  for (const move of moves) {
    const step = tryExecute(state, move.command);
    if (!step) continue;
    const after = settle(step.state, params, rng);
    const toward = before - sizeOf(shortfall(poolOf(after), target));
    const handAfter = after.Red.hand.length + after.Gray.hand.length;
    const drew = Math.max(0, handAfter - (handBefore - 1 - move.paid));
    const lost = isPlay(move.command) ? 0 : Math.min(0, changeValue(state, after, params, false));
    if (toward <= 0 && drew === 0) continue;
    const score =
      toward + 0.7 * drew + lost - 0.4 * move.paid + params.cardNoise * gaussian(rng, `${tag}:${move.label}`);
    if (!best || score > best.score + 1e-9) best = { command: move.command, state: after, score };
  }
  return best;
}

/** Past this many plays a line stops growing; no hand plays more. */
const LONGEST_LINE = 8;

interface Line {
  /** The first move of the line, or null for "play nothing more". */
  readonly first: Command | null;
  readonly end: GameState;
  readonly plays: number;
}

function buildLine(state: GameState, target: Stats, params: NoviceParams, rng: Rng, tag: string): Line {
  let s = state;
  let first: Command | null = null;
  let plays = 0;
  while (plays < LONGEST_LINE && sizeOf(shortfall(poolOf(s), target)) > 0) {
    const step = nextStep(s, target, params, rng, tag);
    if (!step) break;
    first ??= step.command;
    s = step.state;
    plays += 1;
  }
  return { first, end: s, plays };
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
  if (what.cleared || what.ascended) score += VALUES.clear;
  else score -= line.plays * VALUES.wasted;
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

/** One move of the Play phase. `rng` is the turn's seed: the same seed thinks the same thoughts. */
export function choosePlay(state: GameState, legal: readonly Command[], params: NoviceParams, rng: Rng): Command {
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
  let best: Command | null = null;
  let bestScore = -Infinity;
  for (const { line, tag } of lines) {
    const score = judge(state, line, params, rng, tag);
    if (score > bestScore + 1e-9) {
      bestScore = score;
      best = line.first ?? stop ?? null;
    }
  }
  const fallback = best ?? stop ?? legal[0];
  if (!fallback) throw new Error("novice: the Play phase offered nothing");
  return fallback;
}
