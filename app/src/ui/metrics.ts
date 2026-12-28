/* The one place the table's dimensions are written down. The mat's CSS reads
 * them as custom properties and the card layer reads them as numbers, so the
 * two can never disagree.
 *
 * There are four sets: a compact table for a screen too narrow for the full
 * one — a phone, a tablet, a small laptop — an unfolded table for a folding
 * phone held open sideways, the full table, and a wide table for a screen with
 * room to spare. Which one is in force is decided by `useMetrics`, from
 * the viewport, and handed to the mat and the card layer together. Every face
 * is sized in em off the card's own width, so a bigger tier draws bigger cards
 * with bigger, more legible text — nothing on the face itself has to change. */

export interface Metrics {
  /** A card at table scale, at poker proportions (63 × 88 mm). */
  readonly cardW: number;
  readonly cardH: number;
  /** The breathing room inside a slot, so a stack can grow up and to the left. */
  readonly slotPad: number;
  /** The gap between cards laid out in a row, before they have to overlap. */
  readonly rowGap: number;
  /** A card held up for a choice, at the size the inspector zooms to on this table. */
  readonly floatW: number;
  readonly floatH: number;
}

export const FULL: Metrics = {
  cardW: 88,
  cardH: 123,
  slotPad: 8,
  rowGap: 12,
  floatW: 190,
  floatH: 266,
};

/** Small enough that the whole table fits an iPhone held sideways, ~870px across,
 * and so it also fits every width the full table cannot (up to `COMPACT_BELOW`). */
export const COMPACT: Metrics = {
  cardW: 62,
  cardH: 87,
  slotPad: 6,
  rowGap: 8,
  floatW: 150,
  floatH: 210,
};

/** A folding phone open and held sideways (an iPhone Duo's inner screen is
 * 951 × 585 in Safari). It is laid out like a phone held sideways, which leaves
 * enough height for bigger cards, and this is about the widest card that still
 * shows every cost in a hand of five there. */
export const UNFOLDED: Metrics = {
  cardW: 66,
  cardH: 92,
  slotPad: 6,
  rowGap: 8,
  floatW: 190,
  floatH: 266,
};

/** A screen with room to spare draws bigger cards instead of more empty felt
 * around the same ones. A flat 1.25× of `FULL`, so every number is still a
 * clean whole one. */
export const WIDE: Metrics = {
  cardW: 110,
  cardH: 154,
  slotPad: 10,
  rowGap: 15,
  floatW: 245,
  floatH: 343,
};

/** The viewport width below which the compact table is used. Matches table.css. */
export const COMPACT_BELOW = 1180;
export const COMPACT_QUERY = `(max-width: ${String(COMPACT_BELOW - 1)}px)`;

/** When the unfolded table is used. Matches table.css. Touch only, so a laptop
 * window of the same size keeps the compact table. */
export const UNFOLDED_QUERY =
  "(min-width: 900px) and (max-width: 1179px) and (min-height: 501px) and (max-height: 700px) and (hover: none)";

/** Screens whose header folds its settings into a menu: a narrow one, and any
 * touch screen on the compact table. */
export const MENU_QUERY = "(max-width: 599px), (max-width: 1179px) and (hover: none)";

/** The viewport width at and above which the wide table is used. Matches table.css.
 *
 * It is the width where the wide layout fits: the mat's minimum width, the gap
 * and the log column, plus the table's side padding, have to fit inside the
 * table's share of the viewport (`1425 + 24 + 340 + 40 = 1829`, over 0.96, is
 * 1905px), rounded up to 1910. Below that the grid squeezes the mat and the
 * log is drawn over its rail. `metrics.test.ts` checks these numbers against
 * table.css. */
export const WIDE_ABOVE = 1910;
export const WIDE_MAT_MIN_WIDTH = 1425;
export const WIDE_COLUMN_GAP = 24;
export const WIDE_LOG_WIDTH = 340;
/** `.table`'s left and right padding together. */
export const WIDE_TABLE_PADDING_X = 40;
/** `.table`'s `max-width` in the wide layout is `min(96vw, 2000px)`. */
export const WIDE_TABLE_VIEWPORT_SHARE = 0.96;
export const WIDE_QUERY = `(min-width: ${String(WIDE_ABOVE)}px)`;

/** How far each card in a stack sits off the one beneath it. */
export const STACK_STEP_X = -0.6;
export const STACK_STEP_Y = -0.8;
export const STACK_STEP_MAX = 14;
