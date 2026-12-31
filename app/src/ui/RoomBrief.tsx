/* The room, at reading size. A room card on the mat is card-sized, and its
 * threshold lines are what the whole turn is played against, so the brief
 * beside it prints them large, with what the pool has against each one.
 * Whether a line is met is the domain's answer. */

import { allThresholds, statPool, thresholdIsMet, thresholdLines } from "@domain/queries";
import type { GameState } from "@domain/types";
import { phaseName } from "./phase";
import { StatWords } from "./StatWords";

const PHASE_BLURB: Record<GameState["phase"], string> = {
  "Turn Start":
    "Reveal the top 3 rooms of the Floor deck. Choose one to enter and place in the Active Room slot. Then, both players draw to 5.",
  Play: "Play cards from your hand until you Clear the room or decide to Flee",
  Outcome: "Resolve the room's effects and collect your rewards",
  Cleanup: "Resolving end-of-turn effects, then discarding the play zone and the Bad Stuff held this turn",
  GameOver: "Game over",
};

const KIND_LABEL: Record<NonNullable<GameState["activeRoom"]>["kind"], string> = {
  room: "Room",
  stairwell: "Stairwell",
};

export function RoomBrief({ state }: { readonly state: GameState }) {
  const room = state.activeRoom;
  const pool = statPool(state);

  return (
    <div className={room ? `brief brief--${room.kind}` : "brief brief--empty"}>
      {room ? (
        <>
          <div className="brief__head">
            <span className="brief__kind">{KIND_LABEL[room.kind]}</span>
            <h2 className="brief__name">{room.name}</h2>
            <span
              className="brief__pool"
              title="The stat pool: every card in the play zone, added up"
            >
              <b>{pool.oomph}</b> <StatWords text="Oomph" /> · <b>{pool.scramble}</b>{" "}
              <StatWords text="Scramble" />
            </span>
          </div>
          <ul className="brief__lines">
            {allThresholds(room).map((t, i) => {
              const first = room.challenges.slice(1).some((c) => c.thresholds[0] === t);
              const met = thresholdIsMet(state, t);
              const lines = thresholdLines(t);
              const need = lines.map((l) => `${l.stat} ${l.required}`).join(" and ");
              const have = lines.map((l) => (l.stat === "Oomph" ? pool.oomph : pool.scramble)).join(" / ");
              return (
                <li key={i} className={(met ? "bline is-met" : "bline") + (first ? " bline--new-challenge" : "")}>
                  <span className="bline__need">
                    <StatWords text={need} />
                  </span>
                  <span className="bline__outcome">
                    <StatWords text={t.outcome} />
                  </span>
                  <span className="bline__have">{have}</span>
                </li>
              );
            })}
          </ul>
          <p className="brief__flee">
            <b>Flee</b> <StatWords text={room.flee.text} />
          </p>
        </>
      ) : (
        <>
          <span className="brief__kind">{phaseName(state.phase)}</span>
          <p className="brief__blurb">{PHASE_BLURB[state.phase]}</p>
          <span className="brief__pool">
            <b>{pool.oomph}</b> <StatWords text="Oomph" /> · <b>{pool.scramble}</b>{" "}
            <StatWords text="Scramble" />
          </span>
        </>
      )}
    </div>
  );
}
