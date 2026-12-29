/* The table: both characters on one screen, the floor between them.
 *
 * The mat draws the state; this component owns the one piece of UI state the
 * rules do not — a payment in progress — and turns clicks into commands.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type { Replay } from "@application/replay";
import { canUndo, type SessionState } from "@application/session";
import { plural } from "@domain/plural";
import { costOf, goToStairwell, payOptions } from "@domain/queries";
import { floorName } from "@domain/setup";
import type { Card, Character, Command, DomainEvent, GameState, Room } from "@domain/types";
import { type Paying } from "./CardLayer";
import { Controls } from "./Controls";
import { EventLog } from "./EventLog";
import { HeaderMenu } from "./HeaderMenu";
import { useTouchInspect, type Inspected } from "./Inspector";
import { LostRunNotice, type LostRun } from "./LostRunNotice";
import { Mat } from "./Mat";
import { MENU_QUERY } from "./metrics";
import { moveDelays, type ZoneId } from "./placements";
import { OpenRun } from "./OpenRun";
import { phaseName } from "./phase";
import { PilePanel } from "./PilePanel";
import { ReplayBar } from "./ReplayBar";
import { isProposal, RuleSetPicker, RuleSetStrip, type RuleSetSetting } from "./RuleSet";
import { RulebookButton } from "./Rulebook";
import { useMediaQuery } from "./useMediaQuery";
import { useMetrics } from "./useMetrics";
import { useSession, useSessionState } from "./useSession";
import { KIT_REVISION } from "./kit";

interface Props {
  readonly onNewRun: () => void;
  /** Whether the next new run picks orders at random, and how to change that. Left out, the table offers no setting. */
  readonly simplified?: SimplifiedSetting | undefined;
  /** A run file's text, dropped or picked, to replay; returns why it was refused, or null. */
  readonly onOpenRun: (text: string) => string | null;
  /** Set while a recording is being stepped through; the table is view-only until taken over. */
  readonly replay?: Replay | undefined;
  /** The rule set this run is under and the ones a new run can start under. Left out, the table offers no picker. */
  readonly ruleset?: RuleSetSetting | undefined;
  /** The run played last time, when it could not be picked up. */
  readonly lostRun?: LostRun | undefined;
}

export interface SimplifiedSetting {
  readonly initial: boolean;
  readonly onChange: (on: boolean) => void;
}

