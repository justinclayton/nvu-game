// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { createSessionFrom } from "@application/session";
import { card } from "@domain/__fixtures__/rig";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { App } from "./App";
import { CardFace } from "./CardFace";
import { Inline } from "./Rulebook";
import { StatWords } from "./StatWords";

afterEach(cleanup);

const noop = () => {
  /* a new run is the composition root's business */
};

/** Every stat name under `root` that is not drawn as a stat word. */
function plainStatNames(root: Element): string[] {
  const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: string[] = [];
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    if (!/\b(Oomph|Scramble)\b/.test(node.textContent ?? "")) continue;
    if (!node.parentElement?.closest(".stat-word")) found.push(node.textContent ?? "");
  }
  return found;
}

describe("the stats' names", () => {
  it("are coloured in a line of text, which reads as it was written", () => {
    const text = "Oomph 4 and Scramble 4: +2 Oomph.";
    const { container } = render(<StatWords text={text} />);
    expect(container.textContent).toBe(text);
    const words = Array.from(container.querySelectorAll(".stat-word"), (w) => w.className);
    expect(words).toEqual([
      "stat-word stat-word--oomph",
      "stat-word stat-word--scramble",
      "stat-word stat-word--oomph",
    ]);
  });

  it("are coloured in rulebook text, inside its marks too", () => {
    const { container } = render(<Inline text="`Oomph 2` and *`Scramble` or Oomph*" />);
    expect(container.textContent).toBe("Oomph 2 and Scramble or Oomph");
    expect(container.querySelectorAll(".stat-word")).toHaveLength(3);
  });

  it("are coloured beside a card's numbers, which are not", () => {
    const { container } = render(<CardFace card={card("Bull Rush")} />);
    const stats = Array.from(container.querySelectorAll(".stat"));
    expect(stats.map((s) => s.querySelector(".stat-word")?.textContent)).toEqual([
      "Oomph",
      "Scramble",
    ]);
    expect(stats.every((s) => s.querySelector("b .stat-word") === null)).toBe(true);
  });

  it.each(["play", "longest-text", "play-zone", "room-reveal", "game-over"])(
    "are coloured everywhere on the table (%s)",
    (fixture) => {
      const state = buildFixture(fixture);
      if (!state) throw new Error(`no fixture ${fixture}`);
      act(() => {
        render(<App session={createSessionFrom(state)} onNewRun={noop} onOpenRun={() => null} />);
      });
      expect(document.querySelector(".stat-word")).not.toBeNull();
      expect(plainStatNames(document.body)).toEqual([]);
    },
  );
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
  it.each([
    ["oomph", "stock"],
    ["scramble", "stock"],
    ["oomph-light", "felt"],
    ["scramble-light", "felt"],
  ])("%s reads on %s at 4.5:1 or better", (stat, ground) => {
    expect(contrast(stat, ground)).toBeGreaterThanOrEqual(4.5);
  });
});
