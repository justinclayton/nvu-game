/* The room, at reading size. A room card on the mat is card-sized, and its
 * threshold lines are what the whole turn is played against, so the brief
 * beside it prints them large, with what the pool has against each one.
 * Whether a line is met is the domain's answer. */

import { allThresholds, cannotFlee, stairwellsOnOffer, statPool, thresholdIsMet, thresholdLines } from "@domain/queries";
import type { GameState } from "@domain/types";
import { phaseName } from "./phase";

const PHASE_BLURB: Record<GameState["phase"], string> = {
  "Turn Start":
    "Reveal the top 3 rooms of the Floor deck. Choose one to enter and place in the Active Room slot. Then, both players draw to 5.",
  Play: "Play cards from your hand until you Clear the room or decide to Flee",
  Outcome: "Resolve the room's effects and collect your rewards",
  Cleanup: "Discarding the play zone and resolving end-of-turn effects",
  GameOver: "Game over",
};

const KIND_LABEL: Record<NonNullable<GameState["activeRoom"]>["kind"], string> = {
  room: "Room",
  stairwell: "Stairwell",
};

/** What meeting no challenge does on a Stairwell that cannot be Fled, by `rules.stairwellStand`. */
const NO_FLEE: Record<GameState["rules"]["stairwellStand"], string> = {
  runLost: "Cannot be Fled: meet no challenge and the run is lost.",
  payFleeAndStay: "Cannot be Fled: meet no challenge and you pay this, and face the room again next turn.",
  stay: "Cannot be Fled: meet no challenge and you face the room again next turn.",
};

/** What the phase asks of the players. At Turn Start a rule set's Stairwell changes it (domain/rules.ts). */
function blurbOf(state: GameState): string {
  if (state.phase !== "Turn Start") return PHASE_BLURB[state.phase];
  if (state.heldRoom) {
    return `You are still facing ${state.heldRoom.name}. No rooms are revealed. Both players draw to ${String(state.rules.handSize)}.`;
  }
  const offered = stairwellsOnOffer(state);
  if (state.floorDeck.length === 0 && offered.length > 0) {
    return `The Floor deck is empty. Go to the Stairwell. Then, both players draw to ${String(state.rules.handSize)}.`;
  }
  const reveal = `Reveal the top ${String(state.rules.roomsRevealed)} rooms of the Floor deck. Choose one to enter and place in the Active Room slot. Then, both players draw to ${String(state.rules.handSize)}.`;
  return offered.length > 0 && state.pending === null ? `${reveal} Or go to the set-aside Stairwell instead of revealing rooms.` : reveal;
}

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
              <b>{pool.oomph}</b> Oomph · <b>{pool.scramble}</b> Scramble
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
                  <span className="bline__need">{need}</span>
                  <span className="bline__outcome">{t.outcome}</span>
                  <span className="bline__have">{have}</span>
                </li>
              );
            })}
          </ul>
          <p className="brief__flee">
            <b>Flee</b> {room.flee.text}
            {/* A rule set may forbid Fleeing a Stairwell (rules.stairwellFlee): the printed line is then not a way out. */}
            {cannotFlee(state, room) ? <em className="brief__no-flee"> {NO_FLEE[state.rules.stairwellStand]}</em> : null}
          </p>
        </>
      ) : (
        <>
          <span className="brief__kind">{phaseName(state.phase)}</span>
          <p className="brief__blurb">{blurbOf(state)}</p>
          <span className="brief__pool">
            <b>{pool.oomph}</b> Oomph · <b>{pool.scramble}</b> Scramble
          </span>
        </>
      )}
    </div>
  );
}