export function Table({ onNewRun, onOpenRun, replay, simplified, ruleset, lostRun }: Props) {
  const proposed = ruleset && isProposal(ruleset.current) ? ruleset.current : null;
  const [nextSimplified, setNextSimplified] = useState(simplified?.initial ?? true);
  const session = useSession();
  const replaying = useStore(replay ?? NO_REPLAY, (r) => r !== null && !r.live);
  const state = useSessionState((s: SessionState) => s.state);
  const events = useSessionState((s: SessionState) => s.events);
  const rejection = useSessionState((s: SessionState) => s.lastRejection);
  const undoable = useSessionState(canUndo);
  const metrics = useMetrics();
  const touch = useTouchInspect();
  const menu = useMediaQuery(MENU_QUERY);
  const [paying, setPaying] = useState<Paying | null>(null);
  const [inspected, setInspected] = useState<Inspected | null>(null);
  /* Debug mode: a playtester's view, not a rule. Off by default, and nothing
   * under `execute` ever reads it — it only changes what `placements()` hands
   * back to the card layer. */
  const [debug, setDebug] = useState(false);
  const [openPile, setOpenPile] = useState<ZoneId | null>(null);
  /* A file being dragged over the page, and why the last run file was refused. */
  const [dropping, setDropping] = useState(false);
  const [runRefusal, setRunRefusal] = useState<string | null>(null);
  const openRun = (text: string) => {
    setRunRefusal(onOpenRun(text));
  };
  /* Which way the rooms passed over at Turn Start go under the floor deck: in
   * the order revealed, or reversed. Back to revealed order for each new reveal. */
  const [bottomReversed, setBottomReversed] = useState(false);
  const revealed = state.pending?.kind === "ChooseRoom" ? state.pending.options : [];
  const ordersRest = state.pending?.kind === "ChooseRoom" && state.pending.ordersRest;
  const revealedKey = revealed.map((r) => r.id).join(",");
  useEffect(() => {
    setBottomReversed(false);
  }, [revealedKey]);
  /* The events the last command produced, and only on the render that shows
   * them, so the cards it moved can leave one after another. */
  const seenEvents = useRef(events.length);
  const fresh = events.length > seenEvents.current ? events.slice(seenEvents.current) : [];
  useEffect(() => {
    seenEvents.current = events.length;
  }, [events]);
  const delays = moveDelays(fresh);

  const dispatch = useCallback(
    (command: Command) => {
      if (replaying) return;
      session.getState().dispatch(command);
      setPaying(null);
    },
    [session, replaying],
  );

  const enterRoom = (room: Room) => {
    const passed = ordersRest ? revealed.filter((r) => r.id !== room.id).map((r) => r.id) : [];
    dispatch({
      type: "CHOOSE_ROOM",
      roomId: room.id,
      bottom: bottomReversed ? passed.reverse() : passed,
    });
  };

  /* Picking a card in hand: a free card is played at once, and a card with a
   * cost starts a payment. The set of legal payments is `payOptions`. */
  const pickCard = useCallback(
    (character: Character, card: Card) => {
      if (replaying) return;
      const play = (by: Character, cardId: Card["id"], payWith: readonly Card["id"][]) => {
        session.getState().dispatch({ type: "PLAY_CARD", character: by, cardId, payWith });
        setPaying(null);
      };
      const legal =
        paying !== null && payOptions(state, paying.character, paying.cardId).some((c) => c.id === card.id);
      if (!paying || (paying.character !== character && !legal)) {
        if (costOf(state, character, card) === 0) {
          play(character, card.id, []);
        } else {
          setPaying({ character, cardId: card.id, chosen: [] });
        }
        return;
      }
      if (card.id === paying.cardId) {
        setPaying(null); // click it again to cancel
        return;
      }
      if (!legal) return;
      const chosen = paying.chosen.includes(card.id)
        ? paying.chosen.filter((id) => id !== card.id)
        : [...paying.chosen, card.id];
      const by = paying.character;
      if (chosen.length === costOf(state, by, cardById(state, by, paying.cardId))) {
        play(by, paying.cardId, chosen);
      } else {
        setPaying({ ...paying, chosen });
      }
    },
    [session, state, paying, replaying],
  );

  /* The zoomed card follows the pointer's hover; a card that moves out from
   * under the pointer fires no leave event, so a state change clears it, and
   * so does a pile panel opening or closing. */
  useEffect(() => {
    setInspected(null);
  }, [state, openPile]);

  /* What a payment in progress still needs, said where the player is looking:
   * next to the paying hand, and in the bar with the way out. */
  const payingNeed =
    paying && state[paying.character].hand.some((c) => c.id === paying.cardId)
      ? `choose ${plural(
          costOf(state, paying.character, cardById(state, paying.character, paying.cardId)) -
            paying.chosen.length,
          "more card",
        )} to discard`
      : null;
  const payingHint =
    paying && payingNeed
      ? `${paying.character}: ${payingNeed}, or click the card again to cancel.`
      : null;

  /* The header's pieces. A small screen folds everything but Undo into a menu,
   * so the header stays one row and a stray tap can't start a new run. */
  const kit =
    KIT_REVISION === undefined ? null : (
      <span className="table__kit" title="Kit revision: rules, card list, engine build.">
        {KIT_REVISION}
      </span>
    );
  const settings = (
    <>
      <label
        className="debug-toggle"
        title="Turn every pile face up, for inspecting the table."
      >
        <input
          type="checkbox"
          checked={debug}
          onChange={(e) => {
            setDebug(e.target.checked);
            if (!e.target.checked) setOpenPile(null);
          }}
        />
        Debug
      </label>
      {simplified ? (
        <label
          className="debug-toggle"
          title="Rooms and cards going back to a deck, and effects that happen at the same time, take a random order instead of asking. Applies from the next new run."
        >
          <input
            type="checkbox"
            checked={nextSimplified}
            onChange={(e) => {
              setNextSimplified(e.target.checked);
              simplified.onChange(e.target.checked);
            }}
          />
          Random order
        </label>
      ) : null}
      {ruleset && ruleset.all.length > 1 ? <RuleSetPicker setting={ruleset} /> : null}
      <OpenRun onOpen={openRun} />
    </>
  );
  const newRun = (
    <button type="button" className="button" onClick={onNewRun}>
      New run
    </button>
  );

  return (
    <main
      className={`table-page${replaying ? " table--replaying" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes("Files")) setDropping(true);
      }}
      onDragLeave={(e) => {
        /* Leaving one element for another inside the page is not leaving the page. */
        if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) {
          setDropping(false);
        }
      }}
      onClick={(e) => {
        /* Touch: a tap anywhere but on a card puts the zoom away. */
        if (
          touch &&
          !(e.target instanceof Element && e.target.closest(".sprite, .is-inspectable"))
        ) {
          setInspected(null);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDropping(false);
        const file = e.dataTransfer.files[0];
        if (file) void file.text().then(openRun);
      }}
    >
      <div className="table">
        <header className="table__head">
          <h1>North vs Up</h1>
          <div className="table__meta">
            <span>{floorName(state.floor)}</span>
            <span>Turn {state.turn}</span>
            <span className="table__phase">{phaseName(state.phase)}</span>
            {menu ? null : kit}
          </div>
          <div className="table__actions">
            {menu ? null : settings}
            {menu ? null : <RulebookButton />}
            <button
              type="button"
              className="button"
              disabled={!undoable || replaying}
              title="Undo reaches back to the last thing that showed you a card."
              onClick={() => {
                session.getState().undo();
                setPaying(null);
              }}
            >
              Undo
            </button>
            {menu ? (
              <HeaderMenu>
                <RulebookButton />
                {settings}
                {newRun}
                {kit}
              </HeaderMenu>
            ) : (
              newRun
            )}
          </div>
          {proposed ? <RuleSetStrip ruleset={proposed} /> : null}
          {ruleset?.unknown ? (
            <p className="table__refusal" role="alert">
              <span>
                No rule set &ldquo;{ruleset.unknown}&rdquo; is bundled with this table. This run is on the rulebook and
                the card list as they stand.
              </span>
            </p>
          ) : null}
          {runRefusal ? (
            <p className="table__refusal" role="alert">
              <span>That file can&apos;t be replayed: {runRefusal}</span>
              <button
                type="button"
                className="button button--small"
                onClick={() => {
                  setRunRefusal(null);
                }}
              >
                Dismiss
              </button>
            </p>
          ) : null}
          {lostRun ? <LostRunNotice lostRun={lostRun} /> : null}
        </header>

        <Mat
          state={state}
          metrics={metrics}
          delays={delays}
          paying={paying}
          payingNeed={payingNeed}
          onPickCard={pickCard}
          onPickReward={(_c, card) => {
            if (state.pending?.kind === "TakeReward") {
              dispatch({ type: "TAKE_REWARD", cardId: card.id });
            } else if (state.pending?.kind === "ChooseGoodStuff") {
              dispatch({ type: "CHOOSE_CARDS", cardIds: [card.id] });
            }
          }}
          onPickRoom={enterRoom}
          onPickStairwell={(stairwell) => {
            dispatch(goToStairwell(state, stairwell));
          }}
          inspected={openPile ? null : inspected}
          onInspect={setInspected}
          debug={debug}
          onOpenPile={setOpenPile}
        />

        <EventLog />
      </div>

      {/* Whatever the game is waiting for stays on screen at the bottom of the
          window while the mat scrolls beneath it. */}
      <section className="dock" aria-label="Your move">
        <div className="dock__inner">
          {rejection ? (
            <p className="rejection" role="alert">
              {rejection.message}
            </p>
          ) : null}
          {replaying && replay ? (
            <ReplayBar replay={replay} />
          ) : state.phase === "GameOver" ? (
            <section className="over">
              <h2>{state.outcome === "Victory" ? "You reach the rooftop." : "You lose"}</h2>
              <p className="over__summary">{howTheRunEnded(state, events)}</p>
              <button type="button" className="button button--primary" onClick={onNewRun}>
                Go again
              </button>
            </section>
          ) : (
            <Controls
              state={state}
              dispatch={dispatch}
              hint={payingHint}
              inspected={inspected}
              onInspect={setInspected}
              bottomReversed={bottomReversed}
              onSwapBottom={() => {
                setBottomReversed((reversed) => !reversed);
              }}
            />
          )}
        </div>
      </section>

      {openPile ? (
        <PilePanel
          state={state}
          zone={openPile}
          inspected={inspected}
          onInspect={setInspected}
          onClose={() => {
            setOpenPile(null);
          }}
        />
      ) : null}

      {dropping ? (
        <div className="drop-target" aria-hidden="true">
          <span>Drop to replay</span>
        </div>
      ) : null}
    </main>
  );
}

/** One line on how the run ended: who went Down and where, and how far the run got. */
function howTheRunEnded(state: GameState, events: readonly DomainEvent[]): string {
  const reached = `Floor ${String(state.floor)}, turn ${String(state.turn)}.`;
  if (state.outcome === "Aborted") {
    const aborted = events.find((e) => e.type === "RUN_ABORTED");
    return aborted?.type === "RUN_ABORTED" ? `The run is void: ${aborted.reason}. ${reached}` : reached;
  }
  const down = (["Red", "Gray"] as const).find((c) => state[c].down);
  if (state.outcome !== "Defeat" || !down) return reached;
  const room = state.activeRoom ? ` in ${state.activeRoom.name}` : "";
  const fell = [...events].reverse().find((e) => e.type === "WENT_DOWN" && e.character === down);
  const cause = fell?.type === "WENT_DOWN" ? `: ${fell.cause}` : "";
  return `${down} went Down${room}${cause}. ${reached}`;
}

/** A store that says "no replay", so the hook above has something to subscribe to. */
const NO_REPLAY = createStore<null>()(() => null);

function cardById(state: GameState, character: Character, id: Card["id"]): Card {
  const found = state[character].hand.find((c) => c.id === id);
  if (!found) throw new Error("The card being paid for left the hand.");
  return found;
}
