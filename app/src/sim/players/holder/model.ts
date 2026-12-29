/* The holder's evaluation: how good is this position, between turns?
 *
 * The blind agent playtesters won by one idea the other players do not price:
 * a card with a `Holding:` stat line gives its stats every turn for as long
 * as it stays in hand, and a hand is kept from turn to turn. So this model
 * counts, before anything else, the standing pool: the stats the two hands
 * give with nothing played. A stat point standing in hand is worth more than
 * the same point in the deck, where it has to be drawn first, and far more
 * than a point a card gives once when played.
 *
 * The rest is small: the deck's average card (what a fresh hand can add),
 * good cards kept in hand, rooms Cleared, cards lost, and the floor reached.
 * Nothing is keyed by a card or a room name. What holding a card does is
 * read off the engine (`heldModifiers`, and the strong player's `WorthTable`
 * for a card that is not in a hand).
 */

import { heldModifiers } from "@domain/queries";
import type { Card, Character, GameState, Room } from "@domain/types";
import { DEFAULT_WEIGHTS, Model } from "../strong/model";
import type { WorthTable } from "../strong/values";

export interface HolderWeights {
  /** Each floor climbed. Larger than anything a hand can be worth, so a way up that can be taken is taken. */
  readonly floor: number;
  /** One stat point standing in a hand, each turn, for nothing. */
  readonly standing: number;
  /** Extra for each point both stats have: most lines that pay well ask for both. */
  readonly balance: number;
  /** One held stat point on a card in the deck or the discard pile: owned, to be drawn. */
  readonly owned: number;
  /** The same in an Exhaust pile: back when the team ascends. */
  readonly lost: number;
  /** A card kept in hand that plays better than the deck's average card, per point of rate. */
  readonly hand: number;
  /** One stat point of the average fresh hand. */
  readonly burst: number;
  /** A room Cleared. */
  readonly cleared: number;
  /** A card in an Exhaust pile. */
  readonly exhausted: number;
  /** Bad Stuff: each card owned, and again while it sits in a hand. */
  readonly bad: number;
  /**
   * One stat point the hands are short of the floor's way up, counting what
   * stands in hand and what the cards in hand could add. It is why a card
   * the Stairwell will need is not spent on a room that can do without it.
   */
  readonly short: number;
  /**
   * A turn that ends with the room not Cleared, on top of what the piles
   * show: a Flee is most often followed by another, and the piles do not
   * show that. Off: at 10 it measured 100/200 against 108/200 without it
   * (p-roof-half, seeds 21000-21199), no better.
   */
  readonly flee: number;
  /** How hard a thin deck weighs, and how fast that rises. */
  readonly danger: number;
  readonly dangerScale: number;
}

export const HOLDER_WEIGHTS: HolderWeights = {
  floor: 100,
  standing: 3,
  balance: 0.5,
  owned: 0.8,
  lost: 0.4,
  hand: 0.5,
  burst: 1,
  cleared: 4,
  exhausted: 0.3,
  bad: 1.5,
  short: 3,
  flee: 0,
  danger: 150,
  dangerScale: 2.5,
};

const CHARS: readonly Character[] = ["Red", "Gray"];

/** No shortfall counts for more than this: past it the way up is simply far off. */
const FAR = 20;

/** The rooms of this floor that are not behind the team, wherever the rules in force keep them. */
function roomsHere(state: GameState): readonly Room[] {
  return [
    ...state.floorDeck,
    ...(state.activeRoom ? [state.activeRoom] : []),
    ...state.stairwells,
    ...(state.heldRoom ? [state.heldRoom] : []),
  ];
}

interface Pair {
  oomph: number;
  scramble: number;
}

interface Reading extends Pair {
  readonly dead: boolean;
  readonly rate: number;
  /** What a play of it adds, and what it costs. */
  readonly playO: number;
  readonly playS: number;
  readonly cost: number;
}

export class HolderModel extends Model {
  constructor(
    worth: WorthTable,
    readonly holder: HolderWeights = HOLDER_WEIGHTS,
  ) {
    super(worth, DEFAULT_WEIGHTS);
  }

  /** The table the decision in hand is being made at: a line is judged a Flee against it. */
  private base: { readonly floor: number; readonly cleared: number; readonly turn: number; readonly resting: boolean } | null = null;

  /** Call with the real table before weighing a decision. */
  mark(state: GameState): void {
    this.base = {
      floor: state.floor,
      cleared: state.cleared.length,
      turn: state.turn,
      resting: state.phase === "Turn Start" && !state.pending,
    };
  }

  /** Has a turn gone by since `mark` with no room Cleared and no floor climbed? */
  private fled(state: GameState): boolean {
    const b = this.base;
    if (!b || state.phase !== "Turn Start" || state.pending) return false;
    if (state.floor !== b.floor || state.cleared.length !== b.cleared) return false;
    return !(b.resting && state.turn === b.turn);
  }

  /** One reading per card copy: a copy's face does not change during a run. */
  private readonly read = new WeakMap<Card, Reading>();

  private reading(state: GameState, card: Card): Reading {
    let r = this.read.get(card);
    if (!r) {
      const w = this.worth.of(state, card);
      r = {
        oomph: Math.max(0, w.heldOomph),
        scramble: Math.max(0, w.heldScramble),
        dead: w.dead,
        rate: w.rate,
        playO: w.oomph,
        playS: w.scramble,
        cost: Math.max(0, Math.round(w.cost)),
      };
      this.read.set(card, r);
    }
    return r;
  }

