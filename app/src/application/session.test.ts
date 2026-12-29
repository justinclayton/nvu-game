import { describe, expect, it } from "vitest";
import {
  FULL_CONTENT as CARD_CONTENT,
  OOMPH_3,
  card,
  pile,
  player,
  rig,
  standIn,
  room,
} from "@domain/__fixtures__/rig";
import { enterInShownOrder } from "@domain/queries";
import { DEFAULT_RULES } from "@domain/rules";
import {
  canUndo,
  createSession,
  createSessionFrom,
  loadSession,
  saveOf,
  type SavedRun,
  type Session,
} from "./session";

const content = CARD_CONTENT;
const SEED = 4242;

const newSession = () => createSession(SEED, content);

/** A session built from a seed always has one to save from. */
function mustSave(session: Session): SavedRun {
  const saved = saveOf(session.getState());
  if (!saved) throw new Error("a seeded session had no seed to save from");
  return saved;
}

/** Take a new run into the Play phase: flip, then enter the first room revealed. */
function throughTurnStart(session: Session): void {
  session.getState().dispatch({ type: "FLIP_ROOM" });
  const pending = session.getState().state.pending;
  const first = pending?.kind === "ChooseRoom" ? pending.options[0] : undefined;
  if (pending?.kind === "ChooseRoom" && first)
    session.getState().dispatch(enterInShownOrder(pending, first.id));
}

describe("dispatch", () => {
  it("replaces the state whole and appends to both logs", () => {
    const session = newSession();
    const before = session.getState();
    const result = session.getState().dispatch({ type: "FLIP_ROOM" });
    const after = session.getState();

    expect(result.ok).toBe(true);
    expect(after.state).not.toBe(before.state);
    expect(after.commands).toHaveLength(1);
    expect(after.events.length).toBeGreaterThan(before.events.length);
    expect(after.lastRejection).toBeNull();
  });

  it("stores a rejection and changes nothing else", () => {
    const session = newSession();
    const before = session.getState();
    const result = session.getState().dispatch({ type: "END_PLAY" });
    const after = session.getState();

    expect(result.ok).toBe(false);
    expect(after.state).toBe(before.state);
    expect(after.commands).toEqual(before.commands);
    expect(after.events).toEqual(before.events);
    expect(after.lastRejection?.code).toBe("WrongPhase");
  });

  it("clears the last rejection once a command lands", () => {
    const session = newSession();
    session.getState().dispatch({ type: "END_PLAY" });
    expect(session.getState().lastRejection).not.toBeNull();
    session.getState().dispatch({ type: "FLIP_ROOM" });
    expect(session.getState().lastRejection).toBeNull();
  });
});

describe("undo", () => {
  it("cannot reach back past a command that revealed hidden information", () => {
    const session = newSession();
    throughTurnStart(session);
    // The flip drew both hands to 5, all in the one command — that is itself
    // the checkpoint, so there is nothing before it in this run to undo to.
    expect(canUndo(session.getState())).toBe(false);
    expect(session.getState().undo()).toBe(false);
  });

  it("takes back a play, and the log with it", () => {
    const session = newSession();
    throughTurnStart(session);
    const beforePlay = session.getState();

    const red = beforePlay.state.Red;
    const card = red.hand[0];
    if (!card) throw new Error("Red drew nothing");
    const cost = card.cost;
    const payWith = red.hand.filter((c) => c.id !== card.id).slice(0, cost);
    if (payWith.length < cost) {
      // Nothing affordable was drawn; the point still stands on the flip alone.
      expect(canUndo(beforePlay)).toBe(false);
      return;
    }

    session.getState().dispatch({
      type: "PLAY_CARD",
      character: "Red",
      cardId: card.id,
      payWith: payWith.map((c) => c.id),
    });
    expect(session.getState().commands).toHaveLength(beforePlay.commands.length + 1);

    expect(session.getState().undo()).toBe(true);
    expect(session.getState().state).toEqual(beforePlay.state);
    expect(session.getState().commands).toEqual(beforePlay.commands);
    expect(session.getState().events).toEqual(beforePlay.events);
  });
});

describe("a \"you may draw\" question", () => {
  const synergyLink = () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3) }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [card("Synergy Link"), card("Duck Under")] }),
    });
    const session = createSessionFrom(state);
    const [link, payment] = state.Gray.hand;
    if (!link || !payment) throw new Error("rig");
    session.getState().dispatch({ type: "PLAY_CARD", character: "Gray", cardId: link.id, payWith: [payment.id] });
    return session;
  };

  it("can be declined, and the decline can be taken back", () => {
    const session = synergyLink();
    const asked = session.getState().state;
    expect(asked.pending?.kind).toBe("ChooseDraw");

    session.getState().dispatch({ type: "CHOOSE_DRAW", character: null, count: 0 });
    expect(session.getState().state.pending).toBeNull();
    expect(session.getState().state.Gray.hand).toHaveLength(0);

    expect(session.getState().undo()).toBe(true);
    expect(session.getState().state).toEqual(asked);
  });

  it("cannot be taken back once the card is drawn", () => {
    const session = synergyLink();
    session.getState().dispatch({ type: "CHOOSE_DRAW", character: "Gray", count: 1 });
    expect(session.getState().state.Gray.hand).toHaveLength(1);
    expect(session.getState().undo()).toBe(false);
  });
});

