/* Where every card and room on the table is right now.
 *
 * The table is drawn as one layer of card sprites over a mat of empty slots. A
 * sprite is keyed by the card's id and positioned from its placement, so when
 * the state changes the same sprite is told a new place and travels there. This
 * module is the pure half of that: state in, one placement per physical card
 * out. Nothing here knows about pixels or React.
 */

import type { Metrics } from "./metrics";
import type { Rect } from "./useSlotRects";
import type { Card, Character, DomainEvent, GameState, Room } from "@domain/types";

export type ZoneId =
  | "floor"
  | "room"
  | "stairwell"
  | "cleared"
  | "good"
  | "bad"
  | "scrap"
  | "red-rewards"
  | "gray-rewards"
  | "revealed"
  | "red-offer"
  | "gray-offer"
  | "red-waiting"
  | "gray-waiting"
  | "red-deck"
  | "gray-deck"
  | "red-hand"
  | "gray-hand"
  | "red-play"
  | "gray-play"
  | "red-discard"
  | "gray-discard"
  | "red-exhaust"
  | "gray-exhaust";

/**
 * A stack is one pile; a row lays its cards out side by side; a float holds the
 * cards a character is being offered up off the mat, as if in their hands.
 */
export type ZoneShape = "stack" | "row" | "float";

export const ZONE_SHAPE: Readonly<Record<ZoneId, ZoneShape>> = {
  floor: "stack",
  room: "stack",
  stairwell: "stack",
  cleared: "stack",
  good: "stack",
  bad: "stack",
  scrap: "stack",
  "red-rewards": "stack",
  "gray-rewards": "stack",
  revealed: "float",
  "red-offer": "float",
  "gray-offer": "float",
  "red-waiting": "row",
  "gray-waiting": "row",
  "red-deck": "stack",
  "gray-deck": "stack",
  "red-hand": "row",
  "gray-hand": "row",
  "red-play": "row",
  "gray-play": "row",
  "red-discard": "stack",
  "gray-discard": "stack",
  "red-exhaust": "stack",
  "gray-exhaust": "stack",
};

/** Piles that cards are tossed onto rather than squared up, so each one settles askew. */
export const LOOSE_ZONES: ReadonlySet<ZoneId> = new Set<ZoneId>([
  "cleared",
  "scrap",
  "red-discard",
  "gray-discard",
  "red-exhaust",
  "gray-exhaust",
]);

interface Placed {
  readonly id: string;
  readonly zone: ZoneId;
  /** 0 is the bottom of a stack, or the left end of a row. */
  readonly index: number;
  /** How many share the zone. */
  readonly count: number;
  readonly faceUp: boolean;
}

export type Placement =
  | (Placed & { readonly kind: "card"; readonly card: Card; readonly owner: Character | null })
  | (Placed & { readonly kind: "room"; readonly room: Room });

const zoneOf = (
  c: Character,
  part: "deck" | "hand" | "play" | "discard" | "exhaust" | "rewards" | "offer" | "waiting",
): ZoneId => `${c.toLowerCase() as "red" | "gray"}-${part}`;

/** The cards held up in front of a character: a Level Up reveal, or a Good Stuff spread still to be answered. */
function offeredTo(state: GameState, c: Character): readonly Card[] {
  const pending = state.pending;
  if (pending?.kind === "TakeReward") return pending.character === c ? pending.cards : [];
  if (pending?.kind === "ChooseGoodStuff") {
    return pending.spreads.slice(pending.picked.length).find((s) => s.character === c)?.cards ?? [];
  }
  return [];
}

/** The character who may click the cards floating in front of `c` now: the one choosing. */
export function canChooseOffer(state: GameState, c: Character): boolean {
  const pending = state.pending;
  return (
    (pending?.kind === "TakeReward" || pending?.kind === "ChooseGoodStuff") &&
    pending.character === c
  );
}

/**
 * `debug` is a view-only override: every card and room comes back face up,
 * regardless of what the rules would show a player. Nothing under `execute`
 * ever sees it — it exists only so a playtester can read the table from here.
 */
