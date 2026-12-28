/* The evaluation: how good is this position, between turns?
 *
 * One number, read off what is on the table and the printed card list:
 *
 *   - a forward model of the climb. From the team's decks it estimates the
 *     stats a turn can make, from that the chance each printed line of each
 *     room still ahead gets met, and walks the floors: rooms that can be
 *     Cleared upgrade the decks, each Stairwell is a gate, and the value is
 *     the floors expected to be climbed, with the Roof's line worth most;
 *   - stamina: how close either deck is to running out;
 *   - the hands: cards kept for next turn, against what a fresh draw brings.
 *
 * An upgrade still to come is priced with the same arithmetic as one already
 * taken: the model swaps the deck's worst card for a likely pick from the
 * reward pool and reads the stats again. So taking a reward and expecting one
 * are worth about the same, and the player neither hoards rooms nor rushes.
 *
 * Nothing is keyed by a card or room name, and nothing assumes today's
 * numbers: thresholds, outcomes and Flee lines are read from the rooms in the
 * state, and card worth comes from `WorthTable`.
 */

import type { RoomEffect } from "@domain/printed";
import { TOP_FLOOR, tierOf } from "@domain/setup";
import type { Card, Character, GameState, PlayerState, Room, Threshold } from "@domain/types";
import type { Capacity, PoolSample } from "./capacity";
import type { CardWorth, WorthTable } from "./values";

export interface Weights {
  /** Value of each floor climbed. */
  readonly floor: number;
  /** Value of winning, on top. */
  readonly win: number;
  /** Steepness of the chance a line is met around "the decks make exactly what it asks". */
  readonly steep: number;
  /** The same, when the turn was measured by sample play rather than by arithmetic. */
  readonly steepMeasured: number;
  /** The power a line needs, as a multiple of the model's average turn. */
  readonly margin: number;
  /** How many tries a room gets before the model gives up on it. */
  readonly tries: number;
  /** How many tries a Stairwell gets. */
  readonly stairTries: number;
  /** How much of this floor's rooms, and of a later floor's, the model expects to farm. */
  readonly farmHere: number;
  readonly farm: number;
  /** Upgrade units: a Level Up is 1. */
  readonly goodStuff: number;
  readonly scrap: number;
  readonly badStuff: number;
  /** Value of one point of card rate kept in hand over the deck's average. */
  readonly hand: number;
  /** Stamina: how fast danger rises as a deck thins, and how much it weighs. */
  readonly dangerScale: number;
  readonly dangerWeight: number;
  /** Cards in an Exhaust pile, each. */
  readonly exhausted: number;
  /** A deck is stamina: below `deckTarget` cards, each card short costs `thin` times the shortfall. */
  readonly deckTarget: number;
  readonly thin: number;
  /**
   * Value of one stat point of the team's average turn, counted with what this
   * floor's rooms are still expected to add. The gates alone stop rewarding a
   * stronger deck once the next one looks safe; the Roof does not.
   */
  readonly power: number;
  /** A small pull toward getting on with it. */
  readonly turn: number;
  /** How much better than the average card the best cards of a hand play. */
  readonly topShare: number;
}

export const DEFAULT_WEIGHTS: Weights = {
  floor: 100,
  win: 1000,
  steep: 6,
  steepMeasured: 8,
  margin: 1.0,
  tries: 2,
  stairTries: 3,
  farmHere: 0.85,
  farm: 0.6,
  goodStuff: 0.5,
  scrap: 0.4,
  badStuff: 0.5,
  hand: 1.5,
  dangerScale: 5,
  dangerWeight: 1.0,
  exhausted: 0.6,
  deckTarget: 16,
  thin: 3,
  power: 0,
  turn: 0.05,
  topShare: 0.5,
};

/** `urgency` at which a floor is given up as a stall. */
export const RESIGN = 5;

const CHARS: readonly Character[] = ["Red", "Gray"];
/** How many upgrades ahead a deck is projected. */
const LEVELS = 10;

interface Pair {
  readonly oomph: number;
  readonly scramble: number;
}

/** Stats per turn when the hand leans on Oomph, and when it leans on Scramble. */
export interface Power {
  readonly forOomph: Pair;
  readonly forScramble: Pair;
}

/** Sample turns of the present decks, and the arithmetic's reading of the same decks to scale them by. */
interface Measured {
  readonly samples: readonly PoolSample[];
  readonly baseOomph: number;
  readonly baseScramble: number;
}

