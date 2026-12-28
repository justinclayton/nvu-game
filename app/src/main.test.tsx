// @vitest-environment jsdom
/* The page as the browser runs it: `main.tsx` is imported again for each time
 * the page opens, over the same localStorage. */
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { keptRun } from "@application/keptRun";
import { runData } from "@application/exportRun";
import { createSession, type Session } from "@application/session";
import { CARD_CONTENT } from "@content/index";
import { greedyPolicy } from "@sim/policy";
import { simulate } from "@sim/run";

const KEPT = "nvu.run";
const LOST = "nvu.run.lost";
const WHEN = new Date("2026-12-27T12:00:00.000Z");

/** Opens the page, on its splash screen, and gives back its root, for `switchTo` to come back to. */
async function openPage(): Promise<HTMLElement> {
  document.body.innerHTML = '<div id="root"></div>';
  const page = document.body.firstElementChild as HTMLElement;
  vi.resetModules();
  await act(async () => {
    await import("./main");
  });
  return page;
}

const switchTo = (page: HTMLElement) => {
  document.body.replaceChildren(page);
};

const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

/** Opens the page and goes to the table as a player would who wants their last run back. */
async function openTable(): Promise<HTMLElement> {
  const page = await openPage();
  fireEvent.click(
    screen.getByRole("button", { name: /^(Start a run|Continue run|See how it ended)$/ }),
  );
  return page;
}

function startTurn(): void {
  press("Start Next Turn");
  const [first] = screen.getAllByTitle(/^Enter /);
  if (!first) throw new Error("no room revealed");
  fireEvent.click(first);
}

function typeNote(text: string): void {
  fireEvent.change(screen.getByLabelText("Note"), { target: { value: text } });
  press("Add note");
}

/** What a player would compare: the header, every log line, and what is in each place. */
const seen = () => ({
  where: document.querySelector(".table__meta")?.textContent,
  log: Array.from(document.querySelectorAll(".log__lines li")).map((li) => li.textContent),
  zones: Array.from(document.querySelectorAll(".sprite"))
    .map((s) => `${s.getAttribute("data-zone") ?? ""} ${s.textContent}`)
    .sort(),
});

const isNewRun = () => {
  expect(screen.getByText("Turn 0")).toBeDefined();
  expect(screen.getByRole("button", { name: "Start Next Turn" })).toBeDefined();
};

/** A bot's run of this seed: that many moves in, or to its end if it gets there. */
function botRun(seed: number, maxCommands = 400): Session {
  const session = createSession(seed, CARD_CONTENT);
  for (const c of simulate(seed, greedyPolicy, CARD_CONTENT, { maxCommands }).commands) {
    session.getState().dispatch(c);
  }
  return session;
}

const keepInBrowser = (session: Session, change: object = {}) => {
  const kept = JSON.parse(keptRun(session.getState(), WHEN) ?? "null") as object;
  localStorage.setItem(KEPT, JSON.stringify({ ...kept, ...change }));
};

async function openFile(text: string): Promise<void> {
  const input = document.querySelector<HTMLInputElement>(".open-run input");
  if (!input) throw new Error("no file input");
  fireEvent.change(input, { target: { files: [new File([text], "run.json")] } });
  await screen.findByRole("group", { name: "Replay" });
}

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the splash screen", () => {
  const splash = () => document.querySelector(".splash");
  const buttons = () => screen.getAllByRole("button").map((b) => b.textContent);

  it("comes before the table, says what the game is, and starts a run", async () => {
    await openPage();
    expect(screen.getByRole("heading", { name: "North vs Up" })).toBeDefined();
    expect(splash()?.textContent).toMatch(/cooperative roguelike deckbuilding card game/);
    expect(document.querySelector(".table")).toBeNull();
    expect(buttons()).toEqual(["Start a run"]);

    press("Start a run");
    expect(splash()).toBeNull();
    isNewRun();
  });

  it("goes back to a run in progress, and only looks at it until then", async () => {
    keepInBrowser(botRun(1, 12));
    const kept = localStorage.getItem(KEPT);
    await openPage();
    expect(splash()?.textContent).toMatch(/Your last run: Floor \d+, turn \d+C/);
    expect(buttons()).toEqual(["Continue run"]);
    expect(localStorage.getItem(KEPT)).toBe(kept);

    press("Continue run");
    expect(seen().log.length).toBeGreaterThan(1);
    expect(localStorage.getItem(KEPT)).toBe(kept);
  });

  it("offers a new run first when the last one is finished", async () => {
    keepInBrowser(botRun(9));
    await openPage();
    expect(splash()?.textContent).toMatch(/finished/);
    expect(buttons()).toEqual(["New run", "See how it ended"]);
    press("New run");
    isNewRun();
    expect(localStorage.getItem(KEPT)).toBeNull();
  });

  it("goes to the run as another tab has since left it", async () => {
    const firstTab = await openPage();
    await openTable();
    startTurn();
    const left = seen();
    switchTo(firstTab);
    press("Start a run");
    expect(seen()).toEqual(left);
  });

  it("changes nothing when the last run cannot be picked up; the table says why", async () => {
    keepInBrowser(botRun(1, 12), { rules: "R1" });
    const kept = localStorage.getItem(KEPT);
    await openPage();
    expect(buttons()).toEqual(["Start a run"]);
    expect(localStorage.getItem(KEPT)).toBe(kept);
    expect(localStorage.getItem(LOST)).toBeNull();

    press("Start a run");
    expect(screen.getByRole("alert").textContent).toMatch(
      /The game has changed since your last run/,
    );
  });

  it("does not come back for a new run", async () => {
    await openTable();
    startTurn();
    press("New run");
    expect(splash()).toBeNull();
    isNewRun();
  });
});

