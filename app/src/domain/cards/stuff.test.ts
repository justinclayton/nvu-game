/* One test per entry in the Stuff registry, beside the behaviour. */

import { beforeEach, describe, expect, it } from "vitest";
import { capReached, contributionOf, costOf, lockedOut, playedBy, statPool, thresholdLines } from "../queries";
import {
  card,
  drawing,
  eventTypes,
  exhaustFromDeck,
  free,
  handCard,
  ids,
  keepFirstGoodStuff,
  levelUpThrough,
  must,
  pile,
  play,
  player,
  playing,
  resetRig,
  rig,
  room,
  goodStuffTurnstile,
  plainTurnstile,
  standIn,
  standInName,
  OOMPH_3,
  SCRAMBLE_3,
} from "../__fixtures__/rig";
import { dealBadStuff } from "../verbs";
import type { CardId, Character, Command, GameState } from "../types";

beforeEach(resetRig);

describe("Crowbar — 'Play: if you get any Good Stuff this turn, get an additional one'", () => {
  it("does nothing when played first, before anything else has paid this turn", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Crowbar")] }),
    });
    const { state: next, events } = keepFirstGoodStuff(play(state, [
      free("Red", handCard(state, "Red", "Crowbar").id),
    ]));
    expect(eventTypes(events)).not.toContain("STUFF_TAKEN");
    expect(next.Red.hand).toEqual([]);
  });

  it("takes an extra piece when played after this character already got Good Stuff this turn", () => {
    // The room's own payout normally lands after Play ends, so this rigs the look-back condition directly rather than reaching
    // it through a room: Red has already been handed one piece this turn.
    const rigged = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Crowbar")] }),
    });
    const state = {
      ...rigged,
      thisTurn: { ...rigged.thisTurn, goodStuffTaken: { Red: 1, Gray: 0 } },
    };
    const { state: next, events } = keepFirstGoodStuff(play(state, [
      free("Red", handCard(state, "Red", "Crowbar").id),
    ]));
    expect(eventTypes(events)).toContain("STUFF_TAKEN");
    expect(next.Red.hand.filter((c) => c.kind === "good_stuff")).toHaveLength(1);
  });

  it("takes the extra piece from the room's own payout at Outcome, when it saw no earlier gain", () => {
    // The primary case: Crowbar
    // played earlier in Play, with nothing yet to look back at, still catches
    // the room's own payout once Outcome hands it over — rigged through a
    // real Sorting Room clear, not by setting turn-record fields by hand.
    const state = playing({
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Crowbar"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const crowbar = handCard(state, "Red", "Crowbar");
    const [toPlay, toPay] = state.Red.hand.filter((c) => c.name === "Shove");
    if (!toPlay || !toPay) throw new Error("Red is not holding two Shoves");
    const { state: next, events } = keepFirstGoodStuff(play(state, [
      free("Red", crowbar.id), // Crowbar, cost 0, nothing to look back at yet
      { type: "PLAY_CARD", character: "Red", cardId: toPlay.id, payWith: [toPay.id] }, // Shove, Oomph 2
      free("Red", handCard(state, "Red", standInName(OOMPH_3)).id), // an Oomph 3 stand-in, Oomph 3
      { type: "END_PLAY" },
    ]));
    // Security Turnstile's Oomph-5 line meets on Crowbar's own Oomph 1 plus
    // Shove's 2 plus an Oomph 3 stand-in's 3, and pays Red one piece at Outcome; the
    // played Crowbar catches that payout as it lands and pays a second.
    expect(eventTypes(events).filter((t) => t === "STUFF_TAKEN")).toHaveLength(2);
    expect(next.Red.hand.filter((c) => c.kind === "good_stuff")).toHaveLength(2);
  });

  it("does not fire for a spread that was declined", () => {
    const state = playing({
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Crowbar"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const crowbar = handCard(state, "Red", "Crowbar");
    const [toPlay, toPay] = state.Red.hand.filter((c) => c.name === "Shove");
    if (!toPlay || !toPay) throw new Error("Red is not holding two Shoves");
    let ran = play(state, [
      free("Red", crowbar.id),
      { type: "PLAY_CARD", character: "Red", cardId: toPlay.id, payWith: [toPay.id] },
      free("Red", handCard(state, "Red", standInName(OOMPH_3)).id),
      { type: "END_PLAY" },
    ]);
    expect(ran.state.pending?.kind).toBe("ChooseGoodStuff");
    ran = must(ran.state, { type: "CHOOSE_CARDS", cardIds: [] });
    while (ran.state.pending?.kind === "OrderCards") {
      ran = must(ran.state, { type: "ORDER_CARDS", cardIds: ran.state.pending.cards.map((c) => c.id) });
    }
    expect(ran.state.pending).toBeNull();
    expect(eventTypes(ran.events)).not.toContain("STUFF_TAKEN");
    expect(ran.state.Red.hand.filter((c) => c.kind === "good_stuff")).toEqual([]);
  });

  it("does not fire again at Outcome once it already fired on an earlier gain", () => {
    // Once-per-copy: whichever
    // hook pays first uses up this copy's only bonus for the turn.
    const rigged = playing({
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Crowbar"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const state = {
      ...rigged,
      thisTurn: { ...rigged.thisTurn, goodStuffTaken: { Red: 1, Gray: 0 } },
    };
    const crowbar = handCard(state, "Red", "Crowbar");
    const [toPlay, toPay] = state.Red.hand.filter((c) => c.name === "Shove");
    if (!toPlay || !toPay) throw new Error("Red is not holding two Shoves");
    // Crowbar fires now, at play, off the look-back, and its spread is kept at once.
    const { state: bonus } = keepFirstGoodStuff(play(state, [free("Red", crowbar.id)]));
    const { state: next } = keepFirstGoodStuff(play(bonus, [
      { type: "PLAY_CARD", character: "Red", cardId: toPlay.id, payWith: [toPay.id] }, // Shove, Oomph 2
      free("Red", handCard(state, "Red", standInName(OOMPH_3)).id), // an Oomph 3 stand-in, Oomph 3
      { type: "END_PLAY" }, // pays Red another piece at Outcome — Crowbar stays quiet
    ]));
    // One from the look-back bonus, one from the room's own Outcome payout —
    // never a second bonus on top.
    expect(next.Red.hand.filter((c) => c.kind === "good_stuff")).toHaveLength(2);
    expect(next.pending).toBeNull();
  });

  it("two Crowbars played by the same controller pay two extra pieces", () => {
    const state = playing({
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Crowbar"), card("Crowbar"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const [firstCrowbar, secondCrowbar] = state.Red.hand.filter((c) => c.name === "Crowbar");
    const [toPlay, toPay] = state.Red.hand.filter((c) => c.name === "Shove");
    if (!firstCrowbar || !secondCrowbar || !toPlay || !toPay) {
      throw new Error("Red is not holding two Crowbars and two Shoves");
    }
    const { state: next } = keepFirstGoodStuff(play(state, [
      free("Red", firstCrowbar.id),
      free("Red", secondCrowbar.id),
      { type: "PLAY_CARD", character: "Red", cardId: toPlay.id, payWith: [toPay.id] }, // Shove, Oomph 2
      free("Red", handCard(state, "Red", standInName(OOMPH_3)).id), // an Oomph 3 stand-in, Oomph 3
      { type: "END_PLAY" },
    ]));
    // The room's own piece, plus one bonus per Crowbar.
    expect(next.Red.hand.filter((c) => c.kind === "good_stuff")).toHaveLength(3);
  });

  it("pays nothing and logs an empty pool when its own bonus draw finds none left", () => {
    // The room's payout goes first and spends the pool's one remaining card;
    // Crowbar's own bonus spread then finds it
    // empty, the same as any other draw would.
    const rigged = playing({
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Crowbar"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const state = {
      ...rigged,
      pools: { ...rigged.pools, goodStuff: [card("A Pair Of Stitch-Em-Ups")] },
    };
    const crowbar = handCard(state, "Red", "Crowbar");
    const [toPlay, toPay] = state.Red.hand.filter((c) => c.name === "Shove");
    if (!toPlay || !toPay) throw new Error("Red is not holding two Shoves");
    const { state: next, events } = keepFirstGoodStuff(play(state, [
      free("Red", crowbar.id),
      { type: "PLAY_CARD", character: "Red", cardId: toPlay.id, payWith: [toPay.id] },
      free("Red", handCard(state, "Red", standInName(OOMPH_3)).id), // an Oomph 3 stand-in, Oomph 3
      { type: "END_PLAY" },
    ]));
    expect(eventTypes(events).filter((t) => t === "STUFF_TAKEN")).toHaveLength(1);
    expect(eventTypes(events).filter((t) => t === "STUFF_POOL_EMPTY")).toHaveLength(1);
    expect(next.Red.hand.filter((c) => c.kind === "good_stuff")).toHaveLength(1);
  });

  it("does not fire on its own arrival: a room handing Red Crowbar itself pays no bonus", () => {
    // Security Turnstile's Oomph 5 line draws face down from the Good Stuff
    // pool; rig that draw to be Crowbar itself. Crowbar arriving unplayed is
    // not Crowbar being played, so its own bonus never fires.
    const rigged = playing({
      activeRoom: goodStuffTurnstile(),
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const state = { ...rigged, pools: { ...rigged.pools, goodStuff: [card("Crowbar")] } };
    const chargeIn = handCard(state, "Red", "Charge");
    const payWith = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    const { state: next } = keepFirstGoodStuff(play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: chargeIn.id,
        payWith,
      },
      free("Red", handCard(state, "Red", standInName(OOMPH_3)).id),
      { type: "END_PLAY" },
    ]));
    const stuff = next.Red.hand.filter((c) => c.kind === "good_stuff");
    expect(stuff).toHaveLength(1);
    expect(stuff[0]?.name).toBe("Crowbar");
  });
});

describe("A Pair Of Stitch-Em-Ups — 'Choose a character, move 2 cards from their Exhaust pile'", () => {
  it("heals the caster with no choice offered when only they have an Exhaust pile", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 2),
        hand: [card("A Pair Of Stitch-Em-Ups")],
        exhaust: pile("Charge", 3),
      }),
    });
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "A Pair Of Stitch-Em-Ups").id,
      payWith: [],
    });
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards")
      throw new Error("expected a card choice, no character prompt");
    expect(pending.character).toBe("Red");
    expect(pending.count).toBe(2);

    const chosen = pending.options.slice(0, 2).map((c) => c.id);
    const { state: next, events } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: chosen });
    expect(next.Red.discard.map((c) => c.id)).toEqual(chosen);
    expect(next.Red.deck).toHaveLength(2);
    expect(next.Red.exhaust).toHaveLength(1);
    expect(eventTypes(events)).toContain("CARD_MOVED");
  });

  it("asks which character when both have an Exhaust pile, and heals the other one", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 2),
        hand: [card("A Pair Of Stitch-Em-Ups")],
        exhaust: pile("Charge", 3),
      }),
      Gray: player({
        deck: pile("Duck Under", 2),
        exhaust: pile("Duck Under", 3),
      }),
    });
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "A Pair Of Stitch-Em-Ups").id,
      payWith: [],
    });
    expect(asked.state.pending?.kind).toBe("ChooseCharacter");

    const chosen = must(asked.state, { type: "CHOOSE_CHARACTER", character: "Gray" });
    const pending = chosen.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice for Gray");
    expect(pending.character).toBe("Gray");
    expect(pending.options).toEqual(state.Gray.exhaust);

    const chosenCards = pending.options.slice(0, 2).map((c) => c.id);
    const { state: next, events } = must(chosen.state, {
      type: "CHOOSE_CARDS",
      cardIds: chosenCards,
    });
    expect(next.Gray.discard.map((c) => c.id)).toEqual(chosenCards);
    expect(next.Gray.deck).toHaveLength(2);
    expect(next.Gray.exhaust).toHaveLength(1);
    expect(eventTypes(events)).toContain("CARD_MOVED");
  });

  it("moves fewer than 2 when the Exhaust pile is that short", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 2),
        hand: [card("A Pair Of Stitch-Em-Ups")],
        exhaust: [card("Charge")], // The whole Exhaust pile is one card.
      }),
    });
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "A Pair Of Stitch-Em-Ups").id,
      payWith: [],
    });
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.options).toHaveLength(1);
    const { state: next } = must(asked.state, {
      type: "CHOOSE_CARDS",
      cardIds: pending.options.map((c) => c.id),
    });
    expect(next.Red.exhaust).toHaveLength(0);
    expect(next.Red.discard).toHaveLength(1);
    expect(next.Red.deck).toHaveLength(2);
  });
});