interface DeckStats {
  /** `levels[k]` is the deck's power after `k` more upgrades. */
  readonly levels: readonly Power[];
  readonly meanRate: number;
  readonly worstRate: number;
  readonly size: number;
}

const owned = (p: PlayerState): readonly Card[] => [...p.deck, ...p.hand, ...p.discard, ...p.exhaust];

/**
 * Every room still to be faced on this floor, wherever the rules in force keep
 * it: the Floor deck, the Active Room, and a Stairwell set aside or held.
 */
function roomsHere(state: GameState): readonly Room[] {
  const extra = state as { readonly stairwells?: readonly Room[]; readonly heldRoom?: Room | null };
  const all = [
    ...state.floorDeck,
    ...(state.activeRoom ? [state.activeRoom] : []),
    ...(extra.stairwells ?? []),
    ...(extra.heldRoom ? [extra.heldRoom] : []),
  ];
  const seen = new Set<string>();
  return all.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}

/** The hand a turn starts with, under the rules in force. */
function handSizeOf(state: GameState): number {
  const rules = (state as { readonly rules?: { readonly handSize?: number } }).rules;
  return typeof rules?.handSize === "number" && rules.handSize > 0 ? rules.handSize : 5;
}

const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));

const sortedNames = (cards: readonly Card[]): string =>
  cards
    .map((x) => x.name)
    .sort()
    .join(",");

export class Model {
  private readonly deckCache = new Map<string, DeckStats>();
  /**
   * 0 normally. The player raises it when a floor has gone on far too long, and
   * the model then cares less about stamina: a team that only ever Flees is
   * not being careful, it is stuck.
   */
  urgency = 0;

  constructor(
    readonly worth: WorthTable,
    readonly weights: Weights = DEFAULT_WEIGHTS,
    /** Sample turns for the decisions that are worth them; null to go by arithmetic alone. */
    private readonly capacity: Capacity | null = null,
  ) {}

