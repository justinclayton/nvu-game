// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { createSessionFrom } from "@application/session";
import { costOf } from "@domain/queries";
import type { GameState } from "@domain/types";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { App } from "./App";

/* The number in a card's corner. In a hand it is what the card costs right
 * now, green when that is less than it prints and red when it is more (#454);
 * on a card held up for a choice it is the printed Cost (#453). */

const noop = () => {
  /* a new run is the composition root's business */
};

const fixture = (name: string): GameState => {
  const state = buildFixture(name);
  if (!state) throw new Error(`no fixture ${name}`);
  return state;
};

function table(state: GameState) {
  act(() => {
    render(<App session={createSessionFrom(state)} onNewRun={noop} onOpenRun={() => null} />);
  });
}

const cardIn = (zone: string, name: string): HTMLElement => {
  const cards = document.querySelectorAll<HTMLElement>(`[data-zone="${zone}"]`);
  const found = Array.from(cards).find((el) => el.querySelector(".name")?.textContent === name);
  if (!found) throw new Error(`no ${name} in ${zone}`);
  return found;
};

const costIn = (el: Element | null): HTMLElement => {
  const cost = el?.querySelector<HTMLElement>(".cost");
  if (!cost) throw new Error("no cost on this card");
  return cost;
};

/** The zoomed copy a pointer opens from a card on the table. */
const zoomed = (el: HTMLElement): HTMLElement => {
  fireEvent.mouseEnter(el);
  return costIn(document.querySelector(".inspector"));
};

/** How a cost is coloured: "less", "more", or null when it looks as printed. */
const changeOf = (cost: HTMLElement): "less" | "more" | null =>
  cost.classList.contains("cost--less") ? "less" : cost.classList.contains("cost--more") ? "more" : null;

afterEach(cleanup);

describe("the cost on a card held up for a choice", () => {
  it("is Fast Follow's printed 1 at a Level Up, though Gray has played", () => {
    const state = fixture("fast-follow-offered");
    const offered = state.pending?.kind === "TakeReward" ? state.pending.cards : [];
    const fastFollow = offered.find((c) => c.name === "Fast Follow");
    if (!fastFollow) throw new Error("Fast Follow is not on offer");
    // In Red's hand it would be free, so the printed 1 is not what costOf says.
    expect(costOf(state, "Red", fastFollow)).toBe(0);

    table(state);
    const cost = costIn(cardIn("red-offer", "Fast Follow"));
    expect(cost.textContent).toBe("1");
    expect(changeOf(cost)).toBeNull();
  });

  it("is printed on every piece of Good Stuff too, with a free play banked, held up or waiting", () => {
    const spread = fixture("good-stuff-spread");
    const state = { ...spread, thisTurn: { ...spread.thisTurn, freePlays: 1 } };
    const pending = state.pending;
    if (pending?.kind !== "ChooseGoodStuff") throw new Error("no Good Stuff on offer");
    const offered = pending.spreads.flatMap((s) => s.cards.map((card) => ({ card, of: s.character })));
    expect(offered.some(({ card, of }) => costOf(state, of, card) !== card.cost)).toBe(true);

    table(state);
    for (const { card, of } of offered) {
      const zone = of === pending.character ? "offer" : "waiting";
      const el = cardIn(`${of.toLowerCase()}-${zone}`, card.name);
      expect(costIn(el).textContent).toBe(String(card.cost));
      if (zone === "waiting") expect(zoomed(el).textContent).toBe(String(card.cost));
    }
  });
});

describe("the cost on a card in a hand", () => {
  it("is what it costs right now, on the table and zoomed", () => {
    table(fixture("fast-follow-free"));
    const fastFollow = cardIn("red-hand", "Fast Follow");
    expect(costIn(fastFollow).textContent).toBe("0");
    expect(zoomed(fastFollow).textContent).toBe("0");
    // Sluggish is held, so Shove's printed 1 is 2.
    expect(costIn(cardIn("red-hand", "Shove")).textContent).toBe("2");
  });
});

describe("the colour of a cost in a hand", () => {
  it("says cheaper or more expensive, on the table and zoomed, and the title gives the printed Cost", () => {
    // Gray has played, so Fast Follow is free; Sluggish is held, so Shove costs 1 more.
    table(fixture("fast-follow-free"));
    for (const [name, change, title] of [
      ["Fast Follow", "less", "Costs 0 now, printed 1"],
      ["Shove", "more", "Costs 2 now, printed 1"],
    ] as const) {
      const el = cardIn("red-hand", name);
      for (const cost of [costIn(el), zoomed(el)]) {
        expect(changeOf(cost)).toBe(change);
        expect(cost.title).toBe(title);
      }
    }
    expect(cardIn("red-hand", "Fast Follow").title).toBe("Play Fast Follow (costs 0, printed 1)");
  });

  it("is not there on a card that costs what it prints", () => {
    table(fixture("sharing-is-caring"));
    const el = cardIn("red-hand", "Charge");
    for (const cost of [costIn(el), zoomed(el)]) {
      expect(changeOf(cost)).toBeNull();
      expect(cost.title).toBe("Cost");
    }
    expect(el.title).toBe("Play Charge (costs 2)");
  });

  it("is not there when two changes cancel out, and goes when the change ends", () => {
    const held = fixture("fast-follow-free");
    const discounted = {
      ...held,
      thisTurn: { ...held.thisTurn, playDiscount: { ...held.thisTurn.playDiscount, Red: 1 } },
    };
    // Sluggish adds 1 to Shove and Pivot takes 1 off.
    table(discounted);
    const shove = costIn(cardIn("red-hand", "Shove"));
    expect(shove.textContent).toBe("1");
    expect(changeOf(shove)).toBeNull();
    cleanup();

    // Sluggish has left the hand.
    const hand = held.Red.hand.filter((c) => c.name !== "Sluggish");
    table({ ...held, Red: { ...held.Red, hand } });
    expect(changeOf(costIn(cardIn("red-hand", "Shove")))).toBeNull();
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
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("the colours of a changed cost", () => {
  it.each(["cost-less", "cost-more"])("%s reads on card stock at 4.5:1 or better", (name) => {
    expect(contrast(name, "stock")).toBeGreaterThanOrEqual(4.5);
  });
});
