/* The zoomed copy of a card or room, and the wiring that opens it.
 *
 * Anything that shows a card can open the zoom: spread `inspectHandlers` onto
 * its element. A pointer opens it by hovering. On a touch screen there is no
 * hover, and a tap is also a click, so the tap is the caller's to handle: the
 * first tap on a card that is clickable zooms it, the second acts on it.
 *
 * Where it draws: on the full table, on the empty felt at the foot of the
 * pools rail. On the compact table, a centred overlay in the largest part of
 * the screen the hand it came from leaves clear; for a card in a choice, that
 * can be over the dock, clear of the card itself.
 *
 * Beside the card go the meanings of the keywords it prints, from the rulebook.
 * A card held up for a choice is already drawn large, so pointing at one shows
 * its meanings alone, clear of it. A tap on one takes it, so on touch a button on
 * its corner (`CardLayer`) shows them instead.
 */

import {
  useLayoutEffect,
  useState,
  type CSSProperties,
  type FocusEvent,
} from "react";

import { keywordsOn } from "@content/keywords";
import type { Card, Character, GameState, Room } from "@domain/types";
import { CardView, RoomCardView } from "./CardView";
import { KeywordNotes, lettersIn } from "./KeywordNotes";
import { useMediaQuery } from "./useMediaQuery";

export type Inspected = (
  | { readonly kind: "card"; readonly card: Card; readonly owner: Character | null }
  | { readonly kind: "room"; readonly room: Room }
) & {
  /** Held up on the table for a choice, at reading size: only its keywords are shown. */
  readonly heldUp?: boolean;
};

export const isInspected = (shown: Inspected | null, item: Inspected | null): boolean =>
  shown !== null &&
  item !== null &&
  (shown.kind === "card" && item.kind === "card"
    ? shown.card.id === item.card.id
    : shown.kind === "room" && item.kind === "room" && shown.room.id === item.room.id);

/** A screen that cannot hover: touch. Tapping is the only way to point at a card. */
export const TOUCH_QUERY = "(hover: none)";

/** True when the zoom is opened by a tap rather than by hover. */
export function useTouchInspect(): boolean {
  return useMediaQuery(TOUCH_QUERY);
}

interface InspectHandlers {
  readonly onMouseEnter?: () => void;
  readonly onMouseLeave?: () => void;
  readonly onFocus: (e: FocusEvent<HTMLElement>) => void;
  readonly onBlur: () => void;
}

const focusFromKeyboard = (e: FocusEvent<HTMLElement>): boolean => {
  try {
    return e.currentTarget.matches(":focus-visible");
  } catch {
    return false;
  }
};

/** The events that open and close the zoom for `item`. Spread onto the element that shows it.
 *
 * Hover and focus preview it with a pointer. On touch a tap also focuses the
 * element and fires hover, which would zoom the card in the same gesture that
 * clicks it, so there only keyboard focus opens it; the tap is the caller's. */
export function inspectHandlers(
  onInspect: (item: Inspected | null) => void,
  item: Inspected,
  touch: boolean,
): InspectHandlers {
  const show = () => {
    onInspect(item);
  };
  const hide = () => {
    onInspect(null);
  };
  if (!touch) return { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide };
  return {
    onFocus: (e) => {
      if (focusFromKeyboard(e)) show();
    },
    onBlur: hide,
  };
}

const OVERLAY_MARGIN = 8;
const OVERLAY_HEIGHT = 210;
/** Least height worth showing when no clear region of the screen is any larger. */
const OVERLAY_MIN_HEIGHT = 110;
/** A card face is 5 wide to 7 tall. */
const CARD_RATIO = 5 / 7;

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Screen {
  readonly width: number;
  readonly height: number;
}

/** The parts of the screen that `avoid` leaves clear: above, below, right and left of it. */
function clearRegions(avoid: Box | null, screen: Screen): readonly Box[] {
  const m = OVERLAY_MARGIN;
  const whole: Box = { left: m, top: m, right: screen.width - m, bottom: screen.height - m };
  if (!avoid) return [whole];
  return [
    { ...whole, bottom: avoid.top - m },
    { ...whole, top: avoid.bottom + m },
    { ...whole, left: avoid.right + m },
    { ...whole, right: avoid.left - m },
  ];
}

