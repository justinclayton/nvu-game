import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  UNFOLDED,
  UNFOLDED_QUERY,
  WIDE_ABOVE,
  WIDE_COLUMN_GAP,
  WIDE_LOG_WIDTH,
  WIDE_MAT_MIN_WIDTH,
  WIDE_TABLE_PADDING_X,
  WIDE_TABLE_VIEWPORT_SHARE,
} from "./metrics";

const css = readFileSync(join(__dirname, "table.css"), "utf8");

describe("wide table breakpoint", () => {
  it("is wide enough for the mat, the gap and the log column", () => {
    const needed =
      WIDE_MAT_MIN_WIDTH + WIDE_COLUMN_GAP + WIDE_LOG_WIDTH + WIDE_TABLE_PADDING_X;
    expect(WIDE_ABOVE * WIDE_TABLE_VIEWPORT_SHARE).toBeGreaterThanOrEqual(needed);
  });

  it("is the media query in table.css, with the same mat, gap and log numbers", () => {
    expect(css).toContain(`@media (min-width: ${String(WIDE_ABOVE)}px) {`);
    expect(css).toContain(`min-width: ${String(WIDE_MAT_MIN_WIDTH)}px;`);
    expect(css).toContain(`padding: 14px ${String(WIDE_TABLE_PADDING_X / 2)}px 40px;`);
    expect(css).toContain(`column-gap: ${String(WIDE_COLUMN_GAP)}px;`);
    expect(css).toContain(`grid-template-columns: minmax(0, 1fr) ${String(WIDE_LOG_WIDTH)}px;`);
    expect(css).toContain(`max-width: min(${String(WIDE_TABLE_VIEWPORT_SHARE * 100)}vw, 2000px);`);
  });
});

describe("unfolded table", () => {
  it("is the media query in table.css", () => {
    expect(css).toContain(`@media ${UNFOLDED_QUERY} {`);
  });

  it("shows every cost in a hand of five on an iPhone Duo held open sideways", () => {
    // 951px of window, less the table's and the mat's 10px sides, the brief's
    // column of three piles, and two 10px gaps, split between the two hands.
    const pile = UNFOLDED.cardW + 2 * UNFOLDED.slotPad;
    const hand = (951 - 40 - (3 * pile + 16) - 20) / 2;
    const spacing = (hand - 2 * UNFOLDED.slotPad - UNFOLDED.cardW) / 4;
    // The cost circle stops 9% short of the card's right edge.
    expect(spacing).toBeGreaterThanOrEqual(UNFOLDED.cardW * 0.91);
  });
});
