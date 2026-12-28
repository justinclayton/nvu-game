/* What a card is worth, measured by playing it.
 *
 * Nothing here knows a card by name. A card's worth is read off the engine:
 * the card is put into a small made-up Play phase, played through `execute`,
 * and what changed is written down: what it added to the stat pool, what it
 * cost, how many cards it drew, what it Exhausted or Scrapped, and what merely
 * holding it does to the pool and to costs. A card whose numbers or behaviour
 * change is measured again as what it now is, because the table is keyed by
 * everything the card prints.
 */

import { execute } from "@domain/engine";
import { cardId, roomId } from "@domain/ids";
import { costOf, statPool } from "@domain/queries";
import { emptyTurnRecord } from "@domain/setup";
import type { Card, Character, Command, GameState, PlayerState, Room } from "@domain/types";
import { legalCommands } from "../../moves";

export interface CardWorth {
  /** Stats the card adds to the pool when played, averaged over the probes. */
  readonly oomph: number;
  readonly scramble: number;
  /** Cards paid to play it. */
  readonly cost: number;
  /** Cards drawn by either character, net of cards it takes out of a hand. */
  readonly draws: number;
  /** Cards it puts in an Exhaust pile. */
  readonly exhausts: number;
  /** Cards it brings back from an Exhaust pile. */
  readonly recovers: number;
  /** Cards it Scraps, itself not counted. */
  readonly scraps: number;
  /** What holding it adds to the pool, and to the cost of the holder's other cards. */
  readonly heldOomph: number;
  readonly heldScramble: number;
  readonly heldCost: number;
  /** Hand slots a play uses up: itself and its payment, less what it draws. May be negative. */
  readonly slots: number;
  /** One number: what a play is worth. */
  readonly worth: number;
  /** Worth per hand slot: the number rewards, Scraps and discards are ranked by. */
  readonly rate: number;
  readonly dead: boolean;
}

/** What one more card in hand is worth, in stat points. */
const DRAW_WORTH = 1.5;

/** Plays each character makes after the probed card in the whole-turn scene. */
const FULL_TURN_PLAYS = 3;
const FULL_TURN_HAND = 14;
/** Share of a card's numbers taken from its best scene. */
const BEST_SCENE = 0.7;

const OTHER: Record<Character, Character> = { Red: "Gray", Gray: "Red" };

const faceKey = (c: Card): string =>
  `${c.name}|${c.kind}|${String(c.cost)}|${String(c.oomph)}|${String(c.scramble)}|${c.text}`;

const PROBE_ROOM: Room = {
  id: roomId("strong-probe-room"),
  name: "strong-probe-room",
  kind: "room",
  tier: 1,
  flavor: "",
  text: "",
  keywords: [],
  challenges: [
    {
      thresholds: [
        {
          requires: { oomph: 9999, scramble: 9999 },
          outcome: "",
          clears: true,
          fleeFree: false,
          ascends: false,
          effects: [],
        },
      ],
    },
  ],
  flee: { text: "", clears: false, effects: [] },
};

interface Measure {
  readonly oomph: number;
  readonly scramble: number;
  readonly cost: number;
  readonly draws: number;
  readonly exhausts: number;
  readonly recovers: number;
  readonly scraps: number;
}

export class WorthTable {
  private readonly table = new Map<string, CardWorth>();
  private fillers: Record<Character, readonly Card[]> | null = null;
  private serial = 0;

  /** The plain cards the probes are padded with: taken once, from the first state seen. */
  private fillersFrom(state: GameState): Record<Character, readonly Card[]> {
    if (this.fillers) return this.fillers;
    const pick = (c: Character): readonly Card[] => {
      const p = state[c];
      const all = [...p.deck, ...p.hand, ...p.discard, ...p.exhaust, ...state.playZone.filter((x) => x.owner === c).map((x) => x.card)];
      const usable = all.filter((x) => x.kind !== "bad_stuff");
      const ranked = [...(usable.length > 0 ? usable : all)].sort(
        (a, b) =>
          Number(a.text !== "") - Number(b.text !== "") ||
          Number(!a.starter) - Number(!b.starter) ||
          a.cost - b.cost ||
          (a.id < b.id ? -1 : 1),
      );
      return ranked;
    };
    this.fillers = { Red: pick("Red"), Gray: pick("Gray") };
    return this.fillers;
  }

  private filler(c: Character, state: GameState, i: number): Card | null {
    const list = this.fillersFrom(state)[c];
    const base = list[i % Math.max(1, list.length)];
    if (!base) return null;
    this.serial += 1;
    return { ...base, id: cardId(`${base.name}#probe${String(this.serial)}`) };
  }