describe("Grav Harness — 'Holding: whenever you draw a card during the Play phase, draw 1 additional card.'", () => {
  const partnerDrawsForRed = (redHand: ReturnType<typeof card>[]) => {
    const state = playing({
      Red: player({ deck: pile("Shove", 6), hand: redHand }),
      Gray: player({ deck: pile("Duck Under", 3), hand: [card("Emergency Breaker"), standIn(OOMPH_3)] }),
    });
    return must(state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: handCard(state, "Gray", "Emergency Breaker").id,
      payWith: [handCard(state, "Gray", standInName(OOMPH_3)).id],
    });
  };

  it("draws 1 additional card when its holder draws during Play", () => {
    const { state: next, events } = partnerDrawsForRed([card("Grav Harness")]);
    expect(next.Red.hand).toHaveLength(3);
    expect(next.Red.deck).toHaveLength(4);
    expect(events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(2);
  });

  it("does not draw an additional card for the additional card", () => {
    const { events } = partnerDrawsForRed([card("Grav Harness")]);
    const draws = events.flatMap((e) => (e.type === "CARD_DRAWN" ? [e] : []));
    expect(draws.map((d) => d.additional ?? false)).toEqual([false, true]);
  });

  it("adds 1 for each copy held", () => {
    const { state: next } = partnerDrawsForRed([card("Grav Harness"), card("Grav Harness")]);
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Red.deck).toHaveLength(3);
  });

  it("does nothing when the holder's partner draws", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 6) }),
      Gray: player({
        deck: pile("Duck Under", 3),
        hand: [card("Grav Harness"), card("Emergency Breaker"), standIn(OOMPH_3), card("Rust")],
      }),
    });
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: handCard(state, "Gray", "Emergency Breaker").id,
      payWith: [handCard(state, "Gray", standInName(OOMPH_3)).id],
    });
    const rust = handCard(asked.state, "Gray", "Rust");
    const { state: next } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [rust.id] });
    expect(next.Red.hand).toHaveLength(1);
    expect(next.Gray.hand).toHaveLength(1);
  });

  it("draws no additional card at Turn Start's Draw step", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({
        deck: pile("Shove", 6),
        hand: [card("Grav Harness"), ...pile("Shove", 3)],
      }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const { state: next } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Red.deck).toHaveLength(5);
  });

  it("does nothing when played", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Grav Harness"), ...pile("Shove", 2)] }),
    });
    const { state: next, events } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Grav Harness").id,
      payWith: state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id),
    });
    expect(next.pending).toBeNull();
    expect(eventTypes(events)).not.toContain("CARD_DRAWN");
  });
});

describe("Riot Shield — 'If the room is Cleared, return this to your hand at the end of the Outcome phase'", () => {
  it("comes back to hand when the room is Cleared", () => {
    // Riot Shield's Scramble 3 alone meets Sorting Room's Scramble 2 line —
    // every Challenge reads the shared pool, so it does not matter that Red
    // is the one playing it while the line pays Gray.
    const state = playing({
      activeRoom: plainTurnstile(),
      Red: player({
        deck: pile("Shove", 1),
        hand: [card("Riot Shield"), card("Shove")],
      }),
    });
    const { state: next } = play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: handCard(state, "Red", "Riot Shield").id,
        payWith: [handCard(state, "Red", "Shove").id],
      },
      { type: "END_PLAY" },
    ]);
    expect(next.cleared).toHaveLength(1);
    expect(next.Red.hand.some((c) => c.name === "Riot Shield")).toBe(true);
    expect(next.Red.discard.some((c) => c.name === "Riot Shield")).toBe(false);
  });

  it("stays in the play zone while the room's rewards resolve", () => {
    const turnstile = plainTurnstile();
    const levelUp = {
      ...turnstile,
      challenges: turnstile.challenges.map((challenge) => ({
        thresholds: challenge.thresholds.map((t) =>
          t.requires.scramble > 0 ? { ...t, effects: [{ type: "LevelUp", who: "Red" } as const] } : t,
        ),
      })),
    };
    const state = playing({
      activeRoom: levelUp,
      Red: player({ deck: pile("Shove", 3), hand: [card("Riot Shield"), card("Shove")] }),
    });
    const { state: asked } = play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: handCard(state, "Red", "Riot Shield").id,
        payWith: [handCard(state, "Red", "Shove").id],
      },
      { type: "END_PLAY" },
    ]);
    expect(asked.pending?.kind).toBe("TakeReward");
    expect(asked.Red.hand.some((c) => c.name === "Riot Shield")).toBe(false);
    expect(asked.playZone.some((p) => p.card.name === "Riot Shield")).toBe(true);

    const { state: done } = levelUpThrough(must(asked, { type: "TAKE_REWARD", cardId: null }), null);
    expect(done.Red.hand.some((c) => c.name === "Riot Shield")).toBe(true);

    // A Level Up may Scrap it from there instead, and then it does not come back.
    const offered = asked.pending?.kind === "TakeReward" ? asked.pending.cards[0] : undefined;
    const shield = asked.playZone.find((p) => p.card.name === "Riot Shield");
    if (!offered || !shield) throw new Error("rig");
    const { state: scrapped } = levelUpThrough(
      play(asked, [
        { type: "TAKE_REWARD", cardId: offered.id },
        { type: "CHOOSE_CARDS", cardIds: [shield.card.id] },
      ]),
      null,
    );
    expect(scrapped.scrapyard.map((c) => c.id)).toEqual([shield.card.id]);
    expect(scrapped.Red.hand.some((c) => c.name === "Riot Shield")).toBe(false);
  });

  it("is discarded with the play zone when the room is Fled", () => {
    const state = playing({
      activeRoom: room("The Sentry Drone"),
      Red: player({ deck: pile("Shove", 3), hand: [card("Riot Shield"), card("Shove")] }),
    });
    const { state: next } = play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: handCard(state, "Red", "Riot Shield").id,
        payWith: [handCard(state, "Red", "Shove").id],
      },
      { type: "END_PLAY" },
    ]);
    expect(next.Red.hand.some((c) => c.name === "Riot Shield")).toBe(false);
    expect(next.Red.discard.some((c) => c.name === "Riot Shield")).toBe(true);
  });

  it("is back in hand in time for Spore Cloud's Cleanup discard to count and offer it", () => {
    const state = playing({
      activeRoom: plainTurnstile(),
      Red: player({
        deck: pile("Shove", 3),
        hand: [
          card("Riot Shield"),
          card("Spore Cloud"),
          card("Shove"),
          card("Shove"),
          card("Shove"),
        ],
      }),
    });
    const asked = play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: handCard(state, "Red", "Riot Shield").id,
        payWith: [handCard(state, "Red", "Shove").id],
      },
      { type: "END_PLAY" },
    ]).state;
    expect(asked.cleared).toHaveLength(1);
    // Hand going into Cleanup: Spore Cloud, Shove, Shove, Riot Shield — 4
    // cards, one over the limit.
    const pending = asked.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.count).toBe(1);
    expect(pending.options.map((c) => c.name).sort()).toEqual(["Riot Shield", "Shove", "Shove"]);
  });
});

