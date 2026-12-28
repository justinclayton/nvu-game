/* Every command the engine would accept right now.
 *
 * The UI has no use for this list — it greys buttons by asking `validate` and
 * reads `state.pending` for the rest (design/web-game/spec.md, Legality). A
 * policy has no buttons; it needs the list. So the list is built here, out of
 * the same queries the UI uses, and stays out of the domain.
 *
 * The contract, which moves.test.ts holds this file to: every command returned
 * passes `validate`. The reverse holds too, with one exception noted below
 * where the full set is too large to enumerate: an `OrderCards` answer over
 * more than four cards. Turn Start's two steps, Flip the room and Draw up to
 * five, run together inside `FLIP_ROOM` with no decision between them
 * (rulebook, Each Turn, Turn Start), so there is no separate case for either
 * here.
 */

import { canFlip, costOf, enterableRooms, payOptions, playableCards, stairwellsOnOffer } from "@domain/queries";
import type {
  Card,
  CardId,
  Character,
  Command,
  GameState,
  Pending,
  Room,
  RoomId,
} from "@domain/types";
import { CHARACTERS } from "@domain/verbs";

/** Every way to pick `k` of `items`, in a stable order. */
export function combinations<T>(items: readonly T[], k: number): readonly (readonly T[])[] {
  if (k < 0 || k > items.length) return [];
  if (k === 0) return [[]];
  const out: T[][] = [];
  const pick = (start: number, chosen: T[]) => {
    if (chosen.length === k) {
      out.push(chosen);
      return;
    }
    for (let i = start; i < items.length; i++) {
      const item = items[i];
      if (item === undefined) continue;
      pick(i + 1, [...chosen, item]);
    }
  };
  pick(0, []);
  return out;
}

/** Every ordering of `items`. Factorial, so callers cap the input. */
export function permutations<T>(items: readonly T[]): readonly (readonly T[])[] {
  if (items.length <= 1) return [items];
  const out: (readonly T[])[] = [];
  items.forEach((head, i) => {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest)) out.push([head, ...tail]);
  });
  return out;
}

/** Past this many cards an `OrderCards` answer offers only the order shown and its reverse. */
const ORDER_ALL_UP_TO = 4;

const ids = (cards: readonly Card[]): CardId[] => cards.map((c) => c.id);

/* ------------------------------------------------------------- answering */

function answers(pending: Pending): readonly Command[] {
  switch (pending.kind) {
    case "ChooseCharacter":
      return pending.options.map((character) => ({ type: "CHOOSE_CHARACTER", character }));
    case "ChoosePile":
      return pending.options.map((pile) => ({ type: "CHOOSE_PILE", pile }));
    case "ChooseOutcome":
      return pending.options.map((_, index) => ({ type: "CHOOSE_OUTCOME", index }));
    case "ChooseStat":
      return pending.options.map((stat) => ({ type: "CHOOSE_STAT", stat }));
    case "ChooseCards": {
      const wanted = Math.min(pending.count, pending.options.length);
      const picks = combinations(pending.options, wanted).map((cards): Command => ({
        type: "CHOOSE_CARDS",
        cardIds: ids(cards),
      }));
      if (pending.optional && wanted > 0) picks.push({ type: "CHOOSE_CARDS", cardIds: [] });
      return picks;
    }
    case "ChooseDraw":
      return [
        ...pending.options.map((o): Command => ({
          type: "CHOOSE_DRAW",
          character: o.character,
          count: o.count,
        })),
        { type: "CHOOSE_DRAW", character: null, count: 0 },
      ];
    case "ChooseBottom":
      // Every subset, none first (the order shown within each): none to all.
      return Array.from({ length: pending.cards.length + 1 }, (_, k) =>
        combinations(pending.cards, k),
      ).flatMap((subsets) =>
        subsets.map((cards): Command => ({ type: "CHOOSE_CARDS", cardIds: cards.map((c) => c.id) })),
      );
    case "OrderCards": {
      const pileIds = (items: readonly (Card | Room)[]): (CardId | RoomId)[] =>
        items.map((c) => c.id);
      const orders =
        pending.cards.length <= ORDER_ALL_UP_TO
          ? permutations(pending.cards)
          : [pending.cards, [...pending.cards].reverse()];
      return orders.map((cards) => ({ type: "ORDER_CARDS", cardIds: pileIds(cards) }));
    }
    case "TakeReward":
      return [
        ...pending.cards.map((card): Command => ({ type: "TAKE_REWARD", cardId: card.id })),
        { type: "TAKE_REWARD", cardId: null },
      ];
    case "ChooseGoodStuff":
      return [
        ...pending.options.map((card): Command => ({ type: "CHOOSE_CARDS", cardIds: [card.id] })),
        { type: "CHOOSE_CARDS", cardIds: [] },
      ];
    case "ChooseExhaust":
      return [
        ...pending.options.map((card): Command => ({ type: "EXHAUST_CARD", cardId: card.id })),
        ...(pending.deck > 0 ? [{ type: "EXHAUST_CARD", cardId: null } as const] : []),
      ];
    case "ChooseRoom":
      return [
        ...enterableRooms(pending).flatMap((room) =>
          (pending.ordersRest ? permutations(pending.options.filter((r) => r.id !== room.id)) : [[]]).map((rest): Command => ({
            type: "CHOOSE_ROOM",
            roomId: room.id,
            bottom: rest.map((r) => r.id),
          })),
        ),
        // rules.stairwell "chosen", after the reveal: every revealed room is passed, in each order when the answer names one.
        ...(pending.stairwells ?? []).flatMap((stairwell) =>
          (pending.ordersRest ? permutations(pending.options) : [[]]).map((rest): Command => ({
            type: "GO_TO_STAIRWELL",
            roomId: stairwell.id,
            bottom: rest.map((r) => r.id),
          })),
        ),
      ];
  }
}

/* ------------------------------------------------------------------ Play */

/** Every legal way for this character to play this card: one command per payment. */
export function playsOf(state: GameState, c: Character, card: Card): readonly Command[] {
  const cost = costOf(state, c, card);
  return combinations(payOptions(state, c, card.id), cost).map((payment) => ({
    type: "PLAY_CARD",
    character: c,
    cardId: card.id,
    payWith: ids(payment),
  }));
}

/* ------------------------------------------------------------- the list */

export function legalCommands(state: GameState): readonly Command[] {
  if (state.phase === "GameOver") return [];
  if (state.pending) return answers(state.pending);

  switch (state.phase) {
    case "Turn Start":
      // `FLIP_ROOM` first, so a caller that takes the first move starts the turn as the rulebook does.
      return [
        ...(canFlip(state) ? [{ type: "FLIP_ROOM" } as const] : []),
        ...stairwellsOnOffer(state).map((room): Command => ({ type: "GO_TO_STAIRWELL", roomId: room.id, bottom: [] })),
      ];

    case "Play": {
      const out: Command[] = [];
      for (const c of CHARACTERS) {
        for (const card of playableCards(state, c)) out.push(...playsOf(state, c, card));
      }
      out.push({ type: "END_PLAY" });
      return out;
    }

    case "Outcome":
    case "Cleanup":
      // Automatic: these only rest on a `pending`, handled above.
      return [];
  }
}
