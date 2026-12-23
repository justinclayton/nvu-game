// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { createSession, createSessionFrom, type Session } from "@application/session";
import { FULL_CONTENT as CARD_CONTENT } from "@domain/__fixtures__/rig";
import { buildFixture } from "@domain/__fixtures__/scenarios";
import { App } from "./App";

/* A handful of smoke tests. The rules are tested in domain; what is checked
 * here is that the table renders what the state says and that a button the
 * rules forbid is not offered. */

const SEED = 20260901;
let session: Session;

const noop = () => {
  /* a new run is the composition root's business */
};

beforeEach(() => {
  session = createSession(SEED, CARD_CONTENT);
  render(<App session={session} onNewRun={noop} onOpenRun={() => null} />);
});

/** The first room revealed at Turn Start, as the button that enters it. */
const firstRevealedRoom = (): HTMLElement => {
  const [first] = screen.getAllByTitle(/^Enter /);
  if (!first) throw new Error("no room revealed");
  return first;
};

describe("the table", () => {
  it("shows both characters and the floor", () => {
    expect(screen.getByRole("heading", { name: "North vs Up" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Red" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Gray" })).toBeDefined();
    expect(screen.getByText("Floor 1")).toBeDefined();
  });

  it("offers the flip, and nothing else, at the start of a turn", () => {
    expect(screen.getByRole("button", { name: /Reveal the top rooms/ })).toBeDefined();
    expect(screen.queryByRole("button", { name: /check the room/ })).toBeNull();
  });

  it("reveals 3 rooms, names the one entered, and draws both hands to 5", () => {
    fireEvent.click(screen.getByRole("button", { name: /Reveal the top rooms/ }));
    fireEvent.click(firstRevealedRoom());
    const room = session.getState().state.activeRoom;
    expect(room).not.toBeNull();
    expect(screen.getAllByText(room?.name ?? "").length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-zone="red-hand"]')).toHaveLength(5);
    expect(document.querySelectorAll('[data-zone="gray-hand"]')).toHaveLength(5);
  });

  it("offers the room check once the flip has drawn both hands — there is no Draw phase to wait in", () => {
    fireEvent.click(screen.getByRole("button", { name: /Reveal the top rooms/ }));
    fireEvent.click(firstRevealedRoom());
    expect(screen.getByRole("button", { name: /check the room/ }).hasAttribute("disabled")).toBe(
      false,
    );
  });

  it("shows the rejection when a command the rules refuse gets through", () => {
    // The button for this would be greyed; dispatching past it is how a bug
    // would reach the player, and the message is what they would see.
    act(() => {
      session.getState().dispatch({ type: "END_PLAY" });
    });
    expect(screen.getByRole("alert").textContent).toMatch(
      /Cannot end the play phase during the Turn Start phase/,
    );
  });

  it("draws every card exactly once, face down in a deck until it is drawn", () => {
    const sprites = () => Array.from(document.querySelectorAll(".sprite"));
    const { state } = session.getState();
    const onTable =
      state.floorDeck.length +
      state.Red.deck.length +
      state.Gray.deck.length +
      state.pools.Red.length +
      state.pools.Gray.length +
      state.pools.goodStuff.length +
      state.pools.badStuff.length;
    expect(sprites()).toHaveLength(onTable);
    expect(sprites().every((s) => s.classList.contains("is-down"))).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /Reveal the top rooms/ }));
    expect(sprites()).toHaveLength(onTable);
    const revealedUp = sprites().filter((s) => !s.classList.contains("is-down"));
    expect(revealedUp.map((s) => s.getAttribute("data-zone"))).toEqual([
      "revealed",
      "revealed",
      "revealed",
    ]);

    fireEvent.click(firstRevealedRoom());
    expect(sprites()).toHaveLength(onTable);
    const faceUp = sprites().filter((s) => !s.classList.contains("is-down"));
    const { state: next } = session.getState();
    const expectedFaceUp = [
      "room",
      ...Array<string>(next.Red.hand.length).fill("red-hand"),
      ...Array<string>(next.Gray.hand.length).fill("gray-hand"),
    ].sort();
    expect(faceUp.map((s) => s.getAttribute("data-zone")).sort()).toEqual(expectedFaceUp);
  });

  it("writes the log outside React", () => {
    fireEvent.click(screen.getByRole("button", { name: /Reveal the top rooms/ }));
    fireEvent.click(firstRevealedRoom());
    const log = screen.getByLabelText("Log");
    expect(log.textContent).toContain("You are in:");
  });
});