/** Where the compact overlay goes, in viewport coordinates, and how tall the card is drawn.
 *
 * `avoid` is the source hand's slot, or null when there is nothing to keep
 * clear, which centres the card. Otherwise the card goes in the largest clear
 * region of the screen: above, below, or to either side of the slot. A hand
 * fills only its half of the row, so a card that cannot fit above or below it
 * still fits in the other half. `screen` is the area the overlay may use,
 * which stops above the dock. */
export function overlayBox(
  avoid: Box | null,
  screen: Screen,
): { readonly top: number; readonly left: number; readonly height: number } {
  const regions = clearRegions(avoid, screen);
  const fit = (r: Box) =>
    Math.min(OVERLAY_HEIGHT, r.bottom - r.top, (r.right - r.left) / CARD_RATIO);
  let best = regions[0] as Box;
  for (const r of regions) if (fit(r) > fit(best)) best = r;
  const height = Math.max(OVERLAY_MIN_HEIGHT, Math.floor(fit(best)));
  return {
    top: Math.round((best.top + best.bottom - height) / 2),
    left: Math.round((best.left + best.right) / 2),
    height,
  };
}

/** The gap between the card and its keywords, and the least and most width the keywords are drawn at. Matches table.css. */
const NOTES_GAP = 8;
const NOTES_MIN = 150;
const NOTES_MAX = 480;
/** The screen a letter of the notes takes, in square pixels, headings and gaps counted in. */
const NOTES_PER_LETTER = 130;

interface BesideNotes {
  readonly region: Box;
  readonly height: number;
  /** How much of the region the notes can use, in square pixels. */
  readonly space: number;
}

/** Where the compact overlay goes when the card has keywords to explain: the
 * whole clear region the card and the notes share, and how tall the card is drawn
 * in it. `height` is 0 when only the notes are drawn, for a card held up for a
 * choice.
 *
 * The card is drawn as large as `overlayBox` would where the notes leave it the
 * room. Among regions that draw it the same, the one with the most room for the
 * notes wins. */
export function overlayBesideNotes(
  avoid: Box | null,
  screen: Screen,
  withCard: boolean,
): BesideNotes {
  const card = (r: Box) =>
    withCard
      ? Math.min(OVERLAY_HEIGHT, r.bottom - r.top, (r.right - r.left - NOTES_GAP - NOTES_MIN) / CARD_RATIO)
      : 0;
  const notes = (r: Box) => {
    const width = r.right - r.left - (withCard ? card(r) * CARD_RATIO + NOTES_GAP : 0);
    return width < NOTES_MIN ? 0 : Math.min(NOTES_MAX, width) * Math.max(0, r.bottom - r.top);
  };
  const regions = clearRegions(avoid, screen);
  let best = regions[0] as Box;
  for (const r of regions) {
    const taller = card(r) - card(best);
    if (taller > 0 || (taller === 0 && notes(r) > notes(best))) best = r;
  }
  return {
    region: best,
    height: withCard ? Math.max(OVERLAY_MIN_HEIGHT, Math.floor(card(best))) : 0,
    space: notes(best),
  };
}

/** Where the notes go for a card held up for a choice: clear of every card in the
 * choice if they fit there, and otherwise clear of the one they are about. */
function besideHeldUp(item: Inspected, screen: Screen, letters: number): BesideNotes {
  const id = item.kind === "card" ? item.card.id : item.room.id;
  const held = [...document.querySelectorAll<HTMLElement>(".sprite--float[data-zoom]")].flatMap(
    (el) => {
      const box = el.querySelector(".card")?.getBoundingClientRect();
      return box ? [{ id: el.dataset["zoom"], box }] : [];
    },
  );
  const boxes = held.map((h) => h.box);
  if (boxes.length > 0) {
    const all: Box = {
      left: Math.min(...boxes.map((b) => b.left)),
      top: Math.min(...boxes.map((b) => b.top)),
      right: Math.max(...boxes.map((b) => b.right)),
      bottom: Math.max(...boxes.map((b) => b.bottom)),
    };
    const clearOfAll = overlayBesideNotes(all, screen, false);
    if (clearOfAll.space >= letters * NOTES_PER_LETTER) return clearOfAll;
  }
  return overlayBesideNotes(held.find((h) => h.id === id)?.box ?? null, screen, false);
}

/** The slot of the hand `item` was zoomed from, if it is a card in a hand. */
function sourceHand(item: Inspected | null, state: GameState): HTMLElement | null {
  if (item?.kind !== "card" || item.owner === null) return null;
  const { card, owner } = item;
  if (!state[owner].hand.some((c) => c.id === card.id)) return null;
  return document.querySelector<HTMLElement>(`[data-slot="${owner.toLowerCase()}-hand"]`);
}

