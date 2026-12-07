/* When a card's reaction resolves: right where its event happens, finishing
 * everything it sets off before the next listener hears that event. Two
 * exceptions: Turn Start's draws are heard after both players have drawn, and
 * playing a card is heard after that card's own effect. */

import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Behaviours from "./cards/behaviours";
import type { CardBehaviour } from "./cards/behaviours";
import {
  card,
  drawing,
  eventTypes,
  exhaustFromDeck,
  free,
  handCard,
  keepFirstGoodStuff,
  must,
  names,
  pile,
  play,
  player,
  resetRig,
  rig,
  room,
  goodStuffTurnstile,
  standIn,
  standInName,
  OOMPH_3,
  SCRAMBLE_3,
} from "./__fixtures__/rig";
import type { CardId, Character, Command, DomainEvent, GameState } from "./types";
import type { Ran } from "./__fixtures__/rig";

/* A vanilla card given a listener that only writes down what it heard. */
const probe = vi.hoisted(() => ({
  name: "Stand-in Good Stuff 0/3/0",
  heard: [] as { event: DomainEvent; id: CardId; red: number; gray: number }[],
}));

vi.mock("./cards/behaviours", async (importOriginal) => {
  const actual = await importOriginal<typeof Behaviours>();
  const listening: CardBehaviour = {
    onEvent(event, state, ctx) {
      probe.heard.push({
        event,
        id: ctx.card.id,
        red: state.Red.hand.length,
        gray: state.Gray.hand.length,
      });
      return { state, events: [] };
    },
  };
  return {
    ...actual,
    behaviourOf: (name: string) => (name === probe.name ? listening : actual.behaviourOf(name)),
  };
});

beforeEach(() => {
  resetRig();
  probe.heard.length = 0;
});

/** Play the named card, paying with the first copies of the other cards named. */
const playPaying = (
  state: GameState,
  character: Character,
  name: string,
  payWith: readonly string[],
): Command => {
  const hand = state[character].hand;
  const found = hand.find((x) => x.name === name);
  if (!found) throw new Error(`${character} is not holding ${name}`);
  const used = new Set<CardId>([found.id]);
  const payment = payWith.map((payName) => {
    const payer = hand.find((x) => x.name === payName && !used.has(x.id));
    if (!payer) throw new Error(`${character} has no spare ${payName} to pay with`);
    used.add(payer.id);
    return payer.id;
  });
  return { type: "PLAY_CARD", character, cardId: found.id, payWith: payment };
};

/**
 * Covering Fire asks "draw 1 card?" once Red's play is done. Take every draw it offers, answer
 * each Exhaust off the top of the deck, and return everything that happened from the play to
 * the last answer.
 */
const takingEveryDraw = (first: Ran): Ran => {
  const settled = exhaustFromDeck(first);
  let state = settled.state;
  const events = [...settled.events];
  while (state.pending?.kind === "ChooseDraw") {
    const offer = state.pending.options[0];
    if (!offer) throw new Error("a draw question with nothing on offer");
    const answered = exhaustFromDeck(must(state, drawing(offer.character, offer.count)));
    state = answered.state;
    events.push(...answered.events);
  }
  return { state, events };
};

const coveringFire = () => ({ owner: "Gray" as const, card: card("Covering Fire") });

/** Just the draws, Exhausts and Down, as "who: what", in the order they happened. */
const drawsAndLosses = (events: readonly DomainEvent[]): readonly string[] =>
  events.flatMap((e) => {
    if (e.type === "CARD_DRAWN") return [`${e.character}: draw`];
    if (e.type === "CARD_EXHAUSTED") return [`${e.character}: exhaust`];
    if (e.type === "WENT_DOWN") return [`${e.character}: down`];
    return [];
  });

describe("a reaction resolves where its event happens", () => {
  it("Crowbar in the play zone: the bonus piece lands before Cleanup begins", () => {
    const state = rig({
      phase: "Play",
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Crowbar"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
      Gray: player({ deck: pile("Duck Under", 4) }),
    });
    const crowbar = handCard(state, "Red", "Crowbar").id;
    const [shove, payment] = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    if (!shove || !payment) throw new Error("Red is not holding two Shoves");
    const oomphCard = handCard(state, "Red", standInName(OOMPH_3)).id;
    const { events } = keepFirstGoodStuff(play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: crowbar, payWith: [] },
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: shove,
        payWith: [payment],
      },
      { type: "PLAY_CARD", character: "Red", cardId: oomphCard, payWith: [] },
      { type: "END_PLAY" },
    ]));
    const types = eventTypes(events);
    expect(types.filter((t) => t === "STUFF_TAKEN")).toHaveLength(2);
    expect(types.lastIndexOf("STUFF_TAKEN")).toBeLessThan(types.indexOf("CLEANUP_BEGAN"));
  });

  it("Covering Fire and My Head Is Quantum Spinning: Gray draws, then Red Exhausts", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      playZone: [coveringFire()],
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("My Head Is Quantum Spinning"), standIn(SCRAMBLE_3)],
      }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { state: next, events } = takingEveryDraw(
      must(state, free("Red", handCard(state, "Red", standInName(SCRAMBLE_3)).id)),
    );
    const types = eventTypes(events);
    expect(drawsAndLosses(events)).toEqual(["Gray: draw", "Red: exhaust"]);
    expect(types.indexOf("CARD_PLAYED")).toBeLessThan(types.indexOf("CARD_DRAWN"));
    expect(next.Red.deck).toHaveLength(2);
  });
});