describe("Overcharged Battery — 'Draw 1 card. The next card played this turn is played for free'", () => {
  it("draws 1 card with no question", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Overcharged Battery"), card("Shove")] }),
    });
    const { state: next, events } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Overcharged Battery").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    expect(events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(1);
    expect(next.pending).toBeNull();
    expect(next.Red.deck).toHaveLength(2);
    expect(next.Red.hand).toHaveLength(1);
  });

  it("makes the next card free, and only the next one", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Overcharged Battery"), card("Shove"), card("Charge"), card("Charge")],
      }),
    });
    const charged = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Overcharged Battery").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    const [first, second] = charged.state.Red.hand.filter((c) => c.name === "Charge");
    if (!first || !second) throw new Error("Red is not holding two Charges");
    expect(costOf(charged.state, "Red", first)).toBe(0);

    const spent = must(charged.state, free("Red", first.id));
    expect(costOf(spent.state, "Red", second)).toBe(2);
  });

  it("discounts the next card whichever character plays it", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Overcharged Battery"), card("Shove")] }),
      Gray: player({
        deck: pile("Duck Under", 3),
        hand: [card("Pick The Lock"), card("Duck Under")],
      }),
    });
    const charged = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Overcharged Battery").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    const lock = handCard(charged.state, "Gray", "Pick The Lock");
    expect(costOf(charged.state, "Gray", lock)).toBe(0);

    // Gray spends it, so Gray's next card is back to its printed cost.
    const spent = must(charged.state, free("Gray", lock.id));
    expect(costOf(spent.state, "Gray", handCard(spent.state, "Gray", "Duck Under"))).toBe(1);
  });

  it("is not used up by a card that already costs 0", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Overcharged Battery"), card("Shove"), standIn(OOMPH_3), card("Charge")],
      }),
    });
    const charged = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Overcharged Battery").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    // an Oomph 3 stand-in is Cost 0 on its own, so it saves nothing and leaves the discount
    // standing for Charge.
    const played = must(charged.state, free("Red", handCard(charged.state, "Red", standInName(OOMPH_3)).id));
    expect(played.state.thisTurn.freePlays).toBe(1);
    expect(costOf(played.state, "Red", handCard(played.state, "Red", "Charge"))).toBe(0);
  });

  it("does not survive the end of the Play phase", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Overcharged Battery"), card("Shove"), card("Charge")],
      }),
    });
    const { state: next } = play(state, [
      {
        type: "PLAY_CARD",
        character: "Red",
        cardId: handCard(state, "Red", "Overcharged Battery").id,
        payWith: [handCard(state, "Red", "Shove").id],
      },
      { type: "END_PLAY" },
    ]);
    expect(next.thisTurn.freePlays).toBe(0);
  });
});

const pay = (c: Character, cardId: CardId, payment: CardId): Command => ({
  type: "PLAY_CARD",
  character: c,
  cardId,
  payWith: [payment],
});

describe("Stim Pack — 'Play: Draw 3 cards'", () => {
  it("draws 3 with no question", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 5), hand: [card("Stim Pack"), card("Shove")] }),
    });
    const r = ids(state, "Red");
    const { state: next, events } = must(state, pay("Red", r[0] as CardId, r[1] as CardId));
    expect(events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(3);
    expect(next.pending).toBeNull();
    expect(next.Red.hand).toHaveLength(3);
    expect(next.Red.deck).toHaveLength(2);
  });

  it("draws what it can from an empty deck, and stays up while the hand is not empty", () => {
    const state = playing({
      Red: player({ deck: [], discard: [], hand: [card("Stim Pack"), card("Shove")] }),
    });
    const { state: next, events } = must(
      state,
      pay("Red", handCard(state, "Red", "Stim Pack").id, handCard(state, "Red", "Shove").id),
    );
    expect(eventTypes(events)).not.toContain("WENT_DOWN");
    expect(next.Red.down).toBe(false);
    expect(next.Red.hand).toHaveLength(1);
  });
});

describe("High-Frequency Scanner — 'Holding: At the beginning of the Play phase, Peek 3.'", () => {
  const turnStart = (hand: readonly string[]) =>
    rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 8), hand: hand.map(card) }),
      Gray: player({ deck: pile("Duck Under", 8) }),
    });

  it("asks which deck to Peek when Play begins, then the usual Peek questions", () => {
    const flipped = must(turnStart(["High-Frequency Scanner"]), { type: "FLIP_ROOM" });
    expect(flipped.state.phase).toBe("Play");
    const pending = flipped.state.pending;
    if (pending?.kind !== "ChoosePile") throw new Error("expected a choice of pile");
    expect(pending.source?.character).toBe("Red");
    const looked = must(flipped.state, { type: "CHOOSE_PILE", pile: "Red deck" });
    const bottom = looked.state.pending;
    if (bottom?.kind !== "ChooseBottom") throw new Error("expected a choice of cards for the bottom");
    expect(bottom.cards).toHaveLength(3);
    const kept = must(looked.state, { type: "CHOOSE_CARDS", cardIds: [] });
    const order = kept.state.pending;
    if (order?.kind !== "OrderCards") throw new Error("expected an ordering");
    const done = must(kept.state, { type: "ORDER_CARDS", cardIds: order.cards.map((c) => c.id) });
    expect(done.state.pending).toBeNull();
    expect(done.state.phase).toBe("Play");
  });

  it("Peeks once for each held copy, one after the other", () => {
    const flipped = must(turnStart(["High-Frequency Scanner", "High-Frequency Scanner"]), {
      type: "FLIP_ROOM",
    });
    expect(flipped.state.pending?.kind).toBe("ChoosePile");
    const first = must(flipped.state, { type: "CHOOSE_PILE", pile: "Red deck" });
    const second = must(first.state, { type: "CHOOSE_CARDS", cardIds: [] });
    const again =
      second.state.pending?.kind === "OrderCards"
        ? must(second.state, {
            type: "ORDER_CARDS",
            cardIds: second.state.pending.cards.map((c) => c.id),
          })
        : second;
    expect(again.state.pending?.kind).toBe("ChoosePile");
    expect(eventTypes(first.events).filter((t) => t === "CARDS_PEEKED")).toHaveLength(1);
  });

  it("does nothing when played", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("High-Frequency Scanner")] }),
    });
    const { state: next, events } = must(state, free("Red", handCard(state, "Red", "High-Frequency Scanner").id));
    expect(next.pending).toBeNull();
    expect(eventTypes(events)).not.toContain("CARDS_PEEKED");
  });
});

describe("Scrap Magnet — 'Play: Scrap 1 Bad Stuff card from your hand. If you do, +2 Oomph and +2 Scramble.'", () => {
  it("does nothing, and asks nothing, with no Bad Stuff in hand", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Scrap Magnet")] }),
    });
    const { state: next, events } = must(state, free("Red", handCard(state, "Red", "Scrap Magnet").id));
    expect(next.pending).toBeNull();
    expect(eventTypes(events)).not.toContain("CARD_SCRAPPED");
    expect(statPool(next)).toEqual({ oomph: 0, scramble: 0 });
  });

  it("Scraps the chosen Bad Stuff, then gains 2 Oomph and 2 Scramble with no stat question", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Scrap Magnet"), card("Rust")] }),
    });
    const asked = must(state, free("Red", handCard(state, "Red", "Scrap Magnet").id));
    const cardChoice = asked.state.pending;
    if (cardChoice?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(cardChoice.options.map((c) => c.name)).toEqual(["Rust"]);
    const rust = cardChoice.options[0];
    if (!rust) throw new Error("rig");

    const { state: next, events } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [rust.id] });
    expect(eventTypes(events)).toContain("CARD_SCRAPPED");
    expect(next.Red.hand.some((c) => c.name === "Rust")).toBe(false);
    expect(next.scrapyard.some((c) => c.name === "Rust")).toBe(true);
    expect(next.pending).toBeNull();
    expect(statPool(next)).toEqual({ oomph: 2, scramble: 2 });
  });
});

describe("Pocket Dynamo — 'Play: Draw 1 card. If both you and your partner played a card this turn, gain 1 Oomph and 1 Scramble.'", () => {
  it("draws a card and grants nothing when the partner never plays this turn", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Pocket Dynamo")] }),
    });
    const { state: next, events } = must(state, free("Red", handCard(state, "Red", "Pocket Dynamo").id));
    expect(eventTypes(events)).toContain("CARD_DRAWN");
    expect(next.pending).toBeNull();
    expect(next.Red.hand).toHaveLength(1);
    expect(statPool(next)).toEqual({ oomph: 0, scramble: 0 });
  });

  it("grants the bonus alongside the draw", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Pocket Dynamo")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [card("Duck Under"), card("Duck Under")] }),
    });
    const [gray1, gray2] = state.Gray.hand;
    if (!gray1 || !gray2) throw new Error("Gray is not holding two Duck Unders");
    const played = must(state, { type: "PLAY_CARD", character: "Gray", cardId: gray1.id, payWith: [gray2.id] });
    const { state: next, events } = must(played.state, free("Red", handCard(state, "Red", "Pocket Dynamo").id));
    expect(eventTypes(events)).toContain("CARD_DRAWN");
    expect(next.pending).toBeNull();
    expect(next.Red.hand).toHaveLength(1);
    expect(next.thisTurn.poolBonus).toEqual({ oomph: 1, scramble: 1 });
  });

  it("grants the bonus right away when the partner already played this turn", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Pocket Dynamo")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [card("Duck Under"), card("Duck Under")] }),
    });
    const [gray1, gray2] = state.Gray.hand;
    if (!gray1 || !gray2) throw new Error("Gray is not holding two Duck Unders");
    const { state: next } = play(state, [
      { type: "PLAY_CARD", character: "Gray", cardId: gray1.id, payWith: [gray2.id] },
      free("Red", handCard(state, "Red", "Pocket Dynamo").id),
    ]);
    // Asserted on the banked bonus itself, not the shared pool: Duck Under's
    // own printed Scramble 2 also lands in that pool and would muddy this.
    expect(next.thisTurn.poolBonus).toEqual({ oomph: 1, scramble: 1 });
  });

  it("grants the bonus once the partner plays afterward, not before", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Pocket Dynamo")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [card("Duck Under"), card("Duck Under")] }),
    });
    const afterDynamo = play(state, [
      free("Red", handCard(state, "Red", "Pocket Dynamo").id),
    ]);
    expect(afterDynamo.state.thisTurn.poolBonus).toEqual({ oomph: 0, scramble: 0 });

    const [gray1, gray2] = state.Gray.hand;
    if (!gray1 || !gray2) throw new Error("Gray is not holding two Duck Unders");
    const { state: next } = must(afterDynamo.state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: gray1.id,
      payWith: [gray2.id],
    });
    expect(next.thisTurn.poolBonus).toEqual({ oomph: 1, scramble: 1 });
  });

  it("pays out only once even when the partner plays twice", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Pocket Dynamo")] }),
      Gray: player({
        deck: pile("Duck Under", 4),
        hand: [card("Duck Under"), card("Duck Under"), card("Duck Under"), card("Duck Under")],
      }),
    });
    const afterDynamo = play(state, [
      free("Red", handCard(state, "Red", "Pocket Dynamo").id),
    ]);
    const [g1, g2, g3, g4] = state.Gray.hand;
    if (!g1 || !g2 || !g3 || !g4) throw new Error("Gray is not holding four Duck Unders");
    const step1 = must(afterDynamo.state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: g1.id,
      payWith: [g2.id],
    });
    expect(step1.state.thisTurn.poolBonus).toEqual({ oomph: 1, scramble: 1 });
    const step2 = must(step1.state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: g3.id,
      payWith: [g4.id],
    });
    expect(step2.state.thisTurn.poolBonus).toEqual({ oomph: 1, scramble: 1 });
  });
});