/** The card in the dock's choice that `item` was zoomed from, if it is one. */
function sourceChoice(item: Inspected | null): HTMLElement | null {
  if (!item) return null;
  const id = item.kind === "card" ? item.card.id : item.room.id;
  return (
    [...document.querySelectorAll<HTMLElement>(".dock [data-zoom]")].find(
      (el) => el.dataset["zoom"] === id,
    ) ?? null
  );
}

/** Below this height the zoom is too small to read, and may go over the dock instead. */
const OVERLAY_READABLE = 200;

const cardSize = (height: number) =>
  ({
    "--inspect-h": `${String(height)}px`,
    "--inspect-w": `${String(Math.round(height * CARD_RATIO))}px`,
  }) as CSSProperties;

function useOverlayStyle(
  active: boolean,
  item: Inspected | null,
  state: GameState,
  clear: string | undefined,
  /** How many letters of keyword notes go beside the card; 0 for none. */
  letters: number,
): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties | undefined>(undefined);
  useLayoutEffect(() => {
    if (!active || !item) return;
    const measure = () => {
      /* The dock holds the bottom edge of the window; the overlay stays above it. */
      const dock = document.querySelector(".dock")?.getBoundingClientRect();
      const height = dock ? Math.min(window.innerHeight, dock.top) : window.innerHeight;
      const away = clear ? document.querySelector<HTMLElement>(clear) : sourceHand(item, state);
      const slot = away?.getBoundingClientRect() ?? null;
      const width = window.innerWidth;
      if (letters > 0) {
        let beside = item.heldUp
          ? besideHeldUp(item, { width, height }, letters)
          : overlayBesideNotes(slot, { width, height }, true);
        const choice = clear || item.heldUp ? null : sourceChoice(item);
        if (choice && beside.height < OVERLAY_READABLE) {
          const screen = { width, height: window.innerHeight };
          const over = overlayBesideNotes(choice.getBoundingClientRect(), screen, true);
          if (over.height > beside.height) beside = over;
        }
        const { region } = beside;
        setStyle({
          top: region.top,
          left: region.left,
          width: region.right - region.left,
          height: region.bottom - region.top,
          ...cardSize(beside.height),
        });
        return;
      }
      let box = overlayBox(slot, { width, height });
      /* A choice of cards can leave little room above the dock, so there the
       * zoom may cover the dock, but not the card that was tapped. */
      const choice = clear ? null : sourceChoice(item);
      if (choice && box.height < OVERLAY_READABLE) {
        const over = overlayBox(choice.getBoundingClientRect(), { width, height: window.innerHeight });
        if (over.height > box.height) box = over;
      }
      setStyle({
        top: box.top,
        left: box.left,
        ...cardSize(box.height),
      });
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [active, item, state, clear, letters]);
  return active ? style : undefined;
}

interface Props {
  readonly inspected: Inspected | null;
  readonly state: GameState;
  /** The compact table: a centred overlay instead of a spot in the rail. */
  readonly overlay: boolean;
  /** Opened by tapping: the zoom takes taps itself, and a tap on it closes it (the table clears the zoom on any tap that is not on a card). */
  readonly touch: boolean;
  /** Overlay only: a selector for what to keep clear, instead of the hand the card came from. */
  readonly clear?: string | undefined;
}

export function Inspector({ inspected, state, overlay, touch, clear }: Props) {
  const keywords = inspected ? keywordsOn(inspected.kind === "card" ? inspected.card : inspected.room) : [];
  const hasNotes = keywords.length > 0;
  /* On every table, the notes for a held-up card go where the cards leave room. */
  const floating = overlay || inspected?.heldUp === true;
  const style = useOverlayStyle(floating, inspected, state, clear, lettersIn(keywords));
  if (!inspected || (inspected.heldUp && !hasNotes)) return null;
  const classes = [
    "inspector",
    floating ? "inspector--overlay" : "",
    touch ? "inspector--tap" : "",
    hasNotes ? "inspector--notes" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={classes} style={style} aria-hidden="true">
      {hasNotes ? <KeywordNotes keywords={keywords} /> : null}
      {inspected.heldUp ? null : inspected.kind === "card" ? (
        <CardView card={inspected.card} state={state} owner={inspected.owner} size="large" />
      ) : (
        <RoomCardView room={inspected.room} state={state} size="large" />
      )}
    </div>
  );
}