  /** What holding this card adds to the pool, never below nothing. */
  heldOf(state: GameState, card: Card): Pair {
    return this.reading(state, card);
  }

  /** Does the card give a stat for being held? Such a card is kept, not played. */
  holds(state: GameState, card: Card): boolean {
    const h = this.heldOf(state, card);
    return h.oomph + h.scramble > 0;
  }

  override value(state: GameState): number {
    const w = this.holder;
    if (state.phase === "GameOver") {
      if (state.outcome === "Victory") return 1e6;
      return -1e4 + (state.floor - 1) * w.floor;
    }
    let v = (state.floor - 1) * w.floor + w.cleared * state.cleared.length;
    // The pool is read with nothing played: what the hands give by themselves.
    const bare: GameState = state.playZone.length > 0 ? { ...state, playZone: [] } : state;
    const standing: Pair = { oomph: 0, scramble: 0 };
    for (const c of CHARS) {
      const p = state[c];
      const held = heldModifiers(bare, c).poolDelta;
      standing.oomph += held.oomph;
      standing.scramble += held.scramble;

      // Held stats owned but not standing: worth less, and less again when lost for the floor.
      const sum = (cards: readonly Card[]): Pair => {
        const out: Pair = { oomph: 0, scramble: 0 };
        for (const card of cards) {
          const h = this.heldOf(state, card);
          out.oomph += h.oomph;
          out.scramble += h.scramble;
        }
        return out;
      };
      const inDeck = sum(p.deck);
      const inDiscard = sum(p.discard);
      const inExhaust = sum(p.exhaust);
      v += w.owned * (inDeck.oomph + inDeck.scramble + inDiscard.oomph + inDiscard.scramble);
      v += w.lost * (inExhaust.oomph + inExhaust.scramble);

      // The next draw fills the empty slots from the deck (the discard pile once the deck runs out).
      // Which cards those are is not known; how many held stats the pile holds is.
      const slots = Math.max(0, state.rules.handSize - p.hand.length);
      const deckFirst = Math.min(slots, p.deck.length);
      const thenDiscard = Math.min(slots - deckFirst, p.discard.length);
      const share = (n: number, size: number): number => (size > 0 ? n / size : 0);
      const drawn: Pair = {
        oomph: share(deckFirst, p.deck.length) * inDeck.oomph + share(thenDiscard, p.discard.length) * inDiscard.oomph,
        scramble: share(deckFirst, p.deck.length) * inDeck.scramble + share(thenDiscard, p.discard.length) * inDiscard.scramble,
      };
      standing.oomph += drawn.oomph;
      standing.scramble += drawn.scramble;
      v -= w.owned * (drawn.oomph + drawn.scramble);

      // The deck: what a fresh hand adds, and how near it is to running out.
      const deck = this.deck(state, c);
      v += w.burst * state.rules.handSize * deck.meanRate;
      const live = p.deck.length + p.hand.length + p.discard.length;
      v -= w.danger * Math.exp(-live / w.dangerScale);
      v -= w.exhausted * p.exhaust.length;

      for (const card of p.hand) {
        const r = this.reading(state, card);
        if (r.dead) v -= 2 * w.bad;
        else if (r.oomph + r.scramble === 0) v += w.hand * (r.rate - deck.meanRate);
      }
      for (const card of p.deck) if (this.reading(state, card).dead) v -= w.bad;
      for (const card of p.discard) if (this.reading(state, card).dead) v -= w.bad;
    }
    const o = Math.max(0, standing.oomph);
    const s = Math.max(0, standing.scramble);
    v += w.standing * (o + s) + w.balance * Math.min(o, s);
    v -= w.short * this.shortOfTheWayUp(state, o, s);
    if (this.fled(state)) v -= w.flee;
    return v;
  }

  /**
   * How far the hands are from the easiest line that goes up on this floor:
   * the stat points still missing once the standing pool and the best plays
   * of the cards in hand are counted, with an average card for each slot the
   * next draw fills. Arithmetic off the faces, as a person counts it.
   */
  private shortOfTheWayUp(state: GameState, standO: number, standS: number): number {
    let least = Infinity;
    for (const room of roomsHere(state)) {
      for (const challenge of room.challenges) {
        for (const t of challenge.thresholds) {
          if (!t.ascends) continue;
          let needO = Math.max(0, t.requires.oomph - standO);
          let needS = Math.max(0, t.requires.scramble - standS);
          for (const c of CHARS) {
            const p = state[c];
            const cards = p.hand.map((card) => this.reading(state, card)).filter((r) => !r.dead && r.oomph + r.scramble === 0);
            const use = (r: Reading): number => Math.min(r.playO, needO) + Math.min(r.playS, needS);
            cards.sort((a, b) => use(b) / (1 + b.cost) - use(a) / (1 + a.cost));
            let left = cards.length;
            for (const r of cards) {
              if (left < 1 + r.cost) continue;
              left -= 1 + r.cost;
              const dO = Math.min(r.playO, needO);
              const dS = Math.min(r.playS, needS);
              needO -= dO;
              needS -= dS;
            }
            // Slots the next draw fills: an average card of this deck in each, half of it to the point.
            const slots = Math.max(0, state.rules.handSize - p.hand.length);
            const drawn = 0.5 * slots * Math.max(0, this.deck(state, c).meanRate);
            const total = needO + needS;
            if (total > 0) {
              const cut = Math.min(1, drawn / total);
              needO -= needO * cut;
              needS -= needS * cut;
            }
          }
          least = Math.min(least, needO + needS);
        }
      }
    }
    return least === Infinity ? 0 : Math.min(FAR, least);
  }
}
