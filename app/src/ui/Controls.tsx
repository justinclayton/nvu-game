/* The bottom bar: whatever the game is waiting for right now.
 *
 * While `state.pending` is set it renders exactly that choice and its options
 * and nothing else — only the answering command is legal. Otherwise it offers
 * the phase's commands, each greyed unless `validate` says it would be legal.
 */

import { useEffect, useId, useState } from "react";

import { enterableRooms, goToStairwell, stairwellsOnOffer } from "@domain/queries";
import type { CardId, Command, GameState, RoomId } from "@domain/types";
import { whyNot } from "./legal";
import { CardView, RoomCardView } from "./CardView";
import type { Inspected } from "./Inspector";

interface Props {
  readonly state: GameState;
  readonly dispatch: (command: Command) => void;
  /** A payment in progress, described for the player. */
  readonly hint?: string | null | undefined;
  /** The zoomed card, and where to send a card the player points at. */
  readonly inspected: Inspected | null;
  readonly onInspect: (item: Inspected | null) => void;
  /** At a room choice: whether the rooms passed over go to the bottom right one first. */
  readonly bottomReversed?: boolean | undefined;
  readonly onSwapBottom?: (() => void) | undefined;
}

export function Controls({
  state,
  dispatch,
  hint,
  inspected,
  onInspect,
  bottomReversed,
  onSwapBottom,
}: Props) {
  const whyId = useId();
  if (state.pending?.kind === "ChooseRoom") {
    const passing = state.pending.options.length - 1;
    const enterable = enterableRooms(state.pending);
    const ambush = enterable.length < state.pending.options.length;
    return (
      <div className="controls controls--pending">
        <p className="controls__prompt">
          {state.pending.prompt}
        </p>
        {ambush ? (
          <p className="controls__hint">
            Ambush: you must enter {enterable.map((r) => r.name).join(" or ")}.
          </p>
        ) : null}
        {passing > 0 && !state.pending.ordersRest ? (
          <p className="controls__hint"><em>
            {passing > 1 ? "The other cards go" : "The other goes"} to the bottom of the Floor deck
            {passing > 1 ? " in a random order" : ""}
          </em></p>
        ) : null}
        {passing > 1 && state.pending.ordersRest ? (
          <>
            <p className="controls__hint"><em>
              The other two go to the bottom of the Floor deck, {bottomReversed ? "right" : "left"}{" "}
              one first.
            </em></p>
            <button type="button" className="button" onClick={onSwapBottom}>
              Swap the order
            </button>
          </>
        ) : null}
        {stairwellsOnOffer(state).map((stairwell) => (
          <button
            key={stairwell.id}
            type="button"
            className="button button--primary"
            onClick={() => {
              dispatch(goToStairwell(state, stairwell));
            }}
          >
            Go to the Stairwell: {stairwell.name}
          </button>
        ))}
      </div>
    );
  }
  if (state.pending) {
    return (
      <PendingChoice
        state={state}
        dispatch={dispatch}
        inspected={inspected}
        onInspect={onInspect}
      />
    );
  }

  const buttons: readonly { label: string; command: Command }[] =
    state.phase === "Turn Start"
      ? [
          { label: "Start Next Turn", command: { type: "FLIP_ROOM" } },
          // rules.stairwell "chosen": the set-aside Stairwell, when the team may go to it now.
          ...stairwellsOnOffer(state).map((stairwell) => ({
            label: `Go to the Stairwell: ${stairwell.name}`,
            command: goToStairwell(state, stairwell),
          })),
        ]
      : state.phase === "Play"
        ? [
            { label: "End Turn", command: { type: "END_PLAY" } },
          ]
        : [];

  /* Why each greyed button is greyed, printed once per reason: a tooltip never
   * shows on touch, and many browsers suppress it on a disabled button. */
  const reasons = [
    ...new Set(buttons.map(({ command }) => whyNot(state, command)).filter((why) => why !== null)),
  ];
  const reasonId = (why: string) => `${whyId}-${String(reasons.indexOf(why))}`;

  return (
    <div className="controls">
      {buttons.map(({ label, command }) => {
        const why = whyNot(state, command);
        return (
          <button
            key={label}
            type="button"
            className="button button--primary"
            disabled={why !== null}
            aria-describedby={why === null || hint ? undefined : reasonId(why)}
            onClick={() => {
              dispatch(command);
            }}
          >
            {label}
          </button>
        );
      })}
      {hint ? (
        <span className="controls__hint">{hint}</span>
      ) : (
        reasons.map((why) => (
          <span key={why} id={reasonId(why)} className="controls__why">
            {why}
          </span>
        ))
      )}
    </div>
  );
}