export function placements(state: GameState, debug = false): readonly Placement[] {
  const out: Placement[] = [];

  /* Decks and pools keep their top at index 0; discards are appended, so their
   * top is last. `topFirst` says which, and the stack index counts from the
   * bottom either way so the top card is always drawn last. */
  const cards = (
    list: readonly Card[],
    zone: ZoneId,
    opts: {
      readonly topFirst: boolean;
      readonly faceUp: boolean | ((card: Card, isTop: boolean) => boolean);
      readonly owner?: Character;
    },
  ) => {
    const count = list.length;
    list.forEach((card, i) => {
      const index = opts.topFirst ? count - 1 - i : i;
      const isTop = index === count - 1;
      out.push({
        kind: "card",
        id: card.id,
        card,
        zone,
        index,
        count,
        faceUp:
          debug || (typeof opts.faceUp === "function" ? opts.faceUp(card, isTop) : opts.faceUp),
        owner: opts.owner ?? card.owner,
      });
    });
  };

  const rooms = (list: readonly Room[], zone: ZoneId, topFirst: boolean, faceUp: boolean) => {
    const count = list.length;
    list.forEach((room, i) => {
      out.push({
        kind: "room",
        id: room.id,
        room,
        zone,
        index: topFirst ? count - 1 - i : i,
        count,
        faceUp: debug || faceUp,
      });
    });
  };

  const offeredIds = new Set(
    (["Red", "Gray"] as const).flatMap((c) => offeredTo(state, c).map((x) => x.id)),
  );

  // Rooms revealed at Turn Start are lifted off the floor deck, face up, until one is entered.
  const revealed = state.pending?.kind === "ChooseRoom" ? state.pending.options : [];
  const revealedIds = new Set(revealed.map((r) => r.id));
  rooms(
    state.floorDeck.filter((r) => !revealedIds.has(r.id)),
    "floor",
    true,
    false,
  );
  rooms(revealed, "revealed", false, true);
  if (state.activeRoom) rooms([state.activeRoom], "room", true, true);
  // A rule set's Stairwell slot (domain/rules.ts): the floor's Stairwell set aside face up until the
  // team goes to it, or the one they faced, could not Flee and did not beat, waiting for next turn.
  rooms([...state.stairwells, ...(state.heldRoom ? [state.heldRoom] : [])], "stairwell", false, true);
  rooms(state.cleared, "cleared", false, true);

  for (const c of ["Red", "Gray"] as const) {
    const p = state[c];
    cards(p.deck, zoneOf(c, "deck"), { topFirst: true, faceUp: false, owner: c });
    cards(p.hand, zoneOf(c, "hand"), { topFirst: false, faceUp: true, owner: c });
    cards(p.discard, zoneOf(c, "discard"), { topFirst: false, faceUp: true, owner: c });
    cards(p.exhaust, zoneOf(c, "exhaust"), { topFirst: false, faceUp: true, owner: c });
    cards(
      state.playZone.filter((x) => x.owner === c).map((x) => x.card),
      zoneOf(c, "play"),
      { topFirst: false, faceUp: true, owner: c },
    );
    // The cards a character is choosing from are picked up off the table and held face up
    // while they look them over: a Level Up reveal (the top
    // 3 of the pool), or their Good Stuff spread. They stay in their pool until chosen.
    const offered = offeredTo(state, c);
    cards(offered, zoneOf(c, canChooseOffer(state, c) ? "offer" : "waiting"), {
      topFirst: false,
      faceUp: true,
      owner: c,
    });
    cards(
      state.pools[c].filter((x) => !offeredIds.has(x.id)),
      zoneOf(c, "rewards"),
      { topFirst: true, faceUp: false, owner: c },
    );
  }

  // Stuff pools stay face down, except the spreads already answered in a Good Stuff choice.
  const answered = new Set(
    state.pending?.kind === "ChooseGoodStuff"
      ? state.pending.spreads.flatMap((s) => s.cards.map((x) => x.id))
      : state.pending?.kind === "OrderCards" && state.pending.goodStuff
        ? state.pending.goodStuff.spreads.flatMap((s) => s.cards.map((x) => x.id))
        : [],
  );
  cards(
    state.pools.goodStuff.filter((x) => !offeredIds.has(x.id)),
    "good",
    { topFirst: true, faceUp: (card) => answered.has(card.id) },
  );
  cards(state.pools.badStuff, "bad", { topFirst: true, faceUp: false });
  cards(state.scrapyard, "scrap", { topFirst: false, faceUp: true });

  return out;
}

