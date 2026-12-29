// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSessionFrom, type Session } from "@application/session";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { App } from "./App";
import { TOUCH_QUERY, overlayBesideNotes } from "./Inspector";

const noop = () => {
  /* nothing to do */
};

let session: Session;

function table(fixture: string, touch = false) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: touch && query === TOUCH_QUERY,
    media: query,
    addEventListener: noop,
    removeEventListener: noop,
  }));
  const state = buildFixture(fixture);
  if (!state) throw new Error(`no fixture ${fixture}`);
  session = createSessionFrom(state);
  act(() => {
    render(<App session={session} onNewRun={noop} onOpenRun={() => null} />);
  });
}

const notes = () =>
  [...document.querySelectorAll(".inspector .keywords dt")].map((dt) => dt.textContent);
const zoomed = () => document.querySelector(".inspector .card");
const inHand = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-zone$="-hand"]')].find(
    (el) => el.querySelector(".name")?.textContent === name,
  ) as HTMLElement;
/** What a screen reader says after an element's name. */
const description = (el: HTMLElement) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent)
    .join(" ");
const helpButton = () => screen.getAllByRole("button", { name: /^What the keywords on/ })[0] as HTMLElement;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("beside the zoomed card", () => {
  it("shows what each keyword on a card means, and goes with the zoom", () => {
    table("longest-text");
    fireEvent.mouseEnter(inHand("Panic"));
    expect(zoomed()).not.toBeNull();
    expect(notes()).toEqual(expect.arrayContaining(["Play", "Exhaust X", "Scrap"]));
    expect(document.querySelector(".inspector .keywords")?.textContent).toContain(
      "It is removed from play for the rest of the game.",
    );
    fireEvent.mouseLeave(inHand("Panic"));
    expect(notes()).toEqual([]);
  });

  it("shows a room's", () => {
    table("play");
    fireEvent.mouseEnter(document.querySelector('[data-zone="room"]') as HTMLElement);
    expect(notes()).toContain("Level Up");
  });

  it("shows on the first tap on touch, which plays nothing", () => {
    table("longest-text", true);
    const { state } = session.getState();
    fireEvent.click(inHand("Panic"));
    expect(notes()).toContain("Scrap");
    expect(document.querySelectorAll(".is-selected")).toHaveLength(0);
    expect(session.getState().state).toBe(state);
  });
});

describe("a card held up for a choice", () => {
  const held = () => document.querySelector(".sprite--float") as HTMLElement;

  it("shows its keywords alone when pointed at, or reached from the keyboard", () => {
    table("room-reveal");
    fireEvent.mouseEnter(held());
    expect(notes()).not.toEqual([]);
    expect(zoomed()).toBeNull();
    fireEvent.mouseLeave(held());
    fireEvent.focus(held());
    expect(notes()).not.toEqual([]);
  });

  it("has a button for them on touch, which does not take the card", () => {
    table("room-reveal", true);
    const { state } = session.getState();
    fireEvent.click(helpButton());
    expect(notes()).not.toEqual([]);
    expect(helpButton().getAttribute("aria-expanded")).toBe("true");
    expect(session.getState().state).toBe(state);

    fireEvent.click(helpButton());
    expect(notes()).toEqual([]);
    fireEvent.click(helpButton());
    fireEvent.click(screen.getByRole("heading", { name: "North vs Up" }));
    expect(notes()).toEqual([]);
  });

  it("is still taken by one tap", () => {
    table("room-reveal", true);
    const { state } = session.getState();
    fireEvent.click(held());
    expect(session.getState().state).not.toBe(state);
  });

  it("has no button with a pointer, where pointing is enough", () => {
    table("room-reveal");
    expect(screen.queryAllByRole("button", { name: /^What the keywords on/ })).toEqual([]);
  });
});

describe("for a screen reader", () => {
  it("describes a card by what a click does, then its keywords", () => {
    table("room-reveal");
    const room = screen.getAllByTitle(/^Enter /)[0] as HTMLElement;
    expect(description(room)).toMatch(/^Enter .*When you Level Up, reveal the top 3/);
  });

  it("describes a card in a choice panel by its keywords", () => {
    table("order-cards");
    const cards = [...document.querySelectorAll<HTMLElement>(".dock .card[aria-describedby]")];
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) expect(description(card)).not.toBe("");
  });
});

describe("where the notes go on a small screen", () => {
  const phone = { width: 390, height: 760 };
  const hand = { left: 8, right: 382, top: 330, bottom: 450 };

  it("shares the clear part of the screen between the card and its notes", () => {
    const { region, height } = overlayBesideNotes(hand, phone, true);
    expect(region.bottom).toBeLessThanOrEqual(hand.top);
    expect(height).toBe(210);
    expect(region.right - region.left - height * (5 / 7)).toBeGreaterThanOrEqual(150);
  });

  it("stays clear of a card held up for a choice", () => {
    const card = { left: 10, right: 190, top: 60, bottom: 312 };
    const { region, height } = overlayBesideNotes(card, phone, false);
    expect(height).toBe(0);
    expect(region.top >= card.bottom || region.left >= card.right).toBe(true);
  });
});