describe("Salvaged Blueprint — 'Play: Draw 2 cards, then place 1 card from your hand on top of your deck.'", () => {
  const blueprint = () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 5), hand: [card("Salvaged Blueprint")] }),
    });
    return must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Salvaged Blueprint").id,
      payWith: [],
    });
  };

  it("draws 2 with no question, then places the chosen card on top of the deck", () => {
    const drawn = blueprint();
    expect(drawn.events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(2);
    expect(drawn.state.Red.hand).toHaveLength(2);
    const pending = drawn.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.count).toBe(1);
    expect(pending.options).toHaveLength(2);

    const chosen = pending.options[0];
    if (!chosen) throw new Error("rig");
    const { state: next, events } = must(drawn.state, { type: "CHOOSE_CARDS", cardIds: [chosen.id] });
    expect(eventTypes(events)).toContain("CARD_MOVED");
    expect(next.Red.hand).toHaveLength(1);
    expect(next.Red.hand.some((c) => c.id === chosen.id)).toBe(false);
    expect(next.Red.deck[0]?.id).toBe(chosen.id);
    expect(next.Red.deck).toHaveLength(4);
  });
});

describe("Emergency Breaker — 'Play: Scrap 1 card from your hand. Your partner draws 1 card.'", () => {
  const breaker = (gray: Parameters<typeof player>[0] = { deck: pile("Duck Under", 3) }) =>
    playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Emergency Breaker"), standIn(OOMPH_3), card("Rust")],
      }),
      Gray: player(gray),
    });
  const castBreaker = (state: ReturnType<typeof breaker>) =>
    must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Emergency Breaker").id,
      payWith: [handCard(state, "Red", standInName(OOMPH_3)).id],
    });

  it("asks which card to Scrap, then the partner draws with no question", () => {
    const asked = castBreaker(breaker());
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.options.map((c) => c.name)).toEqual(["Rust"]);
    const rust = pending.options[0];
    if (!rust) throw new Error("rig");

    const { state: next, events } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [rust.id] });
    expect(eventTypes(events)).toContain("CARD_SCRAPPED");
    expect(next.scrapyard.some((c) => c.name === "Rust")).toBe(true);
    expect(events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(1);
    expect(next.pending).toBeNull();
    expect(next.Gray.hand).toHaveLength(1);
    expect(next.Red.hand).toHaveLength(0);
  });

  it("draws for the partner with no question when the hand is already empty", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Emergency Breaker"), standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { state: next, events } = castBreaker(state);
    expect(eventTypes(events)).not.toContain("CARD_SCRAPPED");
    expect(eventTypes(events)).toContain("CARD_DRAWN");
    expect(next.pending).toBeNull();
    expect(next.Gray.hand).toHaveLength(1);
  });

  it("does not draw for a Down partner", () => {
    const asked = castBreaker(breaker({ deck: pile("Duck Under", 3), down: true }));
    const rust = handCard(asked.state, "Red", "Rust");
    const { state: next, events } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [rust.id] });
    expect(eventTypes(events)).not.toContain("CARD_DRAWN");
    expect(next.Gray.hand).toHaveLength(0);
    expect(next.pending).toBeNull();
  });
});

describe("Automated Salvage Kit — 'Play: Scrap 1 Bad Stuff card from your hand or discard pile'", () => {
  it("offers Bad Stuff from hand and from the discard pile together", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Automated Salvage Kit"), card("Rust"), card("Shove")],
        discard: [card("Sluggish")],
      }),
    });
    const r = ids(state, "Red");
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: r[0] as CardId,
      payWith: [r[2] as CardId],
    });
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.options.map((c) => c.name).sort()).toEqual(["Rust", "Sluggish"]);

    const rust = pending.options.find((c) => c.name === "Rust");
    if (!rust) throw new Error("rig");
    const { state: next, events } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [rust.id] });
    expect(eventTypes(events)).toContain("CARD_SCRAPPED");
    expect(next.Red.hand.some((c) => c.name === "Rust")).toBe(false);
    expect(next.scrapyard.some((c) => c.name === "Rust")).toBe(true);
    // The discard pile's Sluggish is untouched.
    expect(next.Red.discard.some((c) => c.name === "Sluggish")).toBe(true);
  });

  it("does nothing when there is no Bad Stuff to Scrap", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Automated Salvage Kit"), card("Shove")] }),
    });
    const r = ids(state, "Red");
    const { state: next } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: r[0] as CardId,
      payWith: [r[1] as CardId],
    });
    expect(next.pending).toBeNull();
    expect(next.scrapyard).toEqual([]);
  });
});

