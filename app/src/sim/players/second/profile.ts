/* What a card does, learned by playing it on a test bench.
 *
 * The player has no table of card names. To judge a card it has never seen, it
 * builds a small Play-phase state out of the real one (same rules, same
 * fields), puts the card in its owner's hand among blank filler cards, and
 * asks the engine: what does the pool read while it is held, what does it cost,
 * and after `execute` plays it, what did the pool gain, how many cards came
 * into hand, how many were Exhausted. The answers are the card's profile.
 *
 * The bench has the partner already two cards into the turn, because that is
 * when most cards are played and it is what "if your partner played a card"
 * lines look at. A card the bench cannot play keeps its printed numbers.
 */

import { execute } from "@domain/engine";
import { costOf, statPool } from "@domain/queries";
import { emptyTurnRecord } from "@domain/setup";
import type { Card, Character, GameState, PlayerState, Room } from "@domain/types";
import { other } from "@domain/verbs";
import { legalCommands } from "../../moves";

export interface Profile {
  /** Cards discarded to play it, on the bench. */
  readonly cost: number;
  /** What playing it adds to the pool. */
  readonly oomph: number;
  readonly scramble: number;
  /** What merely holding it adds to the pool (negative for a burden). */
  readonly heldOomph: number;
  readonly heldScramble: number;
  /** Cards that came into either hand because it was played. */
  readonly draws: number;
  /** Cards it sent to an Exhaust pile. */
  readonly exhausts: number;
  /** It can neither pay for a card nor add to the pool. */
  readonly dead: boolean;
}

const BENCH_ROOM: Room = {
  id: "second-player-bench" as Room["id"],
  name: "Bench",
  kind: "room",
  tier: 1,
  flavor: "",
  text: "",
  keywords: [],
  challenges: [],
  flee: { text: "", clears: false, effects: [] },
};

function filler(owner: Character, n: number, oomph: number, scramble: number, cost: number): Card {
  return {
    id: `second-player-filler-${owner}-${String(n)}` as Card["id"],
    name: "\u0000filler",
    set: "official",
    kind: "player",
    owner,
    rarity: null,
    cost,
    oomph,
    scramble,
    conditionalStat: false,
    starter: false,
    text: "",
  };
}

const HAND_FILL = 4;
const DECK_FILL = 8;

function benchPlayer(owner: Character, first: number, hand: readonly Card[]): PlayerState {
  return {
    deck: Array.from({ length: DECK_FILL }, (_, i) => filler(owner, first + i, 0, 0, 0)),
    hand,
    discard: [],
    exhaust: [],
    down: false,
    drewThisTurn: 0,
  };
}

function bench(state: GameState, owner: Character, card: Card | null): GameState {
  const partner = other(owner);
  const fill = Array.from({ length: HAND_FILL }, (_, i) => filler(owner, 100 + i, 0, 0, 0));
  const mine = benchPlayer(owner, 200, card ? [card, ...fill] : fill);
  const theirs = benchPlayer(
    partner,
    300,
    Array.from({ length: HAND_FILL + 1 }, (_, i) => filler(partner, 400 + i, 0, 0, 0)),
  );
  return {
    ...state,
    phase: "Play",
    pending: null,
    unfinishedPlay: null,
    resolution: null,
    outcome: null,
    activeRoom: BENCH_ROOM,
    playZone: [
      { owner: partner, card: filler(partner, 500, 1, 1, 1) },
      { owner: partner, card: filler(partner, 501, 1, 1, 1) },
    ],
    scrapyard: [],
    thisTurn: { ...emptyTurnRecord(), lastPlayer: partner },
    Red: owner === "Red" ? mine : theirs,
    Gray: owner === "Gray" ? mine : theirs,
  };
}

const printed = (card: Card): Profile => ({
  cost: card.cost,
  oomph: card.kind === "bad_stuff" ? 0 : card.oomph,
  scramble: card.kind === "bad_stuff" ? 0 : card.scramble,
  heldOomph: 0,
  heldScramble: 0,
  draws: 0,
  exhausts: 0,
  dead: card.kind === "bad_stuff",
});

function measure(state: GameState, card: Card): Profile {
  const owner: Character = card.owner ?? "Red";
  const empty = statPool(bench(state, owner, null));
  const held = bench(state, owner, card);
  const holding = statPool(held);
  const cost = costOf(held, owner, card);
  const payWith = held[owner].hand
    .filter((c) => c.id !== card.id)
    .slice(0, cost)
    .map((c) => c.id);
  let result = execute(held, { type: "PLAY_CARD", character: owner, cardId: card.id, payWith });
  if (!result.ok) return { ...printed(card), heldOomph: holding.oomph - empty.oomph, heldScramble: holding.scramble - empty.scramble };
  // A card that asks something is answered with the first thing on offer: take the draw, make the choice.
  for (let asked = 0; asked < 8 && result.ok && result.state.pending && result.state.phase === "Play"; asked++) {
    const offered = legalCommands(result.state);
    const draws = offered.filter((c) => c.type === "CHOOSE_DRAW").sort((a, b) => (b.type === "CHOOSE_DRAW" ? b.count : 0) - (a.type === "CHOOSE_DRAW" ? a.count : 0));
    const answer = draws[0] ?? offered[0];
    if (!answer) break;
    const next = execute(result.state, answer);
    if (!next.ok) break;
    result = next;
  }
  const after = result.state;
  const pool = statPool(after);
  const handsBefore = HAND_FILL + (HAND_FILL + 1) - cost;
  const draws = after.Red.hand.length + after.Gray.hand.length - handsBefore;
  const exhausts = after.Red.exhaust.length + after.Gray.exhaust.length;
  const stuck = card.kind === "bad_stuff";
  return {
    cost,
    oomph: stuck ? 0 : pool.oomph - empty.oomph,
    scramble: stuck ? 0 : pool.scramble - empty.scramble,
    heldOomph: holding.oomph - empty.oomph,
    heldScramble: holding.scramble - empty.scramble,
    draws: Math.max(-2, Math.min(4, draws)),
    exhausts: Math.max(0, exhausts),
    dead: stuck,
  };
}

/** A card's profile, measured once per card face and remembered. */
export class Profiles {
  private readonly known = new Map<string, Profile>();
  private seen = new WeakMap<Card, Profile>();
  /** A heap of cards' average turn, remembered by the evaluator. */
  readonly outputs = new Map<string, { readonly oomph: number; readonly scramble: number }>();

  of(state: GameState, card: Card): Profile {
    const quick = this.seen.get(card);
    if (quick) return quick;
    const profile = this.measured(state, card);
    this.seen.set(card, profile);
    return profile;
  }

  private measured(state: GameState, card: Card): Profile {
    const key = `${card.name}|${String(card.cost)}|${String(card.oomph)}|${String(card.scramble)}`;
    const found = this.known.get(key);
    if (found) return found;
    let profile: Profile;
    try {
      profile = measure(state, card);
    } catch {
      profile = printed(card);
    }
    this.known.set(key, profile);
    return profile;
  }

  /** What rewards are worth to a deck, remembered by the evaluator. */
  readonly worths = new Map<string, { readonly levelUp: number; readonly goodStuff: number; readonly scrap: number; readonly badStuff: number }>();

  clear(): void {
    this.worths.clear();
    this.known.clear();
    this.seen = new WeakMap();
    this.outputs.clear();
  }
}