describe("a reaction's consequences resolve before the next listener hears the event", () => {
  it("two Covering Fires: the first draw's Exhaust lands before the second draw", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      playZone: [coveringFire(), coveringFire()],
      Red: player({
        deck: [card("Shove")],
        hand: [card("My Head Is Quantum Spinning"), standIn(SCRAMBLE_3)],
      }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { state: next, events } = takingEveryDraw(
      must(state, free("Red", handCard(state, "Red", standInName(SCRAMBLE_3)).id)),
    );
    // The first Exhaust takes Red's last deck card; the second takes the last card in hand,
    // and with nothing left Red goes Down (rulebook, Going Down).
    expect(drawsAndLosses(events)).toEqual([
      "Gray: draw",
      "Red: exhaust",
      "Gray: draw",
      "Red: exhaust",
      "Red: down",
    ]);
    expect(next.phase).toBe("GameOver");
  });

  it("with Red's deck and discard empty, the first draw's Exhaust takes Red's last card, Red goes Down, and the second draw never happens", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      playZone: [coveringFire(), coveringFire()],
      Red: player({ hand: [card("My Head Is Quantum Spinning"), standIn(SCRAMBLE_3)] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { state: next, events } = takingEveryDraw(
      must(state, free("Red", handCard(state, "Red", standInName(SCRAMBLE_3)).id)),
    );
    expect(drawsAndLosses(events)).toEqual(["Gray: draw", "Red: exhaust", "Red: down"]);
    expect(next.Gray.hand).toHaveLength(1);
    expect(next.phase).toBe("GameOver");
  });
});

describe("Turn Start: 'Resolve effects triggered by these draws after both players have drawn'", () => {
  it("a held card hears every draw only once both hands hold 5", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 6), hand: [standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    must(state, { type: "FLIP_ROOM" });
    const draws = probe.heard.filter((h) => h.event.type === "CARD_DRAWN");
    expect(draws).toHaveLength(9);
    for (const heard of draws) expect([heard.red, heard.gray]).toEqual([5, 5]);
  });
});

describe("playing a card is heard after the card's own effect", () => {
  it("Covering Fire, Red plays Reckless Swing: Red Exhausts 1, then Gray draws", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      playZone: [coveringFire()],
      Red: player({ deck: pile("Shove", 5), hand: [card("Reckless Swing"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { events } = takingEveryDraw(must(state, playPaying(state, "Red", "Reckless Swing", ["Shove"])));
    expect(drawsAndLosses(events)).toEqual(["Red: exhaust", "Gray: draw"]);
  });

  const playedHeard = () => probe.heard.filter((h) => h.event.type === "CARD_PLAYED");

  it("a held card hears the play after the effect's question is answered", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3), hand: [standIn(OOMPH_3)] }),
      Gray: player({
        deck: pile("Duck Under", 3),
        hand: [card("Grav Harness"), ...pile("Duck Under", 2)],
      }),
    });
    const played = must(
      state,
      playPaying(state, "Gray", "Grav Harness", ["Duck Under", "Duck Under"]),
    );
    expect(playedHeard()).toEqual([]);
    must(played.state, drawing("Gray", 1));
    expect(playedHeard().map((h) => h.gray)).toEqual([1]);
  });

  it("a card the effect moves out of its zone does not hear the play", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3), hand: [standIn(OOMPH_3)] }),
      Gray: player({
        deck: pile("Duck Under", 3),
        hand: [card("Pack Mule"), card("Duck Under")],
      }),
    });
    const asking = must(state, playPaying(state, "Gray", "Pack Mule", ["Duck Under"])).state;
    const oomphCard = handCard(asking, "Red", probe.name);
    const { state: next } = must(asking, { type: "CHOOSE_CARDS", cardIds: [oomphCard.id] });
    expect(names(next.Gray.hand)).toEqual([probe.name]);
    expect(playedHeard()).toEqual([]);
  });

  it("a card the effect brings into hand does not hear the play", () => {
    const state = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3) }),
      Gray: player({
        deck: [standIn(OOMPH_3)],
        hand: [card("Grav Harness"), ...pile("Duck Under", 2)],
      }),
    });
    const played = must(
      state,
      playPaying(state, "Gray", "Grav Harness", ["Duck Under", "Duck Under"]),
    );
    const { state: next } = must(played.state, drawing("Gray", 1));
    expect(names(next.Gray.hand)).toEqual([probe.name]);
    expect(playedHeard()).toEqual([]);
  });
});
