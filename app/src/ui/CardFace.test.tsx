// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { card } from "@domain/__fixtures__/rig";
import { CardFace } from "./CardFace";

afterEach(cleanup);

const face = (name: string): HTMLElement =>
  render(<CardFace card={card(name)} />).container;

describe("the stats on a card", () => {
  it("prints Scramble in its own colour on a Red card", () => {
    const el = face("Bull Rush");
    expect(el.querySelector(".stat--scramble")?.textContent).toMatch(/^\d+Scramble$/);
  });

  it("colours the stats' names in card text, and leaves the text as printed", () => {
    const { text } = card("It Pays To Be Reckless");
    const body = face("It Pays To Be Reckless").querySelector(".face__text");
    expect(body?.textContent).toBe(text);
    expect(body?.querySelector(".stat-word--oomph")?.textContent).toBe("Oomph");
    expect(body?.querySelector(".stat-word--scramble")?.textContent).toBe("Scramble");
  });
});

/** WCAG contrast between two of table.css's `#rrggbb` variables. */
function contrast(a: string, b: string): number {
  const css = readFileSync(join(__dirname, "table.css"), "utf8");
  const luminance = (name: string): number => {
    const hex = new RegExp(`--${name}: #([0-9a-f]{6});`).exec(css)?.[1];
    if (!hex) throw new Error(`no --${name} in table.css`);
    const channel = (at: number): number => {
      const v = parseInt(hex.slice(at, at + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  };
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("the stat colours", () => {
  it.each(["oomph", "scramble"])("%s reads on card stock at 4.5:1 or better", (stat) => {
    expect(contrast(stat, "stock")).toBeGreaterThanOrEqual(4.5);
  });
});
