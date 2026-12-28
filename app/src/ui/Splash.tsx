/* What the page opens on: what this game is, who the two characters are, and
 * the way in. Its words are the rulebook's ("Intro" and "About the game"); the
 * flavor text there is still to be written, so none is made up here.
 *
 * It only shows the run the browser kept. Going back to it, or starting one,
 * is the composition root's to do, once a button is pressed. */

import { floorName } from "@domain/setup";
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
      <div className="splash__side">
        <header className="splash__title">
          <h1>North vs Up</h1>
          <p>A cooperative roguelike deckbuilding card game for two players</p>
        </header>
        <Tower />
      </div>

      <div className="splash__side">
        <div className="splash__about">
          <p>
            Work together to ascend the tower, reach the rooftop and defeat what awaits you. Both
            players share this screen.
          </p>
          <dl className="splash__roles">
            <div className="splash__role splash__role--red">
              <dt>Red</dt>
              <dd>Aggressive and headstrong</dd>
            </div>
            <div className="splash__role splash__role--gray">
              <dt>Gray</dt>
              <dd>Scrambling and resourceful</dd>
            </div>
          </dl>
        </div>
        <div className="splash__ways-in">
          {lastRun ? (
            <p>
              Your last run: {floorName(lastRun.floor)}, turn {lastRun.turn}
              {lastRun.finished ? ", finished" : ""}
            </p>
          ) : null}
          <div className="splash__actions">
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
          </div>
        </div>
      </div>
    </main>
  );
}

/** Each numbered floor is a step in from the one under it, as on the room cards' backs. */
const FLOORS = [1, 2, 3, 4, 5].map((floor) => {
  const inset = 20 + (floor - 1) * 18;
  return { floor, x: inset, y: 190 - floor * 28, width: 240 - 2 * inset };
});

/** The tower: five floors and the Roof. Red goes straight up it; Gray takes the steps. */
function Tower() {
  return (
    <svg className="splash__tower" viewBox="0 0 240 200" aria-hidden="true">
      {FLOORS.map(({ floor, x, y, width }) => (
        <g key={floor}>
          <rect className="splash__floor" x={x} y={y} width={width} height="28" />
          <text className="splash__floor-number" x="120" y={y + 20}>
            {floor}
          </text>
        </g>
      ))}
      <rect className="splash__roof" x="106" y="42" width="28" height="8" />
      <path
        className="splash__goal"
        d="M120 8 C121 17 124 20 133 21 C124 22 121 25 120 34 C119 25 116 22 107 21 C116 20 119 17 120 8 Z"
      />
      <path className="splash__route splash__route--red" pathLength="1" d="M3 190 L93 50" />
      <path className="splash__arrow" d="M99 40 L98 55 L87 48 Z" />
      <path
        className="splash__route splash__route--gray"
        pathLength="1"
        d="M234 190 H227 V155 H209 V127 H191 V99 H173 V71 H155 V46 H142"
      />
      <circle className="splash__spark" cx="142" cy="46" r="4" />
      <path className="splash__ground" d="M0 190.5 H240" />
    </svg>
  );
}
