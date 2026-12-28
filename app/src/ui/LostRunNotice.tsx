/* The run played last time could not be picked up. Says why, and hands the run
 * over as a file, so it is never thrown away without the player's say. */

import { useState } from "react";

import { saveFile } from "./ExportControls";

export interface LostRun {
  /** Why it could not be picked up, as a sentence. */
  readonly why: string;
  /** What the browser had kept: a run file, unless it was damaged. */
  readonly text: string;
  /** Forget it for good. */
  readonly onDiscard: () => void;
}

export function LostRunNotice({ lostRun }: { readonly lostRun: LostRun }) {
  const [discarded, setDiscarded] = useState(false);
  if (discarded) return null;
  return (
    <p className="table__refusal" role="alert">
      <span>{lostRun.why} You can save a copy of it.</span>
      <button
        type="button"
        className="button button--small"
        title="The run as a .json run file: the seed, every move, the log and your notes."
        onClick={() => {
          saveFile({
            filename: "nvu-last-run.json",
            mime: "application/json",
            text: lostRun.text,
          });
        }}
      >
        Save a copy
      </button>
      <button
        type="button"
        className="button button--small"
        onClick={() => {
          lostRun.onDiscard();
          setDiscarded(true);
        }}
      >
        Discard
      </button>
    </p>
  );
}