describe("Faceful Of Slime — 'If this is in your hand at the end of the turn, put it on top of your deck.'", () => {
  const turnStart = (red: ReturnType<typeof player>) =>
    rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: red,
      Gray: player({ deck: pile("Duck Under", 6) }),
    });

  const endPlay = (red: ReturnType<typeof player>, gray = player({ deck: pile("Duck Under", 3) })) =>
    exhaustFromDeck(
      must(playing({ activeRoom: room("Security Turnstile"), Red: red, Gray: gray }), {
        type: "END_PLAY",
      }),
    );

  it("does not lower the draw target: a hand holding one still draws up to 5", () => {
    const { state: next } = must(
      turnStart(player({ deck: pile("Shove", 6), hand: [card("Faceful Of Slime")] })),
      { type: "FLIP_ROOM" },
    );
    expect(next.Red.drewThisTurn).toBe(4);
    expect(next.Red.hand).toHaveLength(5);
    expect(next.pending).toBeNull();
  });

  it("has no At Turn Start effect: nothing is discarded or asked, and the rooms are revealed", () => {
    const { state: next, events } = must(
      turnStart(player({ deck: pile("Shove", 6), hand: [card("Faceful Of Slime"), card("Shove")] })),
      { type: "FLIP_ROOM" },
    );
    expect(eventTypes(events)).not.toContain("CARD_DISCARDED");
    expect(next.Red.discard).toHaveLength(0);
  });

  it("at Cleanup a copy in hand goes to the top of its holder's deck", () => {
    const slime = card("Faceful Of Slime");
    const { state: next, events } = endPlay(
      player({ deck: pile("Shove", 3), hand: [slime, card("Shove")] }),
    );
    expect(next.Red.deck[0]?.id).toBe(slime.id);
    expect(next.Red.deck).toHaveLength(3);
    expect(next.Red.hand.map((c) => c.name)).toEqual(["Shove"]);
    expect(next.Red.discard.some((c) => c.id === slime.id)).toBe(false);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "CARD_MOVED", character: "Red", card: slime, to: "deck" }),
    );
  });

  it("each holder's copy goes on top of that holder's own deck", () => {
    const red = card("Faceful Of Slime");
    const gray = card("Faceful Of Slime");
    const { state: next } = endPlay(
      player({ deck: pile("Shove", 3), hand: [red] }),
      player({ deck: pile("Duck Under", 3), hand: [gray] }),
    );
    expect(next.Red.deck[0]?.id).toBe(red.id);
    expect(next.Gray.deck[0]?.id).toBe(gray.id);
  });

  it("two copies in hand both go back on top", () => {
    const { state: next } = endPlay(
      player({ deck: pile("Shove", 3), hand: pile("Faceful Of Slime", 2) }),
    );
    expect(next.Red.deck.slice(0, 2).map((c) => c.name)).toEqual([
      "Faceful Of Slime",
      "Faceful Of Slime",
    ]);
    expect(next.Red.hand).toHaveLength(0);
  });

  it("is drawn again next turn", () => {
    const slime = card("Faceful Of Slime");
    const { state: next } = endPlay(player({ deck: pile("Shove", 6), hand: [slime] }));
    const flipped = must(
      { ...next, floorDeck: [room("Security Turnstile")] },
      { type: "FLIP_ROOM" },
    ).state;
    expect(flipped.Red.hand.some((c) => c.id === slime.id)).toBe(true);
  });

  it("a copy played and Scrapped is not in hand at Cleanup, so it is not put back", () => {
    const slime = card("Faceful Of Slime");
    const [pay, keep] = pile("Shove", 2);
    if (!pay || !keep) throw new Error("rig");
    const state = playing({
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3), hand: [slime, pay, keep] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { state: next } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: slime.id, payWith: [pay.id] },
      { type: "END_PLAY" },
    ]);
    expect(next.Red.deck.some((c) => c.id === slime.id)).toBe(false);
    expect(next.scrapyard.some((c) => c.id === slime.id)).toBe(true);
  });

  const slimeAndCloud = () => {
    const slime = card("Faceful Of Slime");
    const cloud = card("Spore Cloud");
    const asked = endPlay(
      player({ deck: pile("Shove", 3), hand: [slime, cloud, card("Shove"), card("Shove")] }),
    );
    return { slime, cloud, asked };
  };

  it("held with a Spore Cloud, the team is asked which resolves first", () => {
    const { slime, cloud, asked } = slimeAndCloud();
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.options.map((c) => c.id).sort()).toEqual([slime.id, cloud.id].sort());
    expect(pending.count).toBe(1);
  });

  it("chosen first, the slime goes on the deck and the hand is counted without it", () => {
    const { slime, cloud, asked } = slimeAndCloud();
    const { state: next } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [slime.id] });
    expect(next.pending).toBeNull();
    expect(next.Red.deck[0]?.id).toBe(slime.id);
    expect(next.Red.hand.map((c) => c.name)).toEqual(["Shove", "Shove"]);
    expect(next.Red.discard.some((c) => c.id === cloud.id)).toBe(true);
  });

  it("chosen second, Spore Cloud may be answered by discarding the slime, which then does not fire", () => {
    const { slime, cloud, asked } = slimeAndCloud();
    const cloudFirst = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [cloud.id] });
    const pending = cloudFirst.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.options.map((c) => c.id)).toContain(slime.id);
    const { state: next } = must(cloudFirst.state, { type: "CHOOSE_CARDS", cardIds: [slime.id] });
    expect(next.pending).toBeNull();
    expect(next.Red.hand.map((c) => c.name)).toEqual(["Shove", "Shove"]);
    expect(next.Red.discard.some((c) => c.id === slime.id)).toBe(true);
    expect(next.Red.deck.some((c) => c.id === slime.id)).toBe(false);
  });

  it("a Faceful Of Slime in each hand resolves without a question", () => {
    const { state: next } = endPlay(
      player({ deck: pile("Shove", 3), hand: [card("Faceful Of Slime")] }),
      player({ deck: pile("Duck Under", 3), hand: [card("Faceful Of Slime")] }),
    );
    expect(next.pending).toBeNull();
  });

  it("effects in Red's and Gray's hands are ordered together by the team", () => {
    const slime = card("Faceful Of Slime");
    const cloud = card("Spore Cloud");
    const asked = endPlay(
      player({ deck: pile("Shove", 3), hand: [slime, card("Shove")] }),
      player({ deck: pile("Duck Under", 3), hand: [cloud, ...pile("Duck Under", 3)] }),
    );
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards" || !pending.heldOrder) throw new Error("expected an order question");
    expect(pending.options.map((c) => c.id).sort()).toEqual([slime.id, cloud.id].sort());
    const cloudFirst = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [cloud.id] });
    const discard = cloudFirst.state.pending;
    if (discard?.kind !== "ChooseCards") throw new Error("expected Spore Cloud's question");
    expect(discard.character).toBe("Gray");
    const { state: next } = must(cloudFirst.state, { type: "CHOOSE_CARDS", cardIds: [discard.options[0]?.id as CardId] });
    expect(next.pending).toBeNull();
    expect(next.Red.deck[0]?.id).toBe(slime.id);
    // Down to 3 with the Spore Cloud, which Cleanup then discards.
    expect(next.Gray.hand.map((c) => c.name)).toEqual(["Duck Under", "Duck Under"]);
  });

  it("Corrosive Acid and Electric Surge Suit held together are ordered at Turn Start", () => {
    const acid = card("Corrosive Acid");
    const suit = card("Electric Surge Suit");
    const state = turnStart(player({ deck: pile("Shove", 6), hand: [acid, suit] }));
    for (const [first, second] of [
      [acid, suit],
      [suit, acid],
    ] as const) {
      const asked = must(state, { type: "FLIP_ROOM" });
      const pending = asked.state.pending;
      if (pending?.kind !== "ChooseCards") throw new Error("expected an order question");
      expect(pending.options.map((c) => c.id).sort()).toEqual([acid.id, suit.id].sort());
      expect(eventTypes(asked.events)).not.toContain("ROOM_FLIPPED");
      const chosen = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [first.id] });
      expect(chosen.state.pending?.kind).toBe("ChooseExhaust");
      const answered = must(chosen.state, { type: "EXHAUST_CARD", cardId: null });
      const next = answered.state.pending;
      if (next?.kind !== "ChooseExhaust") throw new Error("expected the second Exhaust");
      expect(next.prompt).toContain(second.name);
      expect((chosen.state.pending as { prompt: string }).prompt).toContain(first.name);
    }
  });

  it("Corrosive Acid still Exhausts in step 1, before the reveal, beside a Faceful Of Slime", () => {
    const state = turnStart(
      player({ deck: pile("Shove", 6), hand: [card("Corrosive Acid"), card("Faceful Of Slime")] }),
    );
    const asked = must(state, { type: "FLIP_ROOM" });
    expect(asked.state.pending?.kind).toBe("ChooseExhaust");
    expect(eventTypes(asked.events)).not.toContain("ROOM_FLIPPED");
    const { state: next, events } = must(asked.state, { type: "EXHAUST_CARD", cardId: null });
    const types = eventTypes([...asked.events, ...events]);
    expect(types.indexOf("CARD_EXHAUSTED")).toBeLessThan(types.indexOf("ROOM_FLIPPED"));
    expect(next.Red.exhaust).toHaveLength(1);
    expect(next.Red.discard).toHaveLength(0);
  });
});

describe("Rust — 'While this is in your hand, -1 Oomph and -1 Scramble.'", () => {
  it("takes 1 Oomph and 1 Scramble off the pool, floored at 0, and leaves played cards alone", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Rust")] }),
      playZone: [{ owner: "Red", card: card("Shove") }],
    });
    expect(contributionOf(state, { owner: "Red", card: standIn(SCRAMBLE_3) })).toEqual({ oomph: 0, scramble: 3 });
    expect(statPool(state)).toEqual({ oomph: 1, scramble: 0 });
  });

  it("counts each copy, from either hand", () => {
    const state = playing({
      Red: player({ hand: [card("Rust")] }),
      Gray: player({ hand: [card("Rust")] }),
      playZone: [
        { owner: "Red", card: card("Shove") },
        { owner: "Gray", card: standIn(SCRAMBLE_3) },
      ],
    });
    expect(statPool(state)).toEqual({ oomph: 0, scramble: 1 });
  });

  it("stops once it leaves the hand", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Rust"), card("Shove")] }),
      playZone: [{ owner: "Gray", card: card("Shove") }],
    });
    expect(statPool(state)).toEqual({ oomph: 1, scramble: 0 });
    const withoutRust = { ...state, Red: { ...state.Red, hand: state.Red.hand.filter((c) => c.name !== "Rust") } };
    expect(statPool(withoutRust)).toEqual({ oomph: 2, scramble: 0 });
  });
});

describe("Spore Cloud — 'If this is in your hand at Cleanup, discard cards other than this one until you hold 3'", () => {
  it("does nothing to a hand already at or under 3", () => {
    const state = playing({
      activeRoom: room("Security Turnstile"),
      Red: player({ deck: pile("Shove", 3), hand: [card("Spore Cloud"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const { state: next } = play(state, [{ type: "END_PLAY" }]);
    expect(next.phase).toBe("Turn Start");
    expect(next.Red.hand.map((c) => c.name)).toEqual(["Shove"]);
    expect(next.Red.discard.map((c) => c.name)).toEqual(["Spore Cloud"]);
  });

  it("asks its holder to discard down to 3 at Cleanup, Spore Cloud itself not offered, then leaves", () => {
    const state = playing({
      activeRoom: room("Security Turnstile"),
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Spore Cloud"), card("Shove"), card("Shove"), card("Shove")],
      }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const asked = exhaustFromDeck(must(state, { type: "END_PLAY" }));
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(asked.state.phase).toBe("Cleanup");
    expect(pending.character).toBe("Red");
    expect(pending.count).toBe(1);
    // Spore Cloud still counts toward the 3, but is not an option to discard.
    expect(pending.options.map((c) => c.name)).not.toContain("Spore Cloud");
    expect(pending.options).toHaveLength(3);

    const choice = pending.options[0];
    if (!choice) throw new Error("nothing offered to discard");
    const { state: next, events } = must(asked.state, {
      type: "CHOOSE_CARDS",
      cardIds: [choice.id],
    });
    expect(next.Red.hand.map((c) => c.name)).toEqual(["Shove", "Shove"]);
    expect(next.Red.discard.some((c) => c.name === "Spore Cloud")).toBe(true);
    expect(next.phase).toBe("Turn Start");
    expect(eventTypes(events)).toContain("CARD_DISCARDED");
  });

  it("is never offered to its own discard, even holding two copies", () => {
    const state = playing({
      activeRoom: room("Security Turnstile"),
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Spore Cloud"), card("Spore Cloud"), card("Shove"), card("Shove")],
      }),
      Gray: player({ deck: pile("Duck Under", 3) }),
    });
    const asked = exhaustFromDeck(must(state, { type: "END_PLAY" }));
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    // Two Spore Clouds count toward the 3 the same as any other card, and
    // neither is offered — down to 3 leaves both plus one Shove.
    expect(pending.count).toBe(1);
    expect(pending.options.map((c) => c.name)).toEqual(["Shove", "Shove"]);

    const choice = pending.options[0];
    if (!choice) throw new Error("nothing offered to discard");
    const { state: next } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [choice.id] });
    expect(next.Red.hand.map((c) => c.name)).toEqual(["Shove"]);
    expect(next.Red.discard.filter((c) => c.name === "Spore Cloud")).toHaveLength(2);
  });
});

describe("Panic — 'While this is in your hand, -2 Scramble.'", () => {
  it("takes 2 Scramble off the pool, floored at 0, and nothing off Oomph", () => {
    const state = playing({
      Gray: player({ hand: [card("Panic")] }),
      playZone: [
        { owner: "Red", card: card("Charge") },
        { owner: "Gray", card: standIn(SCRAMBLE_3) },
      ],
    });
    expect(statPool(state)).toEqual({ oomph: 4, scramble: 1 });
    const bare = { ...state, Gray: { ...state.Gray, hand: [] } };
    expect(statPool(bare)).toEqual({ oomph: 4, scramble: 3 });
    const none = { ...state, playZone: [] };
    expect(statPool(none)).toEqual({ oomph: 0, scramble: 0 });
  });

  it("stacks: two Panics take 4 Scramble", () => {
    const state = playing({
      Red: player({ hand: [card("Panic")] }),
      Gray: player({ hand: [card("Panic")] }),
      playZone: [{ owner: "Gray", card: standIn(SCRAMBLE_3) }, { owner: "Red", card: standIn(SCRAMBLE_3) }],
    });
    expect(statPool(state)).toEqual({ oomph: 0, scramble: 2 });
  });

  it("does not change what a threshold asks", () => {
    const state = playing({
      activeRoom: room("The Sentry Drone"),
      Gray: player({ hand: [card("Panic")] }),
    });
    const line = state.activeRoom?.challenges[1]?.thresholds[0];
    if (!line) throw new Error("rig");
    expect(line.requires).toEqual({ oomph: 0, scramble: 8 });
    expect(thresholdLines(line)).toEqual([{ stat: "Scramble", required: 8 }]);
  });

  it("Exhausts 2 when it is played", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Panic"), card("Shove")],
      }),
    });
    const payWith = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    const { state: next } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: handCard(state, "Red", "Panic").id, payWith },
      { type: "EXHAUST_CARD", cardId: null },
      { type: "EXHAUST_CARD", cardId: null },
    ]);
    expect(next.Red.deck).toHaveLength(2);
    expect(next.Red.exhaust).toHaveLength(2);
  });
});