describe("opening the page again", () => {
  it("picks the run up where it was left, notes in place", async () => {
    await openTable();
    startTurn();
    typeNote("that room again");
    const left = seen();
    expect(left.log).toContain("Note — that room again");

    await openTable();
    expect(seen()).toEqual(left);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: "End Turn" })).toBeDefined();
  });

  it("starts a new run when nothing was played", async () => {
    await openTable();
    expect(localStorage.getItem(KEPT)).toBeNull();
    await openTable();
    isNewRun();
  });

  it("shows how a finished run ended, until the player goes again", async () => {
    const finished = botRun(9);
    expect(finished.getState().state.phase).toBe("GameOver");
    keepInBrowser(finished);
    await openPage();
    press("See how it ended");
    expect(document.querySelector(".over__summary")).not.toBeNull();
    press("Go again");
    await openTable();
    isNewRun();
  });
});

describe("the kept run", () => {
  it("is replaced by New run, even before its first move", async () => {
    await openTable();
    startTurn();
    press("New run");
    expect(localStorage.getItem(KEPT)).toBeNull();
    await openTable();
    isNewRun();
  });

  it("is left alone by a replay until the player takes it over and plays on", async () => {
    await openTable();
    startTurn();
    const mine = localStorage.getItem(KEPT);
    expect(mine).not.toBeNull();

    await openFile(runData(botRun(1, 12).getState(), WHEN).text);
    press("Step");
    press("Next turn");
    press("Take over");
    expect(localStorage.getItem(KEPT)).toBe(mine);

    typeNote("playing on from here");
    const now = JSON.parse(localStorage.getItem(KEPT) ?? "null") as { run: { seed: number } };
    expect(now.run.seed).toBe(1);
  });

  it("is the last one played in when two tabs are open", async () => {
    const firstTab = await openTable();
    startTurn();
    await openTable();
    typeNote("from the second tab");
    switchTo(firstTab);
    typeNote("from the first tab");

    await openTable();
    expect(seen().log).toContain("Note — from the first tab");
    expect(seen().log).not.toContain("Note — from the second tab");
  });
});

describe("a run that cannot be picked up", () => {
  const notice = () => screen.queryByRole("alert")?.textContent ?? null;

  it("is said to be from an older game, and stays until it is discarded", async () => {
    keepInBrowser(botRun(1, 12), { rules: "R1" });
    await openTable();
    isNewRun();
    expect(notice()).toMatch(/The game has changed since your last run/);
    expect(screen.getByRole("button", { name: "Save a copy" })).toBeDefined();

    // Playing the new run does not overwrite it.
    startTurn();
    const left = seen();
    await openTable();
    expect(seen()).toEqual(left);
    expect(notice()).toMatch(/The game has changed since your last run/);

    press("Discard");
    expect(notice()).toBeNull();
    await openTable();
    expect(notice()).toBeNull();
    expect(seen()).toEqual(left);
  });

  it("is said to be unreadable when it is damaged", async () => {
    localStorage.setItem(KEPT, '{"format":"nvu-run/1","ru');
    await openTable();
    isNewRun();
    expect(notice()).toMatch(/could not be read back/);
  });

  it("does not break the page every time it opens when the table cannot draw it", async () => {
    keepInBrowser(botRun(1, 12));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.doMock("@ui/App", () => ({
      App: ({ session }: { session: Session }) => {
        if (session.getState().commands.length > 0) throw new Error("cannot draw this");
        return <p>a new run</p>;
      },
    }));
    // Inside act() React hands the error to the test instead of to the page.
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    env.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      document.body.innerHTML = '<div id="root"></div>';
      vi.resetModules();
      await import("./main");
      (await screen.findByRole("button", { name: "Continue run" })).click();
      await vi.waitFor(() => {
        expect(document.body.textContent).toBe("a new run");
      });
    } finally {
      env.IS_REACT_ACT_ENVIRONMENT = true;
      vi.doUnmock("@ui/App");
    }
    expect(localStorage.getItem(KEPT)).toBeNull();
    expect(localStorage.getItem(LOST)).toMatch(/^Your last run could not be shown\.\n\{/);
  });
});

describe("storage that will not cooperate", () => {
  it("does not stop the game when it is full", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    await openTable();
    startTurn();
    expect(screen.getByRole("button", { name: "End Turn" })).toBeDefined();
  });

  it("does not stop the game when the browser blocks it", async () => {
    const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    if (!own) throw new Error("no localStorage to block");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("blocked");
      },
    });
    try {
      await openTable();
      startTurn();
      expect(screen.getByRole("button", { name: "End Turn" })).toBeDefined();
    } finally {
      Object.defineProperty(globalThis, "localStorage", own);
    }
  });
});