  private side(c: Character, state: GameState, hand: readonly Card[], handSize: number): PlayerState {
    const fill: Card[] = [];
    for (let i = 0; fill.length + hand.length < handSize; i++) {
      const f = this.filler(c, state, i);
      if (!f) break;
      fill.push(f);
    }
    const deck: Card[] = [];
    for (let i = 0; i < 8; i++) {
      const f = this.filler(c, state, i);
      if (f) deck.push(f);
    }
    const exhaust: Card[] = [];
    for (let i = 0; i < 3; i++) {
      const f = this.filler(c, state, i);
      if (f) exhaust.push(f);
    }
    return { deck, hand: [...hand, ...fill], discard: [], exhaust, down: false, drewThisTurn: 0 };
  }

  private base(state: GameState, owner: Character, card: Card | null, handSize = 5): GameState {
    const own = this.side(owner, state, card ? [card] : [], handSize);
    const partner = this.side(OTHER[owner], state, [], handSize);
    const s: GameState = {
      ...state,
      phase: "Play",
      activeRoom: PROBE_ROOM,
      playZone: [],
      pending: null,
      unfinishedPlay: null,
      resolution: null,
      thisTurn: emptyTurnRecord(),
      outcome: null,
      Red: owner === "Red" ? own : partner,
      Gray: owner === "Gray" ? own : partner,
    };
    return s;
  }

  /** Answers a card's own question the way that shows the most of what it can do. */
  private settle(state: GameState): GameState {
    let s = state;
    for (let i = 0; i < 12 && s.pending && s.phase === "Play"; i++) {
      const legal = legalCommands(s);
      let pick: Command | undefined;
      let most = -1;
      for (const c of legal) {
        const size = c.type === "CHOOSE_DRAW" ? c.count : c.type === "CHOOSE_CARDS" ? Math.min(1, c.cardIds.length) : 0;
        if (size > most) {
          most = size;
          pick = c;
        }
      }
      if (!pick) break;
      const r = execute(s, pick);
      if (!r.ok) break;
      s = r.state;
    }
    return s;
  }

  /** Plays the cheapest thing in `c`'s hand that is not `except`, to set a scene. */
  private warmUp(state: GameState, c: Character, except: Card): GameState {
    const plays = legalCommands(state).filter(
      (x): x is Extract<Command, { type: "PLAY_CARD" }> =>
        x.type === "PLAY_CARD" && x.character === c && x.cardId !== except.id && !x.payWith.includes(except.id),
    );
    plays.sort((a, b) => a.payWith.length - b.payWith.length);
    const first = plays[0];
    if (!first) return state;
    const r = execute(state, first);
    return r.ok ? this.settle(r.state) : state;
  }

  private playIn(scene: GameState, owner: Character, card: Card): Measure | null {
    const before = scene;
    const plays = legalCommands(before).filter(
      (x): x is Extract<Command, { type: "PLAY_CARD" }> => x.type === "PLAY_CARD" && x.cardId === card.id,
    );
    plays.sort((a, b) => a.payWith.length - b.payWith.length);
    const play = plays[0];
    if (!play) return null;
    const cost = costOf(before, owner, card);
    const r = execute(before, play);
    if (!r.ok) return null;
    const after = this.settle(r.state);
    const poolBefore = statPool(before);
    const poolAfter = statPool(after);
    const hands = (s: GameState) => s.Red.hand.length + s.Gray.hand.length;
    const exhausted = (s: GameState) => s.Red.exhaust.length + s.Gray.exhaust.length;
    const dExhaust = exhausted(after) - exhausted(before);
    const selfScrapped = after.scrapyard.some((x) => x.id === card.id) ? 1 : 0;
    return {
      oomph: poolAfter.oomph - poolBefore.oomph,
      scramble: poolAfter.scramble - poolBefore.scramble,
      cost,
      draws: hands(after) - hands(before) + 1 + play.payWith.length,
      exhausts: Math.max(0, dExhaust),
      recovers: Math.max(0, -dExhaust),
      scraps: Math.max(0, after.scrapyard.length - before.scrapyard.length - selfScrapped),
    };
  }

  /**
   * The card over a whole turn: it is played first, then each character plays
   * `FULL_TURN_PLAYS` more cards, and the end of that turn is set against the
   * end of the same turn without the card. A card whose numbers grow with what
   * is played around it shows its full size only here.
   */
  private fullTurn(cold: GameState, owner: Character, card: Card): Measure | null {
    const first = this.playIn(cold, owner, card);
    if (!first) return null;
    const plays = legalCommands(cold).filter(
      (x): x is Extract<Command, { type: "PLAY_CARD" }> => x.type === "PLAY_CARD" && x.cardId === card.id,
    );
    plays.sort((a, b) => a.payWith.length - b.payWith.length);
    const play = plays[0];
    if (!play) return null;
    const r = execute(cold, play);
    if (!r.ok) return null;
    let withIt = this.settle(r.state);
    let without: GameState = { ...cold, [owner]: { ...cold[owner], hand: cold[owner].hand.filter((x) => x.id !== card.id) } };
    for (let i = 0; i < FULL_TURN_PLAYS; i++) {
      for (const c of [OTHER[owner], owner]) {
        withIt = this.warmUp(withIt, c, card);
        without = this.warmUp(without, c, card);
      }
    }
    const p1 = statPool(withIt);
    const p0 = statPool(without);
    const hands = (s: GameState) => s.Red.hand.length + s.Gray.hand.length;
    const exhausted = (s: GameState) => s.Red.exhaust.length + s.Gray.exhaust.length;
    const dExhaust = exhausted(withIt) - exhausted(without);
    const selfScrapped = withIt.scrapyard.some((x) => x.id === card.id) ? 1 : 0;
    return {
      oomph: p1.oomph - p0.oomph,
      scramble: p1.scramble - p0.scramble,
      cost: first.cost,
      draws: hands(withIt) - hands(without) + play.payWith.length,
      exhausts: Math.max(0, dExhaust),
      recovers: Math.max(0, -dExhaust),
      scraps: Math.max(0, withIt.scrapyard.length - without.scrapyard.length - selfScrapped),
    };
  }

