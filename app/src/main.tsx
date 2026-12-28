/* The composition root. This is the one place that knows a browser is involved:
 * it asks infrastructure for a seed, builds a session out of the card content,
 * and hands it to the UI. It also has the browser keep the run as it is played,
 * and picks that run up when the page opens again, once the player has pressed
 * their way in from the splash screen. No layer imports across the table here.
 */

import { StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";

import { keptRun, pickUpRun } from "@application/keptRun";
import { openRunFile, type Replay } from "@application/replay";
import { createSession, type Session } from "@application/session";
import { CARD_CONTENT } from "@content/index";
import { freshSeed } from "@infrastructure/seed";
import { readSimplified, writeSimplified } from "@infrastructure/settings";
import { keptRunSlot, lostRunSlot } from "@infrastructure/storage";
import { App } from "@ui/App";
import { KIT_REVISION } from "@ui/kit";
import { Splash, type LastRun } from "@ui/Splash";

const container = document.getElementById("root");
if (!container) throw new Error("index.html is missing #root");
const root: Root = createRoot(container, {
  /* A picked-up run the table cannot draw would break every reload the same
   * way. If it breaks before a move is made, set it aside and start afresh. */
  onUncaughtError(error) {
    console.error(error);
    const text = untouched ? keptRunSlot.read() : null;
    if (text === null) return;
    loseRun("Your last run could not be shown.", text);
    startFresh();
  },
});

/** True from picking a run up until the player's first move or note. */
let untouched = false;

/**
 * The run that could not be picked up: why, a line break, then what was kept.
 * Read once and held here, so it outlasts storage that will not take it.
 */
let lost: string | null = lostRunSlot.read();

/** Set the kept run aside, where the next run played does not overwrite it. */
function loseRun(why: string, text: string): void {
  keptRunSlot.write(null);
  lost = `${why}\n${text}`;
  lostRunSlot.write(lost);
}

function lostRun() {
  if (lost === null) return undefined;
  const end = lost.indexOf("\n");
  return {
    why: lost.slice(0, end),
    text: lost.slice(end + 1),
    onDiscard: () => {
      lost = null;
      lostRunSlot.write(null);
    },
  };
}

let stopKeeping = (): void => {
  /* nothing is being kept yet */
};

/**
 * Keep the run from here on, after every move, undo and note. A replay is not
 * the player's run until they take it over and play on, so until then it
 * leaves the kept run alone. With two tabs open, the last one played in wins.
 */
function keepAsPlayed(session: Session, replay?: Replay): void {
  stopKeeping();
  stopKeeping = session.subscribe((now, before) => {
    if (now.commands === before.commands && now.notes === before.notes) return;
    if (replay && !replay.getState().live) return;
    untouched = false;
    keptRunSlot.write(keptRun(now, new Date(), KIT_REVISION));
  });
}

function show(session: Session, replay?: Replay): void {
  keepAsPlayed(session, replay);
  root.render(
    <StrictMode>
      <App
        session={session}
        onNewRun={startFresh}
        onOpenRun={startReplay}
        replay={replay}
        simplified={{ initial: readSimplified(), onChange: writeSimplified }}
        lostRun={lostRun()}
      />
    </StrictMode>,
  );
}

/** A new run takes the place of the kept one, even before its first move. */
function startFresh(): void {
  untouched = false;
  keptRunSlot.write(null);
  show(createSession(freshSeed(), CARD_CONTENT, { simplified: readSimplified() }));
}

/** The run the browser kept, where it was left; a new one if there is none, or it cannot be picked up. */
function startWhereLeft(): void {
  const text = keptRunSlot.read();
  if (text !== null) {
    const picked = pickUpRun(text, CARD_CONTENT);
    if (picked.ok) {
      untouched = true;
      show(picked.session);
      return;
    }
    loseRun(picked.why, text);
  }
  startFresh();
}

/** Where the kept run has got to, or null if there is none to go back to. */
function lastRun(): LastRun | null {
  const text = keptRunSlot.read();
  const picked = text === null ? null : pickUpRun(text, CARD_CONTENT);
  if (!picked?.ok) return null;
  const { floor, turn, phase } = picked.session.getState().state;
  return { floor, turn, finished: phase === "GameOver" };
}

/**
 * The screen the page opens on. It reads the kept run and changes nothing: the
 * run is picked up, or set aside, when the player presses play, and by then it
 * may have moved on in another tab.
 */
function showSplash(): void {
  root.render(
    <StrictMode>
      <Splash lastRun={lastRun()} onPlay={startWhereLeft} onNewRun={startFresh} />
    </StrictMode>,
  );
}

/**
 * A run file (the `.json` export, or one the CLI or a bot wrote) opens as a
 * replay: the table at the seed, and a bar that steps through the recording.
 * A file that cannot be replayed leaves the table as it is, and the reason
 * comes back for the table to show.
 */
function startReplay(text: string): string | null {
  const opened = openRunFile(text, CARD_CONTENT);
  if (!opened.ok) return opened.reason;
  untouched = false;
  show(opened.replay.getState().session, opened.replay);
  return null;
}

/**
 * Dev only: `?fixture=<name>` opens the app already parked on a named state,
 * so a PR can carry a screenshot of a screen that otherwise takes several
 * turns of play to reach. The dynamic import, guarded by `import.meta.env.DEV`,
 * is what lets a production build tree-shake the loader and every fixture out.
 */
function startFromFixture(name: string): void {
  void import("./devFixtures").then(({ loadFixture, UnknownFixture }) => {
    const found = loadFixture(name);
    root.render(
      <StrictMode>
        {found.ok ? (
          <App session={found.session} onNewRun={startFresh} onOpenRun={startReplay} />
        ) : (
          <UnknownFixture requested={found.requested} fixtures={found.fixtures} />
        )}
      </StrictMode>,
    );
  });
}

function start(): void {
  if (import.meta.env.DEV) {
    const fixture = new URLSearchParams(window.location.search).get("fixture");
    if (fixture !== null) {
      startFromFixture(fixture);
      return;
    }
  }
  showSplash();
}

start();