describe("a 'you may draw' question", () => {
  const ask = (name: string) => {
    const state = buildFixture(name);
    if (!state) throw new Error(`no fixture ${name}`);
    act(() => {
      render(<App session={createSessionFrom(state)} onNewRun={noop} onOpenRun={() => null} />);
    });
  };
  const labels = () => screen.getAllByRole("button").map((b) => b.textContent);

  it("offers the draw and a way to decline", () => {
    ask("synergy-link-draw");
    expect(labels()).toEqual(expect.arrayContaining(["Draw 1", "Don't draw"]));
    expect(labels()).not.toContain("Draw 2");
  });

  it("offers 0, 1 or 2 for 'up to 2'", () => {
    ask("synergy-link-draw-two");
    expect(labels()).toEqual(expect.arrayContaining(["Draw 1", "Draw 2", "Don't draw"]));
  });

  it("declining leaves the hand as it was and clears the question", () => {
    const state = buildFixture("synergy-link-draw");
    if (!state) throw new Error("no fixture");
    const own = createSessionFrom(state);
    act(() => {
      render(<App session={own} onNewRun={noop} onOpenRun={() => null} />);
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Don't draw" })[0] as HTMLElement);
    expect(own.getState().state.pending).toBeNull();
    expect(own.getState().state.Gray.hand).toHaveLength(0);
  });
});

describe("debug mode", () => {
  const sprites = () => Array.from(document.querySelectorAll(".sprite"));

  it("is off by default: face-down piles stay face down", () => {
    const checkbox = screen.getByRole("checkbox", { name: "Debug" }) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    expect(sprites().some((s) => s.classList.contains("is-down"))).toBe(true);
  });

  it("turns every pile face up when switched on, and back when switched off", () => {
    const before = sprites().filter((s) => s.classList.contains("is-down")).length;
    expect(before).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("checkbox", { name: "Debug" }));
    expect(sprites().some((s) => s.classList.contains("is-down"))).toBe(false);

    fireEvent.click(screen.getByRole("checkbox", { name: "Debug" }));
    expect(sprites().filter((s) => s.classList.contains("is-down")).length).toBe(before);
  });

  it("reads a stacked pile's full contents from a panel", () => {
    const { state } = session.getState();
    fireEvent.click(screen.getByRole("checkbox", { name: "Debug" }));

    fireEvent.click(screen.getByRole("button", { name: /Read every card in Floor deck/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain(`${String(state.floorDeck.length)} card`);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("has no pile-reading affordance while debug is off", () => {
    expect(screen.queryByRole("button", { name: /Read every card in/ })).toBeNull();
  });
});

describe("the playtester's notes", () => {
  const log = () => document.querySelector(".log__lines") as HTMLElement;

  it("lands a typed note in the log, at the point it was typed", () => {
    fireEvent.click(screen.getByRole("button", { name: /Reveal the top rooms/ }));
    const before = log().textContent ?? "";

    const field = screen.getByLabelText("Note");
    fireEvent.change(field, { target: { value: "that room should not repeat" } });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));

    const lines = Array.from(log().querySelectorAll("li"));
    const note = lines[lines.length - 1];
    expect(note?.textContent).toBe("Note — that room should not repeat");
    expect(note?.className).toContain("log__line--note");
    // The note is added to the log, not instead of it.
    expect(log().textContent).toContain(before);
    expect(session.getState().notes).toEqual([
      { at: session.getState().events.length, text: "that room should not repeat" },
    ]);
  });

  it("empties the field once the note is in, and refuses an empty one", () => {
    const field = screen.getByLabelText("Note") as HTMLInputElement;
    expect(screen.getByRole("button", { name: "Add note" }).hasAttribute("disabled")).toBe(true);

    fireEvent.change(field, { target: { value: "  " } });
    expect(screen.getByRole("button", { name: "Add note" }).hasAttribute("disabled")).toBe(true);

    fireEvent.change(field, { target: { value: "a thought" } });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));
    expect(field.value).toBe("");
    expect(session.getState().notes).toHaveLength(1);
  });

  it("offers the run in all three formats", () => {
    for (const name of [".txt", ".csv", ".json"]) {
      expect(screen.getByRole("button", { name })).toBeDefined();
    }
  });
});

describe("the end of a run", () => {
  it("says who went Down, where, and how far the run got", () => {
    const state = buildFixture("game-over");
    if (!state) throw new Error("no fixture game-over");
    cleanup();
    render(<App session={createSessionFrom(state)} onNewRun={noop} onOpenRun={() => null} />);
    expect(screen.getAllByText("Game Over")).toHaveLength(2);
    const room = state.activeRoom ? ` in ${state.activeRoom.name}` : "";
    expect(
      screen.getByText(
        `Red went Down${room}. Floor ${String(state.floor)}, turn ${String(state.turn)}.`,
      ),
    ).toBeDefined();
  });
});

describe("opening a run file", () => {
  it("says in the header why a file was refused, and keeps the table", async () => {
    cleanup();
    render(<App session={session} onNewRun={noop} onOpenRun={() => "not a run file"} />);
    const input = document.querySelector<HTMLInputElement>(".open-run input");
    if (!input) throw new Error("no file input");
    const file = new File(["{}"], "run.json", { type: "application/json" });
    fireEvent.change(input, { target: { files: [file] } });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/not a run file/);
    expect(screen.getByRole("heading", { name: "Red" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("cards held up for a choice", () => {
  it("are drawn as the large face with all their text, and do not open the inspector", () => {
    cleanup();
    const state = buildFixture("card-reward");
    if (state?.pending?.kind !== "TakeReward") throw new Error("fixture lost its reward");
    render(<App session={createSessionFrom(state)} onNewRun={noop} onOpenRun={() => null} />);
    const withText = state.pending.cards.filter((c) => c.text !== "");
    expect(withText.length).toBeGreaterThan(0);
    for (const card of withText) {
      const face = screen.getByTitle(`Take ${card.name}`).querySelector(".card--large");
      expect(face).not.toBeNull();
      expect(face?.textContent).toContain(card.text);
    }
    const button = screen.getByTitle(`Take ${state.pending.cards[0]?.name ?? ""}`);
    fireEvent.mouseEnter(button);
    fireEvent.focus(button);
    expect(document.querySelector(".inspector")).toBeNull();
  });
});