describe("Power Glove and Springy Boots — 'Holding: +3 Oomph.' / 'Holding: +3 Scramble.'", () => {
  it("add their stat to the pool while held, per copy", () => {
    const state = playing({
      Red: player({ hand: [card("Power Glove"), card("Springy Boots")] }),
      Gray: player({ hand: [card("Power Glove")] }),
    });
    expect(statPool(state)).toEqual({ oomph: 6, scramble: 3 });
  });

  it("add only the printed stat once played, with no held bonus left", () => {
    const state = playing({
      Red: player({ hand: [card("Power Glove"), card("Springy Boots")] }),
    });
    const glove = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: handCard(state, "Red", "Power Glove").id, payWith: [] },
    ]).state;
    expect(statPool(glove)).toEqual({ oomph: 3, scramble: 3 });
    const both = play(glove, [
      { type: "PLAY_CARD", character: "Red", cardId: handCard(glove, "Red", "Springy Boots").id, payWith: [] },
    ]).state;
    expect(statPool(both)).toEqual({ oomph: 3, scramble: 3 });
  });
});

describe("Electric Surge Suit — 'Holding: +3 Oomph and +3 Scramble. Start of Turn: Exhaust 1.'", () => {
  it("adds 3 Oomph and 3 Scramble to the pool while held, per copy", () => {
    const state = playing({
      Red: player({ hand: [card("Electric Surge Suit")] }),
      Gray: player({ hand: [card("Electric Surge Suit")] }),
    });
    expect(statPool(state)).toEqual({ oomph: 6, scramble: 6 });
    const one = { ...state, Gray: { ...state.Gray, hand: [] } };
    expect(statPool(one)).toEqual({ oomph: 3, scramble: 3 });
  });

  it("stacks with a Rust and a Panic in the other hand", () => {
    const state = playing({
      Red: player({ hand: [card("Electric Surge Suit")] }),
      Gray: player({ hand: [card("Rust"), card("Panic")] }),
    });
    expect(statPool(state)).toEqual({ oomph: 2, scramble: 0 });
  });

  it("stops once it leaves the hand", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Electric Surge Suit")] }),
    });
    expect(statPool(state)).toEqual({ oomph: 3, scramble: 3 });
    const { state: next } = must(state, free("Red", handCard(state, "Red", "Electric Surge Suit").id));
    expect(statPool(next)).toEqual({ oomph: 0, scramble: 0 });
  });

  it("Exhausts 1 at the holder's Turn Start, before the rooms are revealed", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 6), hand: [card("Electric Surge Suit")] }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const { state: next, events } = exhaustFromDeck(must(state, { type: "FLIP_ROOM" }));
    expect(next.Red.exhaust).toHaveLength(1);
    const types = eventTypes(events);
    expect(types.indexOf("CARD_EXHAUSTED")).toBeLessThan(types.indexOf("ROOM_FLIPPED"));
    const exhausted = events.find((e) => e.type === "CARD_EXHAUSTED");
    expect(exhausted?.source).toBe("Electric Surge Suit");
  });
});

describe("My Head Is Quantum Spinning — 'While this is in your hand, whenever your partner draws during Play, Exhaust 1'", () => {
  it("does not fire for Turn Start's own automatic draws", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({
        deck: pile("Shove", 6),
        hand: [card("My Head Is Quantum Spinning"), ...pile("Shove", 3)],
      }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Gray.hand).toHaveLength(5);
    expect(next.Red.deck).toHaveLength(5);
    expect(eventTypes(events)).not.toContain("CARD_EXHAUSTED");
  });

  it("Exhausts 1 when the partner draws during Play", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("My Head Is Quantum Spinning")] }),
      Gray: player({
        deck: pile("Duck Under", 3),
        hand: [card("Synergy Link"), card("Duck Under")],
      }),
    });
    const link = handCard(state, "Gray", "Synergy Link");
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: link.id,
      payWith: [handCard(state, "Gray", "Duck Under").id],
    });
    const { state: next, events } = exhaustFromDeck(must(asked.state, drawing("Gray", 1)));
    expect(next.Gray.hand).toHaveLength(1);
    expect(next.Red.deck).toHaveLength(3);
    expect(eventTypes(events)).toContain("CARD_EXHAUSTED");
  });

  it("does not fire for its own holder's draw", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("My Head Is Quantum Spinning")] }),
      Gray: player({ deck: pile("Duck Under", 3), hand: [card("Emergency Breaker"), standIn(OOMPH_3)] }),
    });
    const { state: next, events } = must(state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: handCard(state, "Gray", "Emergency Breaker").id,
      payWith: [handCard(state, "Gray", standInName(OOMPH_3)).id],
    });
    expect(next.Red.hand).toHaveLength(2);
    expect(next.Red.deck).toHaveLength(3);
    expect(eventTypes(events)).not.toContain("CARD_EXHAUSTED");
  });
});

describe("Corrosive Acid — 'If this is in your hand at Turn Start, Exhaust 1. Play: Exhaust 1 card from the top of your deck. Scrap this card.'", () => {
  it("Exhausts 1 at Turn Start, step 1, before the last room is entered", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: pile("Shove", 6), hand: [card("Corrosive Acid")] }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const { state: next, events } = exhaustFromDeck(must(state, { type: "FLIP_ROOM" }));
    expect(next.Red.hand).toHaveLength(5);
    expect(next.Red.deck).toHaveLength(1);
    expect(next.Red.exhaust).toHaveLength(1);
    const types = eventTypes(events);
    expect(types.indexOf("CARD_EXHAUSTED")).toBeGreaterThanOrEqual(0);
    expect(types.indexOf("CARD_EXHAUSTED")).toBeLessThan(types.indexOf("ROOM_FLIPPED"));
    const exhausted = events.find((e) => e.type === "CARD_EXHAUSTED");
    expect(exhausted?.source).toBe("Corrosive Acid");
  });

  it("waits for the Exhaust choice before the rooms are revealed, then goes on as normal", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile"), room("Dark Room"), room("Ventilation Shaft")],
      Red: player({ deck: pile("Shove", 6), hand: [card("Corrosive Acid")] }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const asked = must(state, { type: "FLIP_ROOM" });
    expect(asked.state.pending?.kind).toBe("ChooseExhaust");
    expect(eventTypes(asked.events)).not.toContain("ROOMS_REVEALED");
    expect(asked.state.Red.hand).toHaveLength(1);

    const answered = must(asked.state, { type: "EXHAUST_CARD", cardId: null });
    const types = eventTypes(answered.events);
    expect(types.indexOf("CARD_EXHAUSTED")).toBeLessThan(types.indexOf("ROOMS_REVEALED"));
    const chooseRoom = answered.state.pending;
    if (chooseRoom?.kind !== "ChooseRoom") throw new Error("expected a room choice");
    const [first, ...others] = chooseRoom.options;
    if (!first) throw new Error("rig");
    const entered = must(answered.state, {
      type: "CHOOSE_ROOM",
      roomId: first.id,
      bottom: others.map((r) => r.id),
    });
    expect(entered.state.phase).toBe("Play");
    expect(entered.state.Red.hand).toHaveLength(5);
    expect(entered.state.Red.exhaust).toHaveLength(1);
  });

  it("does not fire for a copy drawn in this turn's own draw, but does next turn", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      Red: player({ deck: [card("Corrosive Acid"), ...pile("Shove", 8)] }),
      Gray: player({ deck: pile("Duck Under", 8) }),
    });
    const first = must(state, { type: "FLIP_ROOM" });
    expect(first.state.Red.hand.some((c) => c.name === "Corrosive Acid")).toBe(true);
    expect(eventTypes(first.events)).not.toContain("CARD_EXHAUSTED");
    expect(first.state.pending).toBeNull();

    const nextTurn = must(
      {
        ...first.state,
        phase: "Turn Start" as const,
        floorDeck: [room("Security Turnstile")],
        activeRoom: null,
        playZone: [],
      },
      { type: "FLIP_ROOM" },
    );
    expect(nextTurn.state.pending?.kind).toBe("ChooseExhaust");
  });

  it("does not fire this turn for Bad Stuff a Toxic room deals", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Slimy Bio-Hazard Containment")],
      Red: player({ deck: pile("Shove", 8) }),
      Gray: player({ deck: pile("Duck Under", 8) }),
    });
    const first = must(state, { type: "FLIP_ROOM" });
    expect(eventTypes(first.events)).not.toContain("CARD_EXHAUSTED");
    expect(first.state.pending).toBeNull();
  });

  it("is still stopped by Zen Mode in play (EXHAUST_PREVENTED)", () => {
    const state = rig({
      phase: "Turn Start",
      floorDeck: [room("Security Turnstile")],
      playZone: [{ owner: "Red", card: card("Zen Mode") }],
      Red: player({ deck: pile("Shove", 6), hand: [card("Corrosive Acid")] }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const { state: next, events } = must(state, { type: "FLIP_ROOM" });
    expect(eventTypes(events)).toContain("EXHAUST_PREVENTED");
    expect(eventTypes(events)).not.toContain("CARD_EXHAUSTED");
    expect(next.Red.exhaust).toHaveLength(0);
  });

  it("Exhausts the top card of its player's deck when played, and Scraps only itself", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Corrosive Acid"), standIn(OOMPH_3), card("Shove")],
      }),
    });
    const r = ids(state, "Red");
    const top = state.Red.deck[0];
    const { state: next, events } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: r[0] as CardId,
      payWith: [r[2] as CardId],
    });
    expect(next.pending).toBeNull();
    expect(next.Red.deck).toHaveLength(3);
    expect(next.Red.exhaust.map((c) => c.id)).toEqual([top?.id]);
    expect(next.Red.hand.some((c) => c.name === standInName(OOMPH_3))).toBe(true);
    const scrapped = events.filter((e) => e.type === "CARD_SCRAPPED");
    expect(next.scrapyard.map((c) => c.name)).toContain("Corrosive Acid");
    expect(next.scrapyard.some((c) => c.name === standInName(OOMPH_3))).toBe(false);
    expect(scrapped.length).toBeGreaterThanOrEqual(1);
  });

  it("is stopped by Zen Mode when played, Scrapping itself all the same", () => {
    const state = playing({
      playZone: [{ owner: "Red", card: card("Zen Mode") }],
      Red: player({ deck: pile("Shove", 4), hand: [card("Corrosive Acid"), card("Shove")] }),
    });
    const r = ids(state, "Red");
    const { state: next, events } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: r[0] as CardId,
      payWith: [r[1] as CardId],
    });
    expect(eventTypes(events)).toContain("EXHAUST_PREVENTED");
    expect(next.Red.exhaust).toHaveLength(0);
    expect(next.scrapyard.map((c) => c.name)).toContain("Corrosive Acid");
  });
});

