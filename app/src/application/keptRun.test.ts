import { describe, expect, it } from "vitest";
import { FULL_CONTENT as content } from "@domain/__fixtures__/rig";
import { costOf, enterInShownOrder, payOptions, playableCards } from "@domain/queries";
import type { RunFile } from "./exportRun";
import { keptRun, pickUpRun } from "./keptRun";
import { openRunFile, type ReplayRuleset } from "./replay";
import { canUndo, createSession, createSessionFrom, type Session } from "./session";

const SEED = 9;
const WHEN = new Date("2026-12-27T12:00:00.000Z");

/** Into the first room of a new run, with one card played that can still be taken back. */
function midTurn(): Session {
  const session = createSession(SEED, content);
  session.getState().dispatch({ type: "FLIP_ROOM" });
  const { pending } = session.getState().state;
  const first = pending?.kind === "ChooseRoom" ? pending.options[0] : undefined;
  if (pending?.kind !== "ChooseRoom" || !first) throw new Error("no room to enter");
  session.getState().dispatch(enterInShownOrder(pending, first.id));
  const { state } = session.getState();
  for (const character of ["Red", "Gray"] as const) {
    for (const card of playableCards(state, character)) {
      const payWith = payOptions(state, character, card.id)
        .slice(0, costOf(state, character, card))
        .map((c) => c.id);
      session.getState().dispatch({ type: "PLAY_CARD", character, cardId: card.id, payWith });
      if (canUndo(session.getState())) return session;
    }
  }
  throw new Error("this seed has no play to take back; pick another");
}

function keep(session: Session): string {
  const text = keptRun(session.getState(), WHEN);
  if (text === null) throw new Error("nothing was kept");
  return text;
}

function pickUp(text: string): Session {
  const picked = pickUpRun(text, content);
  if (!picked.ok) throw new Error(picked.why);
  return picked.session;
}

/** A kept run with some of it changed, as text again. */
const altered = (text: string, change: object) =>
  JSON.stringify({ ...(JSON.parse(text) as RunFile), ...change });

const whyNot = (text: string) => {
  const picked = pickUpRun(text, content);
  return picked.ok ? null : picked.why;
};

describe("picking up a kept run", () => {
  it("brings back the table, both logs and the notes", () => {
    const session = midTurn();
    session.getState().note("a thought");
    const before = session.getState();
    const after = pickUp(keep(session)).getState();
    expect(after.state).toEqual(before.state);
    expect(after.commands).toEqual(before.commands);
    expect(after.events).toEqual(before.events);
    expect(after.notes).toEqual(before.notes);
  });

  it("brings undo back, as far as it reached before", () => {
    const session = midTurn();
    session.getState().note("take that back?");
    const picked = pickUp(keep(session));
    for (const s of [session, picked]) {
      expect(s.getState().undo()).toBe(true);
      expect(s.getState().undo()).toBe(false);
    }
    expect(picked.getState().state).toEqual(session.getState().state);
    expect(picked.getState().notes).toEqual(session.getState().notes);
  });

  it("brings back what is left after an undo, not the move taken back", () => {
    const session = midTurn();
    session.getState().undo();
    const picked = pickUp(keep(session));
    expect(picked.getState().commands).toEqual(session.getState().commands);
    expect(canUndo(picked.getState())).toBe(false);
  });

  it("keeps a run file, so a saved copy opens as a replay", () => {
    expect(openRunFile(keep(midTurn()), content).ok).toBe(true);
  });
});

describe("what there is to keep", () => {
  it("is nothing before the first move or note", () => {
    const session = createSession(SEED, content);
    expect(keptRun(session.getState(), WHEN)).toBeNull();
    session.getState().note("a thought before starting");
    expect(pickUp(keep(session)).getState().notes).toHaveLength(1);
  });

  it("is nothing for a run rigged into place, which has no seed to replay from", () => {
    const rigged = createSessionFrom(midTurn().getState().state);
    rigged.getState().note("a thought");
    expect(keptRun(rigged.getState(), WHEN)).toBeNull();
  });
});

describe("a kept run the game has moved on from", () => {
  it("is refused on other rules or another card list, saying how far it got", () => {
    const text = keep(midTurn());
    for (const change of [{ rules: "R1" }, { cards: "another list" }]) {
      expect(whyNot(altered(text, change))).toBe(
        "The game has changed since your last run (Floor 1, turn 1), so it can't be picked up.",
      );
    }
  });

  it("is refused when every move is still legal but the table comes out different", () => {
    const text = keep(midTurn());
    const { run } = JSON.parse(text) as RunFile;
    const commands = run?.commands.slice(0, -1);
    expect(whyNot(altered(text, { run: { ...run, commands } }))).toMatch(/has changed/);
  });

  it("is refused when a move is no longer legal", () => {
    const text = keep(midTurn());
    const run = { seed: SEED, simplified: true, commands: [{ type: "END_PLAY" }] };
    expect(whyNot(altered(text, { run }))).toMatch(/has changed/);
  });
});

describe("a run kept under a rule set", () => {
  const proposal: ReplayRuleset = {
    id: "proposal",
    hash: "abc123",
    cardListId: "the proposal's cards",
    base: { rules: "R1" },
    rules: {},
    content,
  };
  const byId = (id: string) => (id === proposal.id ? proposal : undefined);
  const kept = () => {
    const text = keptRun(midTurn().getState(), WHEN, undefined, proposal);
    if (text === null) throw new Error("nothing was kept");
    return text;
  };

  it("records the rule set, and is picked up under it", () => {
    const text = kept();
    expect((JSON.parse(text) as RunFile).ruleset).toEqual({ id: "proposal", hash: "abc123", options: {} });
    const picked = pickUpRun(text, content, byId);
    expect(picked.ok && picked.rulesetId).toBe("proposal");
  });

  it("names no rule set when the run was under none", () => {
    const picked = pickUpRun(keep(midTurn()), content, byId);
    expect(picked.ok && picked.rulesetId).toBeNull();
  });

  it("is refused where the rule set is not to be had, or has become something else", () => {
    expect(whyNot(kept())).toMatch(/has changed/);
    const moved = pickUpRun(kept(), content, () => ({ ...proposal, hash: "def456" }));
    expect(moved.ok).toBe(false);
  });
});

describe("a damaged kept run", () => {
  it("is refused instead of throwing", () => {
    const text = keep(midTurn());
    const damaged = [
      "",
      "null",
      "[]",
      text.slice(0, 200),
      altered(text, { run: null }),
      altered(text, { run: { seed: "9", commands: [] } }),
      altered(text, { run: { seed: 9 } }),
      altered(text, { notes: [{ at: 1 }] }),
      altered(text, { floor: null }),
    ];
    for (const bad of damaged) expect(whyNot(bad)).toBe("Your last run could not be read back.");
  });
});
