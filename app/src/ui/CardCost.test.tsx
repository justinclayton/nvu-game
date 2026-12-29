// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { createSessionFrom } from "@application/session";
import { costOf } from "@domain/queries";
import type { GameState } from "@domain/types";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { App } from "./App";

/* The number in a card's corner. In a hand it is what the card costs right
 * now; on a card held up for a choice it is the printed Cost (#453). */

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
    expect(costIn(cardIn("red-offer", "Fast Follow")).textContent).toBe("1");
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