describe("System Feedback — 'While this is in your hand, -1 Oomph and -1 Scramble for every played card with Cost 0 (printed cost only). Play: Exhaust 1 card from the top of your deck. Scrap this card.'", () => {
  it("takes 1 Oomph and 1 Scramble off the pool for each Cost-0 card played, from either side", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("System Feedback"), standIn(OOMPH_3), standIn(OOMPH_3)],
      }),
      Gray: player({ deck: pile("Shove", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    const r = ids(state, "Red");
    const g = ids(state, "Gray");
    const one = must(state, free("Red", r[1] as CardId));
    expect(statPool(one.state)).toEqual({ oomph: 2, scramble: 0 });

    const two = must(one.state, free("Gray", g[0] as CardId));
    expect(statPool(two.state)).toEqual({ oomph: 1, scramble: 1 });

    const three = must(two.state, free("Red", r[2] as CardId));
    expect(statPool(three.state)).toEqual({ oomph: 3, scramble: 0 });
  });

  it("counts a Cost-0 card played by Gray while the holder is Red, and the reverse", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Shove", 4), hand: [card("System Feedback"), standIn(SCRAMBLE_3)] }),
    });
    const r = ids(state, "Red");
    const g = ids(state, "Gray");
    const one = must(state, free("Red", r[0] as CardId));
    expect(statPool(one.state)).toEqual({ oomph: 2, scramble: 0 });
    const two = must(one.state, free("Gray", g[1] as CardId));
    expect(statPool(two.state)).toEqual({ oomph: 1, scramble: 1 });
  });

  it("floors the shared pool at zero rather than going negative", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("System Feedback"), standIn(SCRAMBLE_3)] }),
    });
    const r = ids(state, "Red");
    const next = must(state, free("Red", r[1] as CardId));
    expect(statPool(next.state)).toEqual({ oomph: 0, scramble: 2 });
  });

  it("does not count a card that costs more than 0", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("System Feedback"), card("Charge"), card("Shove"), card("Shove")],
      }),
    });
    const r = ids(state, "Red");
    const next = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: r[1] as CardId,
      payWith: [r[2] as CardId, r[3] as CardId],
    });
    expect(statPool(next.state)).toEqual({ oomph: 4, scramble: 0 });
  });

  it("does not count a card played for free that prints a cost above 0", () => {
    const base = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("System Feedback"), card("Charge")] }),
    });
    const state = { ...base, thisTurn: { ...base.thisTurn, freePlays: 1 } };
    const r = ids(state, "Red");
    const next = must(state, free("Red", r[1] as CardId));
    expect(next.state.playZone).toHaveLength(1);
    expect(statPool(next.state)).toEqual({ oomph: 4, scramble: 0 });
  });

  it("stops taking anything once it has left the hand", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("System Feedback"), standIn(OOMPH_3), card("Shove")],
      }),
    });
    const r = ids(state, "Red");
    const held = must(state, free("Red", r[1] as CardId));
    expect(statPool(held.state)).toEqual({ oomph: 2, scramble: 0 });
    const played = must(held.state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: r[0] as CardId,
      payWith: [r[2] as CardId],
    });
    expect(played.state.Red.hand.some((c) => c.name === "System Feedback")).toBe(false);
    expect(statPool(played.state)).toEqual({ oomph: 3, scramble: 0 });
  });

  it("Exhausts the top card of its player's deck when played", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("System Feedback"), card("Shove")] }),
    });
    const r = ids(state, "Red");
    const top = state.Red.deck[0];
    const next = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: r[0] as CardId,
      payWith: [r[1] as CardId],
    });
    expect(next.state.pending).toBeNull();
    expect(next.state.Red.deck).toHaveLength(3);
    expect(next.state.Red.exhaust.map((c) => c.id)).toEqual([top?.id]);
    expect(next.state.scrapyard.map((c) => c.name)).toContain("System Feedback");
  });
});

describe("Stuff pools are ordered piles", () => {
  it("deals Bad Stuff off the top with no reshuffle, so a reorder decides what comes next", () => {
    const state = rig({
      Red: player({ deck: pile("Shove", 4) }),
      pools: { Red: [], Gray: [], goodStuff: [], badStuff: [card("Rust"), card("Panic"), card("Sluggish")] },
    });
    const reordered = [...state.pools.badStuff].reverse();
    const seed = state.seed;
    const next = dealBadStuff({ ...state, pools: { ...state.pools, badStuff: reordered } }, "Red", 1, []);
    expect(next.Red.hand.map((c) => c.id)).toEqual([reordered[0]?.id]);
    expect(next.pools.badStuff.map((c) => c.id)).toEqual(reordered.slice(1).map((c) => c.id));
    // No shuffle happened, so the seed is untouched.
    expect(next.seed).toBe(seed);
  });
});