function PendingChoice({ state, dispatch, inspected, onInspect }: Props) {
  const pending = state.pending;
  if (!pending) return null;

  switch (pending.kind) {
    case "ChooseCharacter":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          {pending.options.map((c) => (
            <button
              key={c}
              type="button"
              className="button button--primary"
              onClick={() => {
                dispatch({ type: "CHOOSE_CHARACTER", character: c });
              }}
            >
              {c}
            </button>
          ))}
        </div>
      );

    case "ChoosePile":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          {pending.options.map((p) => (
            <button
              key={p}
              type="button"
              className="button button--primary"
              onClick={() => {
                dispatch({ type: "CHOOSE_PILE", pile: p });
              }}
            >
              {p}
            </button>
          ))}
        </div>
      );

    case "ChooseOutcome":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          {pending.options.map((text, index) => (
            <button
              key={`${String(index)}:${text}`}
              type="button"
              className="button button--primary"
              onClick={() => {
                dispatch({ type: "CHOOSE_OUTCOME", index });
              }}
            >
              {text}
            </button>
          ))}
        </div>
      );

    case "ChooseStat":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          {pending.options.map((s) => (
            <button
              key={s}
              type="button"
              className="button button--primary"
              onClick={() => {
                dispatch({ type: "CHOOSE_STAT", stat: s });
              }}
            >
              {s}
            </button>
          ))}
        </div>
      );

    case "ChooseDraw": {
      // One drawer: "Draw 2". More than one (Grav Harness): "Red draws 1".
      const drawers = new Set(pending.options.map((o) => o.character));
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          {pending.options.map((o) => (
            <button
              key={`${o.character}:${String(o.count)}`}
              type="button"
              className="button button--primary"
              onClick={() => {
                dispatch({ type: "CHOOSE_DRAW", character: o.character, count: o.count });
              }}
            >
              {drawers.size > 1 ? `${o.character} draws ${String(o.count)}` : `Draw ${String(o.count)}`}
            </button>
          ))}
          <button
            type="button"
            className="button"
            onClick={() => {
              dispatch({ type: "CHOOSE_DRAW", character: null, count: 0 });
            }}
          >
            Don&apos;t draw
          </button>
        </div>
      );
    }

    case "TakeReward":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              dispatch({ type: "TAKE_REWARD", cardId: null });
            }}
          >
            Take none
          </button>
        </div>
      );

    case "ChooseGoodStuff":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              dispatch({ type: "CHOOSE_CARDS", cardIds: [] });
            }}
          >
            Keep none
          </button>
        </div>
      );

    case "OrderCards":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          <div className="zone">
            {pending.cards.map((card) =>
              "challenges" in card ? (
                <RoomCardView key={card.id} room={card} inspect={{ inspected, onInspect }} />
              ) : (
                <CardView key={card.id} card={card} inspect={{ inspected, onInspect }} />
              ),
            )}
          </div>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              dispatch({ type: "ORDER_CARDS", cardIds: pending.cards.map((c) => c.id) });
            }}
          >
            Put {pending.pile} back in this order
          </button>
        </div>
      );

    case "ChooseBottom":
      return (
        <ChooseBottom state={state} dispatch={dispatch} inspected={inspected} onInspect={onInspect} />
      );

    case "ChooseCards":
      return (
        <ChooseCards state={state} dispatch={dispatch} inspected={inspected} onInspect={onInspect} />
      );

    case "ChooseExhaust":
      return (
        <div className="controls controls--pending">
          <p className="controls__prompt">{pending.prompt}</p>
          <div className="zone">
            {pending.options.map((card) => (
              <CardView
                key={card.id}
                card={card}
                inspect={{ inspected, onInspect }}
                onClick={() => {
                  dispatch({ type: "EXHAUST_CARD", cardId: card.id });
                }}
              />
            ))}
          </div>
          {pending.deck > 0 ? (
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                dispatch({ type: "EXHAUST_CARD", cardId: null });
              }}
            >
              Top of the deck ({pending.deck})
            </button>
          ) : null}
        </div>
      );
  }
}