describe("save and replay", () => {
  it("a run is its seed plus its command log", () => {
    const session = newSession();
    throughTurnStart(session);
    const saved = mustSave(session);
    expect(saved.seed).toBe(SEED);
    expect(saved.commands).toEqual(session.getState().commands);
    expect(saved.commands.map((c) => c.type)).toEqual(["FLIP_ROOM", "CHOOSE_ROOM"]);
  });

  it("replays to exactly the same state", () => {
    const session = newSession();
    throughTurnStart(session);
    const loaded = loadSession(mustSave(session), content);
    expect(loaded.getState().state).toEqual(session.getState().state);
  });

  it("loads a saved run into a live session", () => {
    const session = newSession();
    throughTurnStart(session);
    const loaded = loadSession(mustSave(session), content);
    expect(loaded.getState().state).toEqual(session.getState().state);
    expect(loaded.getState().commands).toEqual(session.getState().commands);
  });

  it("has no seed to save from when the state was rigged into place", () => {
    const rigged = createSessionFrom(createSession(SEED, content).getState().state);
    expect(rigged.getState().seed).toBeNull();
    expect(saveOf(rigged.getState())).toBeNull();
  });

  it("says so when a save and the rules have diverged", () => {
    expect(() => loadSession({ seed: SEED, commands: [{ type: "END_PLAY" }] }, content)).toThrow(
      /Command 0 \(END_PLAY\) is no longer legal/,
    );
  });
});

describe("notes", () => {
  it("lands a note at the point the log has reached", () => {
    const session = newSession();
    session.getState().dispatch({ type: "FLIP_ROOM" });
    const after = session.getState().events.length;
    session.getState().note("  the floor is bigger than the rulebook says  ");
    expect(session.getState().notes).toEqual([
      { at: after, text: "the floor is bigger than the rulebook says" },
    ]);
  });

  it("ignores a note with nothing in it", () => {
    const session = newSession();
    session.getState().note("   ");
    expect(session.getState().notes).toEqual([]);
  });

  it("changes neither log, so a run replays the same with notes or without", () => {
    const session = newSession();
    throughTurnStart(session);
    const before = session.getState();
    session.getState().note("a thought");
    expect(session.getState().commands).toEqual(before.commands);
    expect(session.getState().events).toEqual(before.events);
    expect(loadSession(mustSave(session), content).getState().state).toEqual(before.state);
  });

  it("keeps a note about the thing being undone, at the new end of the log", () => {
    // A card printed at Cost 0 needs no payment, so the play is still
    // takeable back — a play reveals nothing.
    const session = createSessionFrom(
      rig({
        phase: "Play",
        activeRoom: room("Security Turnstile"),
        Red: player({ deck: pile("Shove", 4), hand: [standIn(OOMPH_3)] }),
        Gray: player({ deck: pile("Duck Under", 4) }),
      }),
    );
    const oomphCard = session.getState().state.Red.hand[0];
    if (!oomphCard) throw new Error("rig");
    session.getState().dispatch({
      type: "PLAY_CARD",
      character: "Red",
      cardId: oomphCard.id,
      payWith: [],
    });
    session.getState().note("that play should be easy to take back");
    const noted = session.getState().events.length;
    expect(noted).toBeGreaterThan(0);

    expect(session.getState().undo()).toBe(true);
    const [note] = session.getState().notes;
    expect(note?.text).toBe("that play should be easy to take back");
    expect(note?.at).toBe(session.getState().events.length);
    expect(note?.at).toBeLessThan(noted);
  });
});

describe("subscribing outside React", () => {
  it("notifies a selector on the event log", () => {
    const session = newSession();
    const seen: number[] = [];
    const stop = session.subscribe(
      (s) => s.events,
      (events) => seen.push(events.length),
    );
    session.getState().dispatch({ type: "FLIP_ROOM" });
    // The flip already lands in Play, so a second flip is what the rules
    // refuse here.
    session.getState().dispatch({ type: "FLIP_ROOM" });
    stop();
    // One notification for the first flip; the rejection changed no events.
    expect(seen).toHaveLength(1);
  });
});

describe("a run under other rules", () => {
  it("saves the options it changed and loads back as the same game", () => {
    const session = createSession(10020, CARD_CONTENT, { rules: { handSize: 6, roomsRevealed: 2 } });
    session.getState().dispatch({ type: "FLIP_ROOM" });
    const saved = saveOf(session.getState());
    expect(saved?.ruleOptions).toEqual({ handSize: 6, roomsRevealed: 2 });

    const loaded = loadSession(JSON.parse(JSON.stringify(saved)) as SavedRun, CARD_CONTENT);
    expect(loaded.getState().state).toEqual(session.getState().state);
    expect(loaded.getState().state.rules.handSize).toBe(6);
  });

  it("records no options for a run played by the rulebook", () => {
    const session = createSession(10020, CARD_CONTENT);
    const saved = saveOf(session.getState());
    expect(saved && "ruleOptions" in saved).toBe(false);
  });

  it("loads a run saved before the options existed as the rulebook's game", () => {
    const loaded = loadSession({ seed: 10020, simplified: true, commands: [{ type: "FLIP_ROOM" }] }, CARD_CONTENT);
    expect(loaded.getState().state.rules).toEqual(DEFAULT_RULES);
  });
});