  private measure(state: GameState, card: Card): CardWorth {
    const owner: Character = card.owner ?? "Gray";
    const probe: Card = { ...card, id: cardId(`${card.name}#probe`) };
    const measures: { m: Measure; weight: number }[] = [];
    try {
      const cold = this.base(state, owner, probe);
      const a = this.playIn(cold, owner, probe);
      if (a) measures.push({ m: a, weight: 1 });
      let warm = this.warmUp(cold, OTHER[owner], probe);
      warm = this.warmUp(warm, owner, probe);
      const b = this.playIn(warm, owner, probe);
      if (b) measures.push({ m: b, weight: 1 });
      warm = this.warmUp(warm, OTHER[owner], probe);
      const c = this.playIn(warm, owner, probe);
      if (c) measures.push({ m: c, weight: 1 });
      // Hands big enough that neither turn runs out of cards to play or pay with.
      const full = this.fullTurn(this.base(state, owner, probe, FULL_TURN_HAND), owner, probe);
      if (full) measures.push({ m: full, weight: 1 });
    } catch {
      // A card the made-up scene cannot hold is read off its printed numbers below.
    }
    let heldOomph = 0;
    let heldScramble = 0;
    let heldCost = 0;
    try {
      const withIt = this.base(state, owner, probe);
      const without: GameState = {
        ...withIt,
        [owner]: { ...withIt[owner], hand: withIt[owner].hand.filter((x) => x.id !== probe.id) },
      };
      const p1 = statPool(withIt);
      const p0 = statPool(without);
      heldOomph = p1.oomph - p0.oomph;
      heldScramble = p1.scramble - p0.scramble;
      const other = without[owner].hand[0];
      if (other) heldCost = costOf(withIt, owner, other) - costOf(without, owner, other);
    } catch {
      // No held line that can be read.
    }
    const total = measures.reduce((n, x) => n + x.weight, 0);
    // Whoever plays the card chooses when: the scene that shows the most of it
    // counts for most of the number, the average of all of them for the rest.
    const size = (m: Measure): number => m.oomph + m.scramble + DRAW_WORTH * m.draws - 0.6 * m.exhausts;
    const top = measures.reduce<Measure | null>((b, x) => (b === null || size(x.m) > size(b) ? x.m : b), null);
    const avg = (f: (m: Measure) => number): number =>
      total > 0 && top
        ? BEST_SCENE * f(top) + (1 - BEST_SCENE) * (measures.reduce((n, x) => n + f(x.m) * x.weight, 0) / total)
        : 0;
    const dead = card.kind === "bad_stuff";
    // Playing a held card gives up its held line, so the pool moves by less
    // than the card adds; the held line is what the card is good for either way.
    const oomph = total > 0 ? Math.max(0, avg((m) => m.oomph) + Math.max(0, heldOomph)) : Math.max(0, card.oomph);
    const scramble = total > 0 ? Math.max(0, avg((m) => m.scramble) + Math.max(0, heldScramble)) : Math.max(0, card.scramble);
    const cost = total > 0 ? avg((m) => m.cost) : card.cost;
    const draws = avg((m) => m.draws);
    const exhausts = avg((m) => m.exhausts);
    const recovers = avg((m) => m.recovers);
    const scraps = avg((m) => m.scraps);
    // A draw brings one more card to play or pay with: it gives a hand slot back.
    const slots = 1 + cost - draws;
    const harm = Math.min(0, heldOomph) + Math.min(0, heldScramble) - 2 * Math.max(0, heldCost);
    const worth = dead
      ? -1.5 + harm
      : oomph + scramble + 0.4 * recovers + 0.3 * scraps - 0.6 * exhausts + DRAW_WORTH * draws;
    const rate = dead ? worth : worth / (1 + cost);
    return { oomph, scramble, cost, draws, exhausts, recovers, scraps, heldOomph, heldScramble, heldCost, slots, worth, rate, dead };
  }

  of(state: GameState, card: Card): CardWorth {
    const key = faceKey(card);
    const known = this.table.get(key);
    if (known) return known;
    const worth = this.measure(state, card);
    this.table.set(key, worth);
    return worth;
  }
}