/**
 * Every placement in one pile, top of the stack first. Debug mode uses this to
 * read a pile too deep for the table to show at a glance — the table only ever
 * shows the top few cards' worth of offset before they land on top of one
 * another. Always face up, since this is for reading the pile, not for how it
 * sits on the table.
 */
export function pileOf(state: GameState, zone: ZoneId): readonly Placement[] {
  return placements(state, true)
    .filter((p) => p.zone === zone)
    .sort((a, b) => b.index - a.index);
}

/**
 * The order the last command moved things in, as a delay per card id, so a
 * cleanup that discards five cards sends them one after another rather than all
 * at once. A card the events never name moves with no delay.
 */
export function moveDelays(
  events: readonly DomainEvent[],
  stepMs = 90,
): ReadonlyMap<string, number> {
  const order = new Map<string, number>();
  const note = (id: string) => {
    if (!order.has(id)) order.set(id, order.size);
  };
  for (const e of events) {
    if ("room" in e) note(e.room.id);
    if ("card" in e) note(e.card.id);
    // `DISCARD_RESHUFFLED` also has a `cards` field, but it is a count, not a
    // list of cards to place — the reshuffle names no card by id.
    if ("cards" in e && Array.isArray(e.cards)) for (const c of e.cards) note(c.id);
  }
  const delays = new Map<string, number>();
  for (const [id, i] of order) delays.set(id, Math.min(i, 8) * stepMs);
  return delays;
}

/** How the cards held up for a choice are drawn: the card's size, and how many go in a row. */
export interface FloatLayout {
  readonly w: number;
  readonly h: number;
  readonly cols: number;
}

/** The widest a held-up card is drawn once the cards take more than one row. */
const STACKED_FLOAT_MAX = 190;

/**
 * One row at the inspector's size wherever that fits in `slot`. On a phone it
 * does not, so the cards shrink to fit, or go two to a row when that draws them
 * bigger.
 */
export function floatLayout(count: number, slot: Rect, m: Metrics): FloatLayout {
  const gap = m.rowGap * 2;
  const ratio = m.floatW / m.floatH;
  const fit = (cols: number, max: number): FloatLayout => {
    const rows = Math.ceil(count / cols);
    const wide = (slot.w - (cols - 1) * gap) / cols;
    const tall = (slot.h - 2 * m.slotPad - (rows - 1) * gap) / rows;
    const w = Math.floor(Math.min(max, wide, tall * ratio));
    return { w, h: Math.round(w / ratio), cols };
  };
  const row = fit(count, m.floatW);
  if (count <= 2 || row.w >= m.floatW) return row;
  const pairs = fit(2, STACKED_FLOAT_MAX);
  return pairs.w > row.w ? pairs : row;
}

/**
 * Where the top-left of a card held up for a choice sits: the cards are spread
 * so they never overlap and centred on `slot`, a short last row centred too.
 * The card is scaled about its centre, so it is placed by where that centre
 * should land.
 */
export function floatPlace(
  index: number,
  count: number,
  slot: Rect,
  m: Metrics,
): { readonly x: number; readonly y: number } {
  const gap = m.rowGap * 2;
  const { w, h, cols } = floatLayout(count, slot, m);
  const rows = Math.ceil(count / cols);
  const row = Math.floor(index / cols);
  const inRow = Math.min(cols, count - row * cols);
  const cx = slot.x + slot.w / 2 + ((index % cols) - (inRow - 1) / 2) * (w + gap);
  const cy = slot.y + slot.h / 2 + (row - (rows - 1) / 2) * (h + gap);
  return { x: cx - m.cardW / 2, y: cy - m.cardH / 2 };
}
