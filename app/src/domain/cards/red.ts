/* Red's cards. Keyed by the name cards.yaml makes unique. */

import type { DomainEvent } from "../types";
import { exhaustPreventedBy, playedBy } from "../queries";
import {
  CHARACTERS,
  applyPoolBonus,
  deckAtLeast,
  drawCards,
  exhaustFromHand,
  moveToHand,
  playerOf,
  scrap,
  moveToBottomOfDeck,
  shuffleIntoDeck,
  takeFrom,
} from "../verbs";
import { ask, askLater, done, drawnAs, drawQuestion, nothing, source, type Registry } from "./behaviour";

export const RED: Registry = {
  "Zen Mode": {
    whileInPlay: { preventsExhaust: true },
  },

  Overdrive: { exhaustX: 1, exhaustFromDeck: true },

  "Reckless Swing": { exhaustX: 1, exhaustFromDeck: true },

  "It Pays To Be Reckless": {
    exhaustX: 1,
    exhaustFromDeck: true,
    stats(state, owner) {
      const bonus = 2 * state.thisTurn.exhausted[owner];
      return { oomph: bonus, scramble: bonus };
    },
  },

  "Bull Rush": {
    onPlay(state, ctx) {
      const earlier = state.thisTurn.exhaustedFromDeck[ctx.character] > 0;
      return earlier ? done(applyPoolBonus(state, ctx.character, "Oomph", 3)) : nothing(state);
    },
  },

  "Cross Punch": {
    exhaustX: 1,
    onPlay(state, ctx) {
      const earlier = state.playZone.some((p) => p.card.id !== ctx.card.id && p.card.scramble > 0);
      return earlier ? done(applyPoolBonus(state, ctx.character, "Oomph", 4)) : nothing(state);
    },
  },

  "Fast Follow": {
    freeIf(state) {
      return playedBy(state, "Gray") > 0;
    },
  },

  "Tag Team": {
    onPlay(state) {
      if (playedBy(state, "Gray") === 0) return nothing(state);
      const events: DomainEvent[] = [];
      const drawn = CHARACTERS.filter((c) => !playerOf(state, c).down).reduce(
        (s, c) => drawCards(s, c, 1, events),
        state,
      );
      return done(drawn, events);
    },
  },

  "Second Wind": {
    onPlay(state, ctx) {
      const options = playerOf(state, ctx.character).exhaust;
      if (options.length === 0) return nothing(state);
      return ask(state, {
        kind: "ChooseCards",
        prompt: "Shuffle which card from your Exhaust pile into your deck?",
        character: ctx.character,
        options,
        count: 1,
        optional: false,
        source: source(ctx, "second-wind"),
      });
    },
    onChoice(answer, state, ctx) {
      if (answer.kind !== "cards") return nothing(state);
      const events: DomainEvent[] = [];
      const lifted = takeFrom(state, ctx.character, "exhaust", answer.cards);
      return done(shuffleIntoDeck(lifted, ctx.character, answer.cards, events), events);
    },
  },

  "Junk Launcher": {
    stats(state, _owner, card) {
      const total = state.playZone.reduce((sum, p) => sum + p.card.cost, 0);
      return { oomph: total, scramble: card.scramble };
    },
  },

  "Heavy Pockets": {
    onPlay(state, ctx) {
      const options = playerOf(state, ctx.character).hand;
      if (options.length === 0) return nothing(state);
      return ask(state, {
        kind: "ChooseCards",
        prompt: "Put which card from your hand on the bottom of your deck?",
        character: ctx.character,
        options,
        count: 1,
        optional: false,
        source: source(ctx, "heavy-pockets"),
      });
    },
    onChoice(answer, state, ctx) {
      if (answer.kind !== "cards") return nothing(state);
      const events: DomainEvent[] = [];
      const lifted = takeFrom(state, ctx.character, "hand", answer.cards);
      return done(moveToBottomOfDeck(lifted, ctx.character, answer.cards, events), events);
    },
  },

  "Break Through": {
    onPlay(state, ctx) {
      const options = playerOf(state, ctx.character).hand;
      if (options.length === 0) return nothing(state);
      return ask(state, {
        kind: "ChooseCards",
        prompt: "Scrap which card from your hand?",
        character: ctx.character,
        options,
        count: 1,
        optional: false,
        source: source(ctx, "break-through"),
      });
    },
    onChoice(answer, state, ctx) {
      if (answer.kind !== "cards") return nothing(state);
      const events: DomainEvent[] = [];
      let s = takeFrom(state, ctx.character, "hand", answer.cards);
      for (const card of answer.cards) s = scrap(s, ctx.character, card, events);
      return done(s, events);
    },
  },

  "Set 'Em Up": {
    onPlay(state, ctx) {
      if (playerOf(state, "Gray").down) return nothing(state);
      return ask(state, drawQuestion(ctx, "set-em-up", "Set 'Em Up: Gray draws 1 card?", "Gray"));
    },
    onEvent(event, state, ctx) {
      if (ctx.zone !== "playZone") return nothing(state);
      if (event.type !== "CARD_PLAYED" || event.character !== ctx.character) return nothing(state);
      if (playerOf(state, "Gray").down) return nothing(state);
      return done(
        askLater(
          state,
          drawQuestion(
            ctx,
            "set-em-up",
            `Set 'Em Up: Red played ${event.card.name}. Gray draws 1 card?`,
            "Gray",
          ),
        ),
      );
    },
    onChoice: (answer, state) => drawnAs(answer, state),
  },

  "Brute Recycle": {
    onPlay(state, ctx) {
      const events: DomainEvent[] = [];
      const s = deckAtLeast(state, ctx.character, 2, events);
      const top = playerOf(s, ctx.character).deck.slice(0, 2);
      if (top.length === 0) return done(s, events);
      events.push({ type: "CARDS_PEEKED", character: ctx.character, pile: `${ctx.character} deck`, cards: top });
      return ask(
        s,
        {
          kind: "ChooseCards",
          prompt: "Scrap which of these cards? The other goes into your hand.",
          character: ctx.character,
          options: top,
          count: 1,
          optional: false,
          source: source(ctx, "brute-recycle"),
        },
        events,
      );
    },
    onChoice(answer, state, ctx) {
      if (answer.kind !== "cards") return nothing(state);
      const events: DomainEvent[] = [];
      const top = playerOf(state, ctx.character).deck.slice(0, 2);
      const chosen = new Set(answer.cards.map((c) => c.id));
      let s = takeFrom(state, ctx.character, "deck", top);
      for (const card of top) {
        s = chosen.has(card.id)
          ? scrap(s, ctx.character, card, events)
          : moveToHand(s, ctx.character, card, events);
      }
      return done(s, events);
    },
  },

  "Rhythm & Bruise": {
    stats(state, _owner, card) {
      return { oomph: card.oomph + 2 * playedBy(state, "Gray"), scramble: card.scramble };
    },
  },

  "Momentum Shift": {
    onPlay(state, ctx) {
      const events: DomainEvent[] = [];
      const s = drawCards(state, ctx.character, 2, events);
      const options = playerOf(s, ctx.character).hand;
      if (s.phase === "GameOver" || options.length === 0) return done(s, events);
      const stoppedBy = exhaustPreventedBy(s, ctx.character);
      if (stoppedBy) {
        events.push({ type: "EXHAUST_PREVENTED", character: ctx.character, amount: 1, by: stoppedBy });
        return done(s, events);
      }
      return ask(
        s,
        {
          kind: "ChooseCards",
          prompt: "Exhaust which card from your hand?",
          character: ctx.character,
          options,
          count: 1,
          optional: false,
          source: source(ctx, "momentum-shift"),
        },
        events,
      );
    },
    onChoice(answer, state, ctx) {
      if (answer.kind !== "cards") return nothing(state);
      const events: DomainEvent[] = [];
      return done(exhaustFromHand(state, ctx.character, answer.cards, events), events);
    },
  },
};
