/* What a pair of decks can make in one turn, measured by playing sample turns.
 *
 * The forward model's arithmetic reads each card on its own, so it cannot see
 * a card whose stats depend on what else was played. This does: it deals
 * sample hands from the two decks into a made-up room no pool can Clear and
 * plays each out through `execute` with a fixed greedy rule: cards that draw
 * first, then plain cards by stats per card spent, then cards whose stats are
 * conditional, last, when the play zone is full. The pools it ends on are the
 * samples.
 *
 * The same card copies are dealt in the same order for every deck that holds
 * them (each copy's place in a sample is a hash of its name, its copy number
 * and the sample number), so two decks that differ by one card are compared on
 * nearly the same hands, and the difference is the card.
 *
 * Off in every named budget (`samples: 0`). Measured on development seeds
 * 10000 to 10029, deciding rewards on these samples reached floor 5 less often
 * than deciding them on the arithmetic (14 of 30 against 22 of 30), so it is
 * kept as a knob to work on, not as the way the player plays.
 */

import { execute } from "@domain/engine";
import { roomId } from "@domain/ids";
import { contributionOf, statPool } from "@domain/queries";
import { emptyTurnRecord } from "@domain/setup";
import type { Card, Command, GameState, PlayerState, Room } from "@domain/types";
import { legalCommands } from "../../moves";
import type { WorthTable } from "./values";

export interface PoolSample {
  readonly oomph: number;
  readonly scramble: number;
}

const ROOM: Room = {
  id: roomId("strong-capacity-room"),
  name: "strong-capacity-room",
  kind: "room",
  tier: 1,
  flavor: "",
  text: "",
  keywords: [],
  challenges: [
    {
      thresholds: [
        { requires: { oomph: 9999, scramble: 9999 }, outcome: "", clears: true, fleeFree: false, ascends: false, effects: [] },
      ],
    },
  ],
  flee: { text: "", clears: false, effects: [] },
};

function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return h >>> 0;
}

/** The deck in this sample's order: the same copy lands in the same place whatever else is in the deck. */
function dealt(cards: readonly Card[], sample: number): Card[] {
  const byName = [...cards].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1));
  const keyed: { card: Card; key: number }[] = [];
  let last = "";
  let copy = 0;
  for (const card of byName) {
    copy = card.name === last ? copy + 1 : 0;
    last = card.name;
    keyed.push({ card, key: hash(`${card.name}#${String(copy)}#${String(sample)}`) });
  }
  keyed.sort((a, b) => a.key - b.key);
  return keyed.map((k) => k.card);
}

const side = (cards: readonly Card[], hand: number): PlayerState => ({
  hand: cards.slice(0, hand),
  deck: cards.slice(hand),
  discard: [],
  exhaust: [],
  down: false,
  drewThisTurn: 0,
});

export class Capacity {
  private readonly cache = new Map<string, readonly PoolSample[]>();
  /** Engine calls spent, for the caller's accounting. */
  spent = 0;

  constructor(
    private readonly worth: WorthTable,
    readonly samples: number,
  ) {}

  private pick(state: GameState, legal: readonly Command[]): Command | null {
    if (state.pending) {
      // A card's own question: take what it offers.
      let pick: Command | null = null;
      let most = -1;
      for (const c of legal) {
        const size = c.type === "CHOOSE_DRAW" ? c.count : 0;
        if (size > most) {
          most = size;
          pick = c;
        }
      }
      return pick;
    }
    let best: Command | null = null;
    let bestKey = -Infinity;
    let bestPaid = Infinity;
    for (const c of legal) {
      if (c.type !== "PLAY_CARD") continue;
      const hand = state[c.character].hand;
      const card = hand.find((x) => x.id === c.cardId);
      if (!card || card.kind === "bad_stuff") continue;
      const w = this.worth.of(state, card);
      const gain = contributionOf(state, { owner: c.character, card });
      const stats = gain.oomph + gain.scramble + Math.max(0, w.heldOomph) + Math.max(0, w.heldScramble);
      const held = w.heldOomph > 0 || w.heldScramble > 0;
      // A held line already counts from the hand: playing the card adds nothing, so it is left there.
      if (held) continue;
      let key: number;
      if (w.draws > 0.3 && !card.conditionalStat) key = 2000 + w.draws * 10 + stats - c.payWith.length;
      else if (!card.conditionalStat && stats > 0) key = 1000 + stats / (1 + c.payWith.length);
      else if (card.conditionalStat && stats > 0) key = stats / (1 + c.payWith.length);
      else continue;
      let paid = 0;
      for (const id of c.payWith) {
        const payer = state.Red.hand.find((x) => x.id === id) ?? state.Gray.hand.find((x) => x.id === id);
        if (!payer) continue;
        const pw = this.worth.of(state, payer);
        paid += Math.max(pw.rate, payer.conditionalStat ? 3 : 0, pw.heldOomph + pw.heldScramble > 0 ? 6 : 0);
      }
      if (key > bestKey || (key === bestKey && paid < bestPaid)) {
        best = c;
        bestKey = key;
        bestPaid = paid;
      }
    }
    return best;
  }

  private playOut(base: GameState, red: readonly Card[], gray: readonly Card[], sample: number): PoolSample {
    const rules = (base as { readonly rules?: { readonly handSize?: number } }).rules;
    const handSize = typeof rules?.handSize === "number" && rules.handSize > 0 ? rules.handSize : 5;
    let s: GameState = {
      ...base,
      phase: "Play",
      activeRoom: ROOM,
      playZone: [],
      pending: null,
      unfinishedPlay: null,
      resolution: null,
      thisTurn: emptyTurnRecord(),
      outcome: null,
      seed: (sample * 7919 + 17) | 0,
      Red: side(dealt(red, sample), handSize),
      Gray: side(dealt(gray, sample), handSize),
    };
    try {
      for (let i = 0; i < 60 && s.phase === "Play"; i++) {
        const command = this.pick(s, legalCommands(s));
        if (!command) break;
        this.spent += 1;
        const r = execute(s, command);
        if (!r.ok) break;
        s = r.state;
      }
      if (s.phase !== "Play") return { oomph: 0, scramble: 0 };
      return statPool(s);
    } catch {
      return { oomph: 0, scramble: 0 };
    }
  }

  /** Sample pools for these two decks. Cached on the card names. */
  of(state: GameState, red: readonly Card[], gray: readonly Card[]): readonly PoolSample[] {
    const names = (cards: readonly Card[]): string =>
      cards
        .map((c) => c.name)
        .sort()
        .join(",");
    const key = `${names(red)}|${names(gray)}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    const out: PoolSample[] = [];
    for (let i = 0; i < this.samples; i++) out.push(this.playOut(state, red, gray, i));
    if (this.cache.size > 5000) this.cache.clear();
    this.cache.set(key, out);
    return out;
  }
}

