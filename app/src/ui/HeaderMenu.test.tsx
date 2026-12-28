// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSessionFrom } from "@application/session";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { App } from "./App";
import { MENU_QUERY } from "./metrics";

const noop = () => {
  /* nothing to do */
};

function table(small: boolean, onNewRun: () => void = noop) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: small && query === MENU_QUERY,
    media: query,
    addEventListener: noop,
    removeEventListener: noop,
  }));
  const state = buildFixture("play");
  if (!state) throw new Error("no fixture play");
  act(() => {
    render(<App session={createSessionFrom(state)} onNewRun={onNewRun} onOpenRun={() => null} />);
  });
}

const menu = () => screen.getByRole("button", { name: "Menu" });
const newRun = () => screen.queryByRole("button", { name: "New run" });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the header", () => {
  it("lays its buttons out in a row on a large screen", () => {
    table(false);
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
    expect(newRun()).not.toBeNull();
  });

  it("keeps Undo out and folds the rest into a menu on a small one", () => {
    const started = vi.fn();
    table(true, started);
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeNull();
    expect(newRun()).toBeNull();

    fireEvent.click(menu());
    fireEvent.click(newRun() as HTMLElement);
    expect(started).toHaveBeenCalledOnce();
    expect(newRun()).toBeNull();
  });

  it("stays open for a setting, and closes on a tap elsewhere or Escape", () => {
    table(true);
    fireEvent.click(menu());
    fireEvent.click(screen.getByLabelText("Debug"));
    expect(newRun()).not.toBeNull();
    fireEvent.pointerDown(document.body);
    expect(newRun()).toBeNull();

    fireEvent.click(menu());
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(newRun()).toBeNull();
  });
});
