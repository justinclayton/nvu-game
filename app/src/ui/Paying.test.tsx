// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSessionFrom, type Session } from "@application/session";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { App } from "./App";
import { TOUCH_QUERY } from "./Inspector";

/* Backing out of a payment. The bar says "click the card again to cancel", so
 * these click the card itself, as the table draws it. Red holds Charge, which
 * costs 2, and a Shove; Gray's Sharing Is Caring lets Gray's hand pay too. */

const noop = () => {
  /* a new run is the composition root's business */
};

let session: Session;

function table(touch: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: touch && query === TOUCH_QUERY,
    media: query,
    addEventListener: noop,
    removeEventListener: noop,
  }));
  const state = buildFixture("sharing-is-caring");
  if (!state) throw new Error("no fixture sharing-is-caring");
  session = createSessionFrom(state);
  act(() => {
    render(<App session={session} onNewRun={noop} onOpenRun={() => null} />);
  });
}

const cardIn = (zone: string, name: string): HTMLElement => {
  const cards = document.querySelectorAll<HTMLElement>(`[data-zone="${zone}"]`);
  const found = Array.from(cards).find((el) => el.textContent?.includes(name));
  if (!found) throw new Error(`no ${name} in ${zone}`);
  return found;
};
const charge = () => cardIn("red-hand", "Charge");
const hint = () => screen.queryByText(/click the card again to cancel/)?.textContent;
const chosen = () => document.querySelectorAll(".is-chosen").length;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("clicking the card being played again", () => {
  it("cancels the payment and leaves both hands as they were", () => {
    table(false);
    const before = session.getState().state;
    fireEvent.click(charge());
    expect(hint()).toMatch(/choose 2 more cards/);

    fireEvent.click(charge());
    expect(hint()).toBeUndefined();
    expect(document.querySelector(".is-selected")).toBeNull();
    expect(session.getState().state).toBe(before);
  });

  it("forgets the cards already chosen to pay, from either hand", () => {
    for (const [zone, name] of [
      ["red-hand", "Shove"],
      ["gray-hand", "Duck Under"],
    ] as const) {
      table(false);
      fireEvent.click(charge());
      fireEvent.click(cardIn(zone, name));
      expect(chosen()).toBe(1);
      expect(hint()).toMatch(/choose 1 more card /);

      fireEvent.click(charge());
      expect(hint()).toBeUndefined();
      expect(chosen()).toBe(0);

      fireEvent.click(charge());
      expect(hint()).toMatch(/choose 2 more cards/);
      cleanup();
    }
  });

  it("takes one tap on touch, even with another card zoomed since", () => {
    table(true);
    fireEvent.click(charge());
    fireEvent.click(charge());
    expect(hint()).toMatch(/choose 2 more cards/);

    fireEvent.click(cardIn("red-hand", "Shove"));
    expect(document.querySelector(".inspector")?.textContent).toContain("Shove");
    expect(chosen()).toBe(0);

    fireEvent.click(charge());
    expect(hint()).toBeUndefined();
  });

  it("stays a button that keeps the keyboard's focus, so it can be pressed again", () => {
    table(false);
    act(() => {
      charge().focus();
    });
    fireEvent.click(charge());
    expect(charge().tagName).toBe("BUTTON");
    expect(charge().title).toBe("Click again to cancel");
    expect(document.activeElement).toBe(charge());
  });
});