  private power(worths: readonly CardWorth[], handSize: number): Power {
    const live = worths.filter((w) => !w.dead);
    const deadSlots = worths.length - live.length;
    const directed = (stat: "oomph" | "scramble"): Pair => {
      const ranked = [...live].sort((a, b) => b[stat] / (1 + b.cost) - a[stat] / (1 + a.cost));
      const top = ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 2)));
      const per = (list: readonly CardWorth[], extraSlots: number, f: (w: CardWorth) => number): number => {
        let slots = extraSlots;
        let total = 0;
        for (const w of list) {
          slots += w.slots;
          total += f(w);
        }
        // Draws give slots back, but a hand never plays itself for nothing.
        const floor = 0.35 * list.length + extraSlots;
        return list.length > 0 ? total / Math.max(floor, slots) : 0;
      };
      const share = this.weights.topShare;
      // Dead cards sit in the hand and take a slot each without paying for anything.
      const blend = (f: (w: CardWorth) => number): number =>
        handSize * ((1 - share) * per(ranked, deadSlots, f) + share * per(top, deadSlots / 2, f));
      return { oomph: blend((w) => w.oomph), scramble: blend((w) => w.scramble) };
    };
    return { forOomph: directed("oomph"), forScramble: directed("scramble") };
  }

  private deckStats(state: GameState, c: Character): DeckStats {
    const p = state[c];
    const cards = owned(p);
    const pool = state.pools[c];
    const handSize = handSizeOf(state);
    const key = `${sortedNames(cards)}|${sortedNames(pool)}|${String(handSize)}`;
    const hit = this.deckCache.get(key);
    if (hit) return hit;
    const worths = cards.map((x) => this.worth.of(state, x));
    const live = worths.filter((w) => !w.dead);
    const rates = worths.map((w) => w.rate);
    const levels: Power[] = [this.power(worths, handSize)];
    const deck = [...worths].sort((a, b) => a.rate - b.rate);
    const picks = pool.map((x) => this.worth.of(state, x)).sort((a, b) => b.rate - a.rate);
    for (let k = 1; k <= LEVELS; k++) {
      // The best of three random cards sits near the top quarter of the pool.
      const at = Math.floor(picks.length / 4);
      const pick = picks[at];
      const worst = deck[0];
      if (pick && (!worst || pick.rate > worst.rate)) {
        picks.splice(at, 1);
        if (worst) deck.shift();
        deck.push(pick);
        deck.sort((a, b) => a.rate - b.rate);
      }
      levels.push(this.power(deck, handSize));
    }
    const stats: DeckStats = {
      levels,
      meanRate: live.length > 0 ? live.reduce((n, w) => n + w.rate, 0) / live.length : 0,
      worstRate: rates.length > 0 ? Math.min(...rates) : 0,
      size: cards.length,
    };
    if (this.deckCache.size > 20000) this.deckCache.clear();
    this.deckCache.set(key, stats);
    return stats;
  }

  private at(d: DeckStats, units: number): Power {
    const u = Math.max(0, Math.min(LEVELS, units));
    const lo = Math.floor(u);
    const hi = Math.min(LEVELS, lo + 1);
    const f = u - lo;
    const a = d.levels[lo] as Power;
    if (f === 0) return a;
    const b = d.levels[hi] as Power;
    const mix = (x: Pair, y: Pair): Pair => ({
      oomph: x.oomph + f * (y.oomph - x.oomph),
      scramble: x.scramble + f * (y.scramble - x.scramble),
    });
    return { forOomph: mix(a.forOomph, b.forOomph), forScramble: mix(a.forScramble, b.forScramble) };
  }

  /** How far the team's average turn goes toward a line: 1 is exactly enough. */
  private reach(red: Power, gray: Power, req: Pair): number {
    if (req.oomph <= 0 && req.scramble <= 0) return 9;
    if (req.scramble <= 0) return (red.forOomph.oomph + gray.forOomph.oomph) / req.oomph;
    if (req.oomph <= 0) return (red.forScramble.scramble + gray.forScramble.scramble) / req.scramble;
    let best = 0;
    for (let i = 0; i <= 4; i++) {
      const x = i / 4;
      const ro = x * red.forOomph.oomph + (1 - x) * red.forScramble.oomph;
      const rs = x * red.forOomph.scramble + (1 - x) * red.forScramble.scramble;
      for (let j = 0; j <= 4; j++) {
        const y = j / 4;
        const o = ro + y * gray.forOomph.oomph + (1 - y) * gray.forScramble.oomph;
        const s = rs + y * gray.forOomph.scramble + (1 - y) * gray.forScramble.scramble;
        const r = Math.min(o / req.oomph, s / req.scramble);
        if (r > best) best = r;
      }
    }
    return best;
  }

  private chance(red: Power, gray: Power, t: Threshold, tries: number, measured: Measured | null): number {
    let once: number;
    if (measured) {
      // Sample turns of the decks as they are, scaled by how much the arithmetic says they have grown since.
      const req = t.requires;
      const mo = (red.forOomph.oomph + gray.forOomph.oomph) / Math.max(0.1, measured.baseOomph);
      const ms = (red.forScramble.scramble + gray.forScramble.scramble) / Math.max(0.1, measured.baseScramble);
      let sum = 0;
      for (const sample of measured.samples) {
        let r = 9;
        if (req.oomph > 0) r = Math.min(r, (sample.oomph * mo) / req.oomph);
        if (req.scramble > 0) r = Math.min(r, (sample.scramble * ms) / req.scramble);
        sum += sigmoid(this.weights.steepMeasured * (r - 1));
      }
      once = measured.samples.length > 0 ? sum / measured.samples.length : 0;
    } else {
      const r = this.reach(red, gray, t.requires);
      once = sigmoid(this.weights.steep * (r - this.weights.margin));
    }
    return 1 - Math.pow(1 - once, tries);
  }

  /** The upgrade units a printed line brings each character. */
  private units(state: GameState, effects: readonly RoomEffect[]): readonly [number, number] {
    const w = this.weights;
    let red = 0;
    let gray = 0;
    for (const e of effects) {
      let each: number;
      switch (e.type) {
        case "LevelUp":
          each = 1;
          break;
        case "TakeGoodStuff":
          each = state.pools.goodStuff.length > 0 ? w.goodStuff * e.count : 0;
          break;
        case "ScrapFromHandOrDiscard":
          each = w.scrap;
          break;
        case "DealBadStuff":
          each = state.pools.badStuff.length > 0 ? -w.badStuff * e.count : 0;
          break;
        default:
          each = 0;
      }
      if (e.who === "both") {
        red += each;
        gray += each;
      } else if (e.who === "Red") red += each;
      else if (e.who === "Gray") gray += each;
      else {
        red += each / 2;
        gray += each / 2;
      }
    }
    return [red, gray];
  }

  /** The climb from here: expected floors, with the Roof's line on top. */
  climb(state: GameState, precise = false): number {
    const w = this.weights;
    const redDeck = this.deckStats(state, "Red");
    const grayDeck = this.deckStats(state, "Gray");
    let measured: Measured | null = null;
    if (precise && this.capacity) {
      const r0 = this.at(redDeck, 0);
      const g0 = this.at(grayDeck, 0);
      measured = {
        samples: this.capacity.of(state, owned(state.Red), owned(state.Gray)),
        baseOomph: r0.forOomph.oomph + g0.forOomph.oomph,
        baseScramble: r0.forScramble.scramble + g0.forScramble.scramble,
      };
    }
    let uRed = 0;
    let uGray = 0;
    let reach = 1;
    let value = 0;
    for (let floor = state.floor; floor <= TOP_FLOOR; floor++) {
      const here = floor === state.floor;
      const tier = tierOf(floor);
      const rooms: readonly Room[] = here ? roomsHere(state) : state.roomSupply.filter((r) => r.tier === tier);
      const red = this.at(redDeck, uRed);
      const gray = this.at(grayDeck, uGray);
      const share = here ? w.farmHere : w.farm;
      let addRed = 0;
      let addGray = 0;
      for (const room of rooms) {
        let best = 0;
        let bestRed = 0;
        let bestGray = 0;
        for (const challenge of room.challenges) {
          for (const t of challenge.thresholds) {
            if (!t.clears || t.ascends) continue;
            const [r, g] = this.units(state, t.effects);
            if (r + g <= 0) continue;
            const p = this.chance(red, gray, t, w.tries, measured);
            if (p * (r + g) > best) {
              best = p * (r + g);
              bestRed = p * r;
              bestGray = p * g;
            }
          }
        }
        addRed += bestRed * share;
        addGray += bestGray * share;
      }
      uRed += addRed;
      uGray += addGray;
      // The gate is tried with what the floor's rooms have added.
      const redThen = this.at(redDeck, uRed);
      const grayThen = this.at(grayDeck, uGray);
      if (here) {
        value +=
          w.power *
          (redThen.forOomph.oomph + grayThen.forOomph.oomph + redThen.forScramble.scramble + grayThen.forScramble.scramble);
      }
      let gate = 0;
      let gateRed = 0;
      let gateGray = 0;
      for (const room of rooms) {
        for (const challenge of room.challenges) {
          for (const t of challenge.thresholds) {
            if (!t.ascends) continue;
            const p = this.chance(redThen, grayThen, t, w.stairTries, measured);
            if (p > gate) {
              gate = p;
              [gateRed, gateGray] = this.units(state, t.effects);
            }
          }
        }
      }
      reach *= gate;
      value += reach * (floor >= TOP_FLOOR ? w.win : w.floor);
      uRed += gateRed;
      uGray += gateGray;
      if (reach < 1e-4) break;
    }
    return value;
  }

  /** The whole position. Higher is better. */
  value(state: GameState, precise = false): number {
    const w = this.weights;
    if (state.phase === "GameOver") {
      if (state.outcome === "Victory") return 1e6;
      // A lost run is still worth the floors it climbed.
      return -1e4 + (state.floor - 1) * w.floor;
    }
    let v = (state.floor - 1) * w.floor + this.climb(state, precise);
    let danger = 0;
    for (const c of CHARS) {
      const p = state[c];
      const d = this.deckStats(state, c);
      danger += Math.exp(-(p.deck.length + p.hand.length + p.discard.length) / w.dangerScale);
      v -= (w.exhausted * p.exhaust.length) / (1 + this.urgency);
      const short = Math.max(0, w.deckTarget - d.size);
      v -= w.thin * short * short;
      for (const card of p.hand) {
        const cw = this.worth.of(state, card);
        v += w.hand * (cw.dead ? cw.worth * 0.5 : cw.rate - d.meanRate);
      }
    }
    v -= (w.dangerWeight * Math.min(1, danger) * (Math.abs(v) + w.floor)) / (1 + this.urgency);
    v -= w.turn * state.turn;
    // Far past patience the floor is a stall (a Flee that costs nothing, forever): ending the run beats one more lap.
    if (this.urgency >= RESIGN) v -= 3e4;
    return v;
  }

  /** The arithmetic's reading of one deck, for tuning: stats per turn leaning each way. */
  powerOf(state: GameState, cards: readonly Card[]): Power {
    return this.power(
      cards.map((x) => this.worth.of(state, x)),
      handSizeOf(state),
    );
  }

  /** For the quick answers: a card's rate, and its owner's deck in two numbers. */
  rate(state: GameState, card: Card): number {
    return this.worth.of(state, card).rate;
  }

  deck(state: GameState, c: Character): { readonly meanRate: number; readonly worstRate: number } {
    return this.deckStats(state, c);
  }
}