/** Peek: toggle any of the peeked cards, none to all, to send to the bottom of the pile. */
function ChooseBottom({ state, dispatch, inspected, onInspect }: Props) {
  const pending = state.pending;
  const [picked, setPicked] = useState<readonly (CardId | RoomId)[]>([]);
  const prompt = pending?.kind === "ChooseBottom" ? pending.prompt : "";
  useEffect(() => {
    setPicked([]);
  }, [prompt]);

  if (pending?.kind !== "ChooseBottom") return null;

  const toggle = (id: CardId | RoomId) => {
    setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  };

  return (
    <div className="controls controls--pending">
      <p className="controls__prompt">{pending.prompt}</p>
      <div className="zone">
        {pending.cards.map((card) =>
          "challenges" in card ? (
            <RoomCardView
              key={card.id}
              room={card}
              selected={picked.includes(card.id)}
              inspect={{ inspected, onInspect }}
              onClick={() => {
                toggle(card.id);
              }}
            />
          ) : (
            <CardView
              key={card.id}
              card={card}
              selected={picked.includes(card.id)}
              inspect={{ inspected, onInspect }}
              onClick={() => {
                toggle(card.id);
              }}
            />
          ),
        )}
      </div>
      <button
        type="button"
        className="button button--primary"
        onClick={() => {
          dispatch({ type: "CHOOSE_CARDS", cardIds: picked });
          setPicked([]);
        }}
      >
        {picked.length === 0
          ? "Keep all on top"
          : `Move ${String(picked.length)} to the bottom`}
      </button>
    </div>
  );
}

function ChooseCards({ state, dispatch, inspected, onInspect }: Props) {
  const pending = state.pending;
  const [picked, setPicked] = useState<readonly CardId[]>([]);
  const prompt = pending?.kind === "ChooseCards" ? pending.prompt : "";
  useEffect(() => {
    setPicked([]);
  }, [prompt]);

  if (pending?.kind !== "ChooseCards") return null;
  const wanted = Math.min(pending.count, pending.options.length);

  const toggle = (id: CardId) => {
    setPicked((current) =>
      current.includes(id)
        ? current.filter((x) => x !== id)
        : current.length < wanted
          ? [...current, id]
          : current,
    );
  };

  return (
    <div className="controls controls--pending">
      <p className="controls__prompt">
        {pending.prompt} ({pending.character} chooses {pending.optional ? "up to " : ""}{wanted})
      </p>
      <div className="zone">
        {pending.options.map((card) => (
          <CardView
            key={card.id}
            card={card}
            selected={picked.includes(card.id)}
            inspect={{ inspected, onInspect }}
            onClick={() => {
              toggle(card.id);
            }}
          />
        ))}
      </div>
      <button
        type="button"
        className="button button--primary"
        disabled={picked.length !== wanted}
        onClick={() => {
          dispatch({ type: "CHOOSE_CARDS", cardIds: picked });
          setPicked([]);
        }}
      >
        Confirm
      </button>
      {pending.optional ? (
        <button
          type="button"
          className="button"
          onClick={() => {
            dispatch({ type: "CHOOSE_CARDS", cardIds: [] });
            setPicked([]);
          }}
        >
          None
        </button>
      ) : null}
    </div>
  );
}
