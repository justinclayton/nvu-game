/* The title screen the page opens on: the game's name and a menu, as a video
 * game opens. What the game is and how it is played is the rulebook's to say,
 * one press away.
 *
 * It only shows the run the browser kept. Going back to it, or starting one,
 * is the composition root's to do, once a button is pressed. */

import { floorName } from "@domain/setup";
import { RulebookButton } from "./Rulebook";
import "./splash.css";

/** Where the run the browser kept has got to. */
export interface LastRun {
  readonly floor: number;
  readonly turn: number;
  readonly finished: boolean;
}

interface Props {
  /** Null when there is no run to go back to. */
  readonly lastRun: LastRun | null;
  /** To the table: the kept run where it was left, or a new one if there is none. */
  readonly onPlay: () => void;
  /** To the table with a new run, in place of the kept one. */
  readonly onNewRun: () => void;
}

export function Splash({ lastRun, onPlay, onNewRun }: Props) {
  return (
    <main className="splash">
      <h1 className="splash__title">
        <span className="splash__north">North</span> <span className="splash__vs">vs</span>{" "}
        <span className="splash__up">Up</span>
      </h1>

      <div className="splash__menu">
        {lastRun?.finished ? (
          <>
            <button type="button" className="button button--primary" onClick={onNewRun}>
              New run
            </button>
            <button type="button" className="button" onClick={onPlay}>
              See how it ended
            </button>
          </>
        ) : (
          <button type="button" className="button button--primary" onClick={onPlay}>
            {lastRun ? "Continue run" : "Start a run"}
          </button>
        )}
        <RulebookButton />
      </div>

      {lastRun ? (
        <p className="splash__last-run">
          Your last run: {floorName(lastRun.floor)}, turn {lastRun.turn}
          {lastRun.finished ? ", finished" : ""}
        </p>
      ) : null}
    </main>
  );
}
