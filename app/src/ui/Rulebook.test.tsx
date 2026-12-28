// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSessionFrom, type Session } from "@application/session";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import source from "../../../rulebook.md?raw";
import { App } from "./App";
import { MENU_QUERY } from "./metrics";

const noop = () => {
  /* nothing to do */
};

let session: Session;

function table(small = false) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: small && query === MENU_QUERY,
    media: query,
    addEventListener: noop,
    removeEventListener: noop,
  }));
  const state = buildFixture("sharing-is-caring");
  if (!state) throw new Error("no fixture sharing-is-caring");
  session = createSessionFrom(state);
  render(<App session={session} onNewRun={noop} onOpenRun={() => null} />);
}

const open = () => {
  fireEvent.click(screen.getByRole("button", { name: "Rulebook" }));
  return screen.getByRole("dialog", { name: "Rulebook" });
};
const isClosed = () => screen.queryByRole("dialog") === null;

beforeEach(() => {
  /* jsdom draws no modal: these do what the browser does with one, as far as the page can tell. */
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    fireEvent(this, new Event("close"));
  };
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the rulebook", () => {
  it("shows every line of rulebook.md, with no Markdown marks left in", () => {
    table();
    const page = open();
    const squash = (s: string) => s.replace(/\s+/g, "");
    const shown = squash(page.querySelector(".rulebook__text")?.textContent ?? "");

    const lines = source.split("\n").filter((l) => !/^(# |Rules version:|---)/.test(l));
    let at = 0;
    for (const line of lines) {
      const words = squash(
        line
          .replace(/^\s*(>\s*|#+ |[-*] |\d+\. )+/, "")
          .replace(/[`*]/g, "")
          .replace(/ -- /g, " – ")
          .replace(/\.\.\./g, "…"),
      );
      const found = shown.indexOf(words, at);
      expect(found, `missing or out of order: ${line}`).toBeGreaterThanOrEqual(0);
      at = found + words.length;
    }
    expect(shown).not.toMatch(/[`*#]|^>/);
    const version = /^Rules version:\s*(\S+)/m.exec(source)?.[1] ?? "none";
    expect(within(page).getByText(version)).toBeDefined();
  });

  it("jumps to any section", () => {
    table();
    const page = open();
    const jump = within(page).getByLabelText<HTMLSelectElement>("Jump to a section");
    const options = Array.from(jump.options).slice(1);
    const headings = Array.from(page.querySelectorAll("h3, h4")).map((h) => h.textContent);
    expect(options.map((o) => o.text.trim())).toEqual(headings);

    const keywords = options.find((o) => o.text.trim() === "Room keywords");
    fireEvent.change(jump, { target: { value: keywords?.value } });
    expect(document.activeElement?.textContent).toBe("Room keywords");
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toEqual([
      document.activeElement,
    ]);
  });

  it("closes on Close, and on a click outside the page but not on it", () => {
    table();
    fireEvent.click(within(open()).getByRole("button", { name: "Close" }));
    expect(isClosed()).toBe(true);

    const page = open();
    fireEvent.click(within(page).getByText("Keywords", { selector: "h4" }));
    expect(isClosed()).toBe(false);
    fireEvent.click(page);
    expect(isClosed()).toBe(true);
  });

  it("opens from the menu on a small screen, and stays when the menu closes", () => {
    table(true);
    expect(screen.queryByRole("button", { name: "Rulebook" })).toBeNull();
    const menu = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(menu);
    const page = open();
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(page.closest(".header-menu")).toBeNull();
    fireEvent.click(within(page).getByRole("button", { name: "Close" }));
    expect(isClosed()).toBe(true);
  });

  it("leaves a payment in progress and the run as they were", () => {
    table();
    const charge = Array.from(document.querySelectorAll('[data-zone="red-hand"]')).find((card) =>
      card.textContent?.includes("Charge"),
    );
    fireEvent.click(charge as Element);
    expect(screen.getByText(/click the card again to cancel/)).toBeDefined();
    const { state, commands } = session.getState();

    fireEvent.click(within(open()).getByRole("button", { name: "Close" }));
    expect(screen.getByText(/click the card again to cancel/)).toBeDefined();
    expect(session.getState().state).toBe(state);
    expect(session.getState().commands).toBe(commands);
  });
});