describe("Bad Stuff — 'Play: Scrap this card.'", () => {
  const playBad = (name: string, extra: ReturnType<typeof card>[], payerCount: number) => {
    const state = playing({
      Red: player({ deck: pile("Shove", 6), hand: [card(name), ...pile("Shove", payerCount), ...extra] }),
    });
    const bad = handCard(state, "Red", name);
    const payWith = state.Red.hand
      .filter((c) => c.name === "Shove")
      .slice(0, costOf(state, "Red", bad))
      .map((c) => c.id);
    return { state, bad, payWith };
  };
  const playIt = (name: string, extra: ReturnType<typeof card>[] = []) => {
    const { state, bad, payWith } = playBad(name, extra, 4);
    const ran = exhaustFromDeck(must(state, { type: "PLAY_CARD", character: "Red", cardId: bad.id, payWith }));
    return { before: state, bad, payWith, ...ran };
  };

  it("counts as a card played, and goes from hand to the Scrapyard without touching the play zone", () => {
    for (const name of [
      "Torn Seal",
      "Sluggish",
      "Rust",
      "Faceful Of Slime",
      "Spore Cloud",
      "My Head Is Quantum Spinning",
      "Panic",
      "Corrosive Acid",
      "System Feedback",
    ]) {
      const { before, bad, state: next, events } = playIt(name);
      expect(next.scrapyard.map((c) => c.id), name).toEqual([bad.id]);
      expect(next.playZone, name).toEqual([]);
      expect(next.Red.hand.map((c) => c.id), name).not.toContain(bad.id);
      expect(playedBy(next, "Red"), name).toBe(playedBy(before, "Red") + 1);
      expect(playedBy(next, "Gray"), name).toBe(0);
      expect(eventTypes(events).filter((t) => t === "CARD_PLAYED"), name).toHaveLength(1);
    }
  });

  it("discards the cards that paid for it", () => {
    const { state, bad, payWith } = playBad("Torn Seal", [], 4);
    const { state: next } = must(state, { type: "PLAY_CARD", character: "Red", cardId: bad.id, payWith });
    expect(next.Red.discard.map((c) => c.id).sort()).toEqual([...payWith].sort());
    expect(next.Red.exhaust).toEqual([]);
  });

  it("Panic Exhausts 2, then is Scrapped", () => {
    const { before, bad, state: next } = playIt("Panic");
    expect(next.Red.deck).toHaveLength(before.Red.deck.length - 2);
    expect(next.scrapyard.map((c) => c.id)).toEqual([bad.id]);
    expect(next.playZone).toEqual([]);
  });

  it("Corrosive Acid Exhausts 1 from the deck, then is Scrapped alone", () => {
    const { before, bad, state: next } = playIt("Corrosive Acid", [standIn(OOMPH_3)]);
    expect(next.Red.deck).toHaveLength(before.Red.deck.length - 1);
    expect(next.scrapyard.map((c) => c.id)).toEqual([bad.id]);
    expect(next.pending).toBeNull();
    expect(next.playZone).toEqual([]);
  });

  it("Corrosive Acid with nothing else in hand is Scrapped", () => {
    const { bad, state: next } = playIt("Corrosive Acid");
    expect(next.pending).toBeNull();
    expect(next.scrapyard.map((c) => c.id)).toEqual([bad.id]);
  });

  /** Play a card by name, paying with the filler in that character's own hand. */
  const pays = (state: GameState, who: Character, name: string) => {
    const played = handCard(state, who, name);
    const payWith = (who === "Red" ? state.Red : state.Gray).hand
      .filter((c) => c.name === "Shove" || c.name === "Duck Under")
      .slice(0, costOf(state, who, played))
      .map((c) => c.id);
    return must(state, { type: "PLAY_CARD", character: who, cardId: played.id, payWith });
  };
  /** A Play phase with filler to pay with beside the named cards. */
  const holding = (red: string[], gray: string[], over: Partial<GameState> = {}) =>
    playing({
      Red: player({ deck: pile("Shove", 6), hand: [...red.map(card), ...pile("Shove", 4)] }),
      Gray: player({ deck: pile("Duck Under", 6), hand: [...gray.map(card), ...pile("Duck Under", 4)] }),
      ...over,
    });

  it.each(["Torn Seal", "Panic"])("%s wakes Set 'Em Up and Covering Fire once it is done", (name) => {
    for (const [owner, listener] of [["Red", "Set 'Em Up"], ["Gray", "Covering Fire"]] as const) {
      const state = holding([name], [], { playZone: [{ owner, card: card(listener) }] });
      const { state: next } = exhaustFromDeck(pays(state, "Red", name));
      const pending = next.pending;
      if (pending?.kind !== "ChooseDraw") throw new Error(`${listener} asked nothing`);
      expect(pending.prompt).toContain(`Red played ${name}`);
      expect(next.scrapyard.map((c) => c.name)).toEqual([name]);
    }
  });

  it("played by Gray makes Fast Follow free and sets off Tag Team", () => {
    const { state } = pays(holding(["Fast Follow", "Tag Team"], ["Torn Seal"]), "Gray", "Torn Seal");
    expect(costOf(state, "Red", handCard(state, "Red", "Fast Follow"))).toBe(0);
    const { events } = pays(state, "Red", "Tag Team");
    expect(events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(2);
  });

  it("played by Red gives Synergy Link its second draw", () => {
    const { state } = pays(holding(["Torn Seal"], ["Synergy Link"]), "Red", "Torn Seal");
    const pending = pays(state, "Gray", "Synergy Link").state.pending;
    if (pending?.kind !== "ChooseDraw") throw new Error("Synergy Link asked nothing");
    expect(Math.max(...pending.options.map((o) => o.count))).toBe(2);
  });

  it("pays Pocket Dynamo's bonus once, whether it is played before or after", () => {
    const start = () => holding(["Pocket Dynamo"], ["Torn Seal", "Rust"]);
    const after = pays(pays(start(), "Gray", "Torn Seal").state, "Red", "Pocket Dynamo").state;
    expect(after.thisTurn.poolBonus).toEqual({ oomph: 1, scramble: 1 });

    const first = pays(start(), "Red", "Pocket Dynamo").state;
    const both = pays(pays(first, "Gray", "Torn Seal").state, "Gray", "Rust").state;
    expect(both.thisTurn.poolBonus).toEqual({ oomph: 1, scramble: 1 });
  });

  it("keeps Catch Your Breath from being the only card Gray played", () => {
    const exhaust = pile("Pick The Lock", 2);
    const base = holding([], ["Catch Your Breath", "Torn Seal"]);
    const state = { ...base, Gray: { ...base.Gray, exhaust } };
    const { state: played } = pays(pays(state, "Gray", "Catch Your Breath").state, "Gray", "Torn Seal");
    const kept = must(played, { type: "END_PLAY" }).state.Gray.deck.map((c) => c.id);
    for (const c of exhaust) expect(kept).not.toContain(c.id);
    // The same turn without the Torn Seal does move them.
    const { state: alone } = pays(state, "Gray", "Catch Your Breath");
    const back = must(alone, { type: "END_PLAY" }).state.Gray.deck.map((c) => c.id);
    for (const c of exhaust) expect(back).toContain(c.id);
  });

  it("is its player's turn to play under Lockstep, and takes no slot under Cap", () => {
    const { state: locked } = pays(holding(["Torn Seal"], [], { activeRoom: room("Puzzle Room") }), "Red", "Torn Seal");
    expect(lockedOut(locked, "Red")).toBe(true);
    expect(lockedOut(locked, "Gray")).toBe(false);

    const capped = holding(["Torn Seal"], [], {
      activeRoom: room("Maintenance"),
      playZone: [
        { owner: "Red", card: standIn(OOMPH_3) },
        { owner: "Gray", card: standIn(SCRAMBLE_3) },
      ],
    });
    expect(capReached(pays(capped, "Red", "Torn Seal").state)).toBe(false);
  });

  it("is forgotten when the next turn starts", () => {
    const { state } = pays(holding(["Torn Seal"], []), "Red", "Torn Seal");
    const { state: next } = play(state, [{ type: "END_PLAY" }, { type: "FLIP_ROOM" }]);
    expect(playedBy(state, "Red")).toBe(1);
    expect(playedBy(next, "Red")).toBe(0);
  });

  it("is paid for free by Overcharged Battery, which is then spent", () => {
    const base = playBad("Torn Seal", [card("Charge"), card("Charge")], 4);
    const armed = { ...base.state, thisTurn: { ...base.state.thisTurn, freePlays: 1 } };
    expect(costOf(armed, "Red", base.bad)).toBe(0);
    const { state: next, events } = must(armed, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: base.bad.id,
      payWith: [],
    });
    expect(next.thisTurn.freePlays).toBe(0);
    expect(next.Red.exhaust).toEqual([]);
    expect(eventTypes(events)).toContain("CARD_PLAYED");
    const charge = handCard(next, "Red", "Charge");
    expect(costOf(next, "Red", charge)).toBe(charge.cost);
  });

  it("is paid 1 fewer by Pivot, which is then spent", () => {
    const base = playBad("Torn Seal", [card("Charge")], 4);
    const armed = {
      ...base.state,
      thisTurn: { ...base.state.thisTurn, playDiscount: { Red: 1, Gray: 0 } },
    };
    expect(costOf(armed, "Red", base.bad)).toBe(base.bad.cost - 1);
    const { state: next } = must(armed, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: base.bad.id,
      payWith: base.payWith.slice(0, base.bad.cost - 1),
    });
    expect(next.thisTurn.playDiscount.Red).toBe(0);
    const charge = handCard(next, "Red", "Charge");
    expect(costOf(next, "Red", charge)).toBe(charge.cost);
  });

  it("is counted by Rhythm & Bruise and In Step, and not by Junk Launcher, which reads the play zone", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 6),
        hand: [card("Torn Seal"), card("Junk Launcher"), card("Rhythm & Bruise"), ...pile("Shove", 8)],
      }),
      Gray: player({ deck: pile("Duck Under", 6), hand: [card("In Step"), card("Rust"), ...pile("Duck Under", 4)] }),
    });
    const seal = handCard(state, "Red", "Torn Seal");
    const shoves = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    let s = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: seal.id,
      payWith: shoves.slice(0, seal.cost),
    }).state;
    s = pays(s, "Gray", "Rust").state;
    const launcher = handCard(s, "Red", "Junk Launcher");
    const rhythm = handCard(s, "Red", "Rhythm & Bruise");
    const inStep = handCard(s, "Gray", "In Step");
    const rest = s.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    s = must(s, { type: "PLAY_CARD", character: "Red", cardId: launcher.id, payWith: rest.slice(0, launcher.cost) }).state;
    const rest2 = s.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    s = must(s, { type: "PLAY_CARD", character: "Red", cardId: rhythm.id, payWith: rest2.slice(0, rhythm.cost) }).state;
    const ducks = s.Gray.hand.filter((c) => c.name === "Duck Under").map((c) => c.id);
    s = must(s, { type: "PLAY_CARD", character: "Gray", cardId: inStep.id, payWith: ducks.slice(0, inStep.cost) }).state;
    expect(playedBy(s, "Red")).toBe(3);
    expect(playedBy(s, "Gray")).toBe(2);
    const zoneCost = s.playZone.reduce((sum, p) => sum + p.card.cost, 0);
    expect(zoneCost).toBe(launcher.cost + rhythm.cost + inStep.cost);
    const stats = (name: string) => {
      const p = s.playZone.find((z) => z.card.name === name);
      if (!p) throw new Error("rig");
      return contributionOf(s, p);
    };
    expect(stats("Junk Launcher").oomph).toBe(zoneCost);
    expect(stats("Rhythm & Bruise").oomph).toBe(rhythm.oomph + 2 * 2);
    expect(stats("In Step").scramble).toBe(2 * 3);
  });

  it("Cleanup discards the whole play zone to the discard pile", () => {
    const state = playing({ Red: player({ deck: pile("Shove", 4), hand: [standIn(OOMPH_3)] }) });
    const oomphCard = handCard(state, "Red", standInName(OOMPH_3));
    const { state: next } = play(state, [free("Red", oomphCard.id), { type: "END_PLAY" }]);
    expect(next.Red.discard.map((c) => c.id)).toContain(oomphCard.id);
    expect(next.playZone).toEqual([]);
  });

  it("Good Stuff played at Cleanup still goes to the discard pile", () => {
    const state = playing({ Red: player({ deck: pile("Shove", 4), hand: [standIn(OOMPH_3)] }) });
    const oomphCard = handCard(state, "Red", standInName(OOMPH_3));
    const { state: next } = play(state, [free("Red", oomphCard.id), { type: "END_PLAY" }]);
    expect(next.Red.discard.map((c) => c.id)).toContain(oomphCard.id);
    expect(next.scrapyard).toHaveLength(0);
  });
});
