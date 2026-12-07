/* One test per entry in Red's registry, beside the behaviour. */

import { beforeEach, describe, expect, it } from "vitest";
import { execute } from "../engine";
import { contributionOf, costOf, statPool } from "../queries";
import {
  card,
  drawing,
  eventTypes,
  exhaustFromDeck,
  free,
  handCard,
  ids,
  must,
  names,
  noDraw,
  pile,
  play,
  player,
  playing,
  resetRig,
  standIn,
  standInPile,
  standInName,
  OOMPH_3,
  SCRAMBLE_3,
} from "../__fixtures__/rig";

import type { Card, CardId, GameState } from "../types";

beforeEach(resetRig);

describe("Reckless Swing — 'Exhaust 1 from the top of your deck'", () => {
  it("takes one off the top of your own deck, into the Exhaust pile", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Reckless Swing"), card("Shove")] }),
    });
    const { state: next } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Reckless Swing").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    expect(next.Red.deck).toHaveLength(3);
    // The Shove paid from hand is discarded; the played card waits in the play zone.
    expect(next.Red.discard).toHaveLength(1);
    expect(next.Red.exhaust).toHaveLength(1);
  });
});

describe("It Pays To Be Reckless — '+2 Scramble and +2 Oomph for every card you exhaust this turn. Exhaust 1 from the top of the deck'", () => {
  it("counts its own Exhaust 1 but not cards paid for costs, which are discarded", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 5),
        hand: [card("Shove"), card("Shove"), card("It Pays To Be Reckless"), card("Charge"), card("Shove"), card("Shove")],
      }),
    });
    const first = cast(state, "Red", "Shove").state;
    const reckless = cast(first, "Red", "It Pays To Be Reckless").state;
    const card1 = reckless.playZone.find((p) => p.card.name === "It Pays To Be Reckless");
    if (!card1) throw new Error("not in play");
    // Only its own Exhaust 1; Shove's payment was discarded.
    expect(contributionOf(reckless, card1)).toEqual({ oomph: 2, scramble: 2 });
    const after = cast(reckless, "Red", "Charge").state;
    // Charge's 2 payments are discarded, so they add nothing.
    expect(contributionOf(after, card1)).toEqual({ oomph: 2, scramble: 2 });
  });
});

describe("Bull Rush — 'Play: If a card was Exhausted from your deck this turn, +3 Oomph'", () => {
  const rushHand = (): GameState =>
    playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Bull Rush"), card("Shove"), card("Overdrive"), card("Shove")],
      }),
    });

  it("adds nothing when nothing came off the deck, even after paying", () => {
    const next = cast(rushHand(), "Red", "Bull Rush").state;
    expect(statPool(next).oomph).toBe(2);
  });

  it("adds 3 Oomph when a card was Exhausted from the deck before it was played", () => {
    const overdriven = cast(rushHand(), "Red", "Overdrive").state;
    const next = cast(overdriven, "Red", "Bull Rush").state;
    expect(statPool(next).oomph - statPool(overdriven).oomph).toBe(5);
  });

  it("is not triggered by a deck Exhaust after it", () => {
    const rushed = cast(rushHand(), "Red", "Bull Rush").state;
    const next = cast(rushed, "Red", "Overdrive").state;
    const overdrive = next.playZone.find((p) => p.card.name === "Overdrive");
    if (!overdrive) throw new Error("not in play");
    expect(statPool(next).oomph).toBe(2 + contributionOf(next, overdrive).oomph);
  });
});

describe("Cross Punch — 'Exhaust 1. If a Scramble card was already played this turn, +4 Oomph'", () => {
  const punchHand = (): GameState =>
    playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Cross Punch"), card("Shove"), card("Shove"), standIn(SCRAMBLE_3)],
      }),
      Gray: player({
        deck: pile("Duck Under", 4),
        hand: [standIn(SCRAMBLE_3), card("In Step"), card("Duck Under"), card("Duck Under")],
      }),
    });

  const punch = (state: GameState) => {
    const hand = state.Red.hand.filter((c) => c.name === "Shove");
    return exhaustFromDeck(
      must(state, {
        type: "PLAY_CARD",
        character: "Red",
        cardId: handCard(state, "Red", "Cross Punch").id,
        payWith: hand.map((c) => c.id),
      }),
    );
  };

  it("has no printed Scramble", () => {
    expect(card("Cross Punch").scramble).toBe(0);
  });

  it("takes one off the top of your own deck, into the Exhaust pile", () => {
    const { state: next } = punch(punchHand());
    expect(next.Red.deck).toHaveLength(3);
    expect(next.Red.exhaust).toHaveLength(1);
  });

  it("adds nothing when no Scramble card was played", () => {
    const { state: next } = punch(punchHand());
    expect(statPool(next).oomph).toBe(4);
  });

  it("adds 4 Oomph after Gray played a card with printed Scramble", () => {
    const state = punchHand();
    const played = play(state, [free("Gray", handCard(state, "Gray", standInName(SCRAMBLE_3)).id)]);
    const { state: next } = punch(played.state);
    expect(statPool(next).oomph).toBe(8);
  });

  it("adds 4 Oomph after Red played a card with printed Scramble", () => {
    const state = punchHand();
    const played = play(state, [free("Red", handCard(state, "Red", standInName(SCRAMBLE_3)).id)]);
    const { state: next } = punch(played.state);
    expect(statPool(next).oomph).toBe(8);
  });

  it("does not count a card whose Scramble is conditional", () => {
    const state = punchHand();
    const played = cast(state, "Gray", "In Step");
    const { state: next } = punch(played.state);
    expect(statPool(next).oomph).toBe(4);
  });

  it("is not triggered by a Scramble card played after it", () => {
    const state = punchHand();
    const { state: afterPunch } = punch(state);
    const played = play(afterPunch, [free("Gray", handCard(afterPunch, "Gray", standInName(SCRAMBLE_3)).id)]);
    expect(statPool(played.state).oomph).toBe(4);
  });
});

describe("Tag Team — 'If Gray played a card this turn, both players may draw 1 card'", () => {
  it("draws nothing while Gray has played nothing", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Tag Team"), card("Shove")] }),
    });
    const hand = ids(state, "Red");
    const { state: next, events } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: hand[0] as CardId,
      payWith: [hand[1] as CardId],
    });
    expect(eventTypes(events)).not.toContain("CARD_DRAWN");
    expect(next.pending).toBeNull();
    expect(next.Red.deck).toHaveLength(4);
  });

  it("draws a card once Gray has played, if you take it", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Tag Team"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    const played = play(state, [free("Gray", ids(state, "Gray")[0] as CardId)]);
    const hand = ids(played.state, "Red");
    const asked = must(played.state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: hand[0] as CardId,
      payWith: [hand[1] as CardId],
    });
    expect(asked.state.pending?.kind).toBe("ChooseDraw");
    expect(eventTypes(asked.events)).not.toContain("CARD_DRAWN");
    const { state: next, events } = must(asked.state, drawing("Red", 1));
    expect(eventTypes(events)).toContain("CARD_DRAWN");
    expect(next.Red.deck).toHaveLength(3);
    // Gray is asked next.
    const pending = next.pending;
    expect(pending?.kind).toBe("ChooseDraw");
    if (pending?.kind !== "ChooseDraw") throw new Error("expected a draw question");
    expect(pending.options[0]?.character).toBe("Gray");
    const { state: done } = must(next, drawing("Gray", 1));
    expect(done.Gray.deck).toHaveLength(3);
    expect(done.pending).toBeNull();
  });

  it("draws nothing if you decline", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Tag Team"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    const played = play(state, [free("Gray", ids(state, "Gray")[0] as CardId)]);
    const asked = cast(played.state, "Red", "Tag Team");
    const { state: grayAsked } = must(asked.state, noDraw);
    const { state: next, events } = must(grayAsked, noDraw);
    expect(eventTypes(events)).not.toContain("CARD_DRAWN");
    expect(next.pending).toBeNull();
    expect(next.Red.deck).toHaveLength(4);
    expect(next.Gray.deck).toHaveLength(4);
  });
});

describe("Fast Follow — 'If Gray played a card this turn, play this card for free'", () => {
  it("costs its printed 1 while Gray has played nothing", () => {
    const state = playing({ Red: player({ deck: pile("Shove", 4), hand: [card("Fast Follow")] }) });
    expect(costOf(state, "Red", handCard(state, "Red", "Fast Follow"))).toBe(1);
  });

  it("costs nothing once Gray has played", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Fast Follow")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    const played = play(state, [free("Gray", handCard(state, "Gray", standInName(SCRAMBLE_3)).id)]);
    expect(costOf(played.state, "Red", handCard(played.state, "Red", "Fast Follow"))).toBe(0);
  });

  it("is free even while Sluggish is held, once Gray has played", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Fast Follow"), card("Sluggish")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    const played = play(state, [free("Gray", handCard(state, "Gray", standInName(SCRAMBLE_3)).id)]);
    expect(costOf(played.state, "Red", handCard(played.state, "Red", "Fast Follow"))).toBe(0);
  });

  it("pays its printed cost plus Sluggish's +1 while Gray has played nothing", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Fast Follow"), card("Sluggish")] }),
    });
    expect(costOf(state, "Red", handCard(state, "Red", "Fast Follow"))).toBe(2);
  });
});

describe("Second Wind — 'Shuffle a card from your Exhaust pile into your deck'", () => {
  it("offers every card in your Exhaust pile, Stuff too", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Second Wind"), card("Shove"), card("Shove")],
        exhaust: [card("Charge"), standIn(OOMPH_3)],
      }),
    });
    const secondWind = handCard(state, "Red", "Second Wind");
    const shoves = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: secondWind.id,
      payWith: shoves,
    });
    const pending = asked.state.pending;
    expect(pending?.kind).toBe("ChooseCards");
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    const offered = pending.options.map((c) => c.name);
    expect(offered).toContain("Charge");
    expect(offered).toContain(standInName(OOMPH_3));

    const chosen = pending.options.find((c) => c.name === "Charge");
    if (!chosen) throw new Error("Charge not offered");
    const { state: next, events } = must(asked.state, {
      type: "CHOOSE_CARDS",
      cardIds: [chosen.id],
    });
    expect(next.Red.deck.some((c) => c.id === chosen.id)).toBe(true);
    expect(next.Red.exhaust.some((c) => c.id === chosen.id)).toBe(false);
    expect(eventTypes(events)).toContain("CARDS_SHUFFLED_IN");
  });
});

describe("Junk Launcher — 'Oomph equal to the total printed cost of all cards in the play zone'", () => {
  it("is just its own cost when nothing else has been played", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Junk Launcher"), card("Shove"), card("Shove")],
      }),
    });
    const launcher = handCard(state, "Red", "Junk Launcher");
    const shoves = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    const { state: next } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: launcher.id,
      payWith: shoves,
    });
    // Junk Launcher costs 2, the payment cards it's discarded do not count.
    expect(statPool(next).oomph).toBe(2);
  });

  it("counts a second card played and paid for later the same turn", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 5),
        hand: [card("Junk Launcher"), card("Shove"), card("Shove"), card("Shove"), card("Shove")],
      }),
    });
    const shoves = state.Red.hand.filter((c) => c.name === "Shove");
    const [payerA, payerB, second, payerC] = shoves;
    if (!payerA || !payerB || !second || !payerC) throw new Error("Red is not holding four Shoves");
    const { state: afterLauncher } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Junk Launcher").id,
      payWith: [payerA.id, payerB.id],
    });
    // Junk Launcher is the only card played so far, costing 2.
    expect(statPool(afterLauncher).oomph).toBe(2);

    const { state: afterSecond } = must(afterLauncher, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: second.id,
      payWith: [payerC.id],
    });
    // Junk Launcher (cost 2) plus the Shove played later the same turn (cost 1): 3.
    const launcherAfter = afterSecond.playZone.find((p) => p.card.name === "Junk Launcher");
    expect(launcherAfter && contributionOf(afterSecond, launcherAfter).oomph).toBe(3);
  });

  it("counts a card Gray plays after Red has played Junk Launcher", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Junk Launcher"), card("Shove"), card("Shove")],
      }),
      Gray: player({
        deck: pile("Duck Under", 4),
        hand: [card("Duck Under"), standIn(SCRAMBLE_3)],
      }),
    });
    const shoves = state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    const { state: afterLauncher } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Junk Launcher").id,
      payWith: shoves,
    });
    // Junk Launcher is the only card in the play zone so far, costing 2.
    expect(statPool(afterLauncher).oomph).toBe(2);

    const { state: afterGray } = must(afterLauncher, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: handCard(afterLauncher, "Gray", "Duck Under").id,
      payWith: [handCard(afterLauncher, "Gray", standInName(SCRAMBLE_3)).id],
    });
    // Duck Under costs 1, and Gray owns it: Junk Launcher's Oomph goes up by 1.
    const launcherAfter = afterGray.playZone.find((p) => p.card.name === "Junk Launcher");
    expect(launcherAfter && contributionOf(afterGray, launcherAfter).oomph).toBe(3);
  });

  it("counts a card played for free at its printed cost", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Junk Launcher"), card("Shove"), card("Shove"), card("Fast Follow")],
      }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    // Gray plays first so Fast Follow's freeIf is satisfied.
    const afterGray = play(state, [free("Gray", handCard(state, "Gray", standInName(SCRAMBLE_3)).id)]);
    const shoves = afterGray.state.Red.hand.filter((c) => c.name === "Shove").map((c) => c.id);
    const afterLauncher = play(afterGray.state, [
      { type: "PLAY_CARD", character: "Red", cardId: handCard(afterGray.state, "Red", "Junk Launcher").id, payWith: shoves },
    ]);
    // Fast Follow is free (its cost is reduced to 0), but its printed cost is 1.
    expect(costOf(afterLauncher.state, "Red", handCard(afterLauncher.state, "Red", "Fast Follow"))).toBe(0);
    const afterFastFollow = play(afterLauncher.state, [
      free("Red", handCard(afterLauncher.state, "Red", "Fast Follow").id),
    ]);
    // a Scramble 3 stand-in (0) + Junk Launcher (2) + Fast Follow's printed cost (1), even though it was free: 3.
    const launcherAfter = afterFastFollow.state.playZone.find((p) => p.card.name === "Junk Launcher");
    expect(launcherAfter && contributionOf(afterFastFollow.state, launcherAfter).oomph).toBe(3);
  });
});

describe("Heavy Pockets — 'Shuffle 1 Stuff from your hand into your deck'", () => {
  it("moves the chosen Stuff out of hand and into the deck", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Heavy Pockets"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Heavy Pockets").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    const pending = asked.state.pending;
    if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
    expect(pending.options.map((c) => c.name)).toEqual([standInName(OOMPH_3)]);
    const oomphCard = pending.options[0];
    if (!oomphCard) throw new Error("oomph 3 stand-in not offered");
    const { state: next } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [oomphCard.id] });
    expect(next.Red.deck).toHaveLength(4);
    expect(next.Red.hand).toEqual([]);
  });
});

/** Play a named card, paying its cost with the first other cards in hand. */
function cast(state: GameState, c: "Red" | "Gray", name: string) {
  const played = handCard(state, c, name);
  const pay = state[c].hand.filter((x) => x.id !== played.id).slice(0, played.cost);
  return exhaustFromDeck(
    must(state, {
      type: "PLAY_CARD",
      character: c,
      cardId: played.id,
      payWith: pay.map((x) => x.id),
    }),
  );
}

function pendingCards(state: GameState) {
  const pending = state.pending;
  if (pending?.kind !== "ChooseCards") throw new Error("expected a card choice");
  return pending;
}

describe("Break Through — 'Scrap 1 card from your hand'", () => {
  it("makes the player pick a card from hand and Scraps it", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Break Through"), card("Shove"), card("Charge"), card("Lean In")],
      }),
    });
    const asked = cast(state, "Red", "Break Through");
    const pending = pendingCards(asked.state);
    expect(pending.optional).toBe(false);
    expect(pending.options).toHaveLength(2);
    const target = pending.options.find((c) => c.name === "Charge") ?? pending.options[0];
    if (!target) throw new Error("no options");
    const { state: next, events } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [target.id] });
    expect(next.scrapyard.map((c) => c.id)).toEqual([target.id]);
    expect(next.Red.hand.some((c) => c.id === target.id)).toBe(false);
    expect(eventTypes(events)).toContain("CARD_SCRAPPED");
  });

  it("asks nothing when the hand is empty", () => {
    const state = playing({ Red: player({ deck: pile("Shove", 3), hand: [card("Break Through"), card("Shove")] }) });
    // The one card left in hand pays the cost, so nothing is left to Scrap.
    const { state: next } = cast(state, "Red", "Break Through");
    expect(next.Red.hand).toHaveLength(0);
    expect(next.pending).toBeNull();
    expect(next.scrapyard).toHaveLength(0);
  });
});

describe("Set 'Em Up — 'Every time you play a card this turn (including this one), Gray may draw a card'", () => {
  const setup = () =>
    playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Shove"), card("Set 'Em Up"), standIn(SCRAMBLE_3), standIn(SCRAMBLE_3)],
      }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [] }),
    });

  it("has no printed stats and adds none", () => {
    const { state } = cast(setup(), "Red", "Set 'Em Up");
    expect(statPool(state)).toMatchObject({ oomph: 0, scramble: 0 });
  });

  it("offers Gray a draw on itself", () => {
    const { state } = cast(setup(), "Red", "Set 'Em Up");
    expect(state.pending).toMatchObject({ kind: "ChooseDraw", options: [{ character: "Gray", count: 1 }] });
    const drawn = must(state, drawing("Gray", 1)).state;
    expect(drawn.Gray.hand).toHaveLength(1);
    expect(drawn.pending).toBeNull();
  });

  it("offers a draw on each later Red play, and Gray can decline each time", () => {
    const first = cast(setup(), "Red", "Set 'Em Up").state;
    const declined = must(first, noDraw).state;
    expect(declined.Gray.hand).toHaveLength(0);
    const second = must(declined, free("Red", handCard(declined, "Red", standInName(SCRAMBLE_3)).id));
    expect(second.state.pending?.kind).toBe("ChooseDraw");
    const taken = must(second.state, drawing("Gray", 1)).state;
    expect(taken.Gray.hand).toHaveLength(1);
    const third = must(taken, free("Red", handCard(taken, "Red", standInName(SCRAMBLE_3)).id));
    expect(third.state.pending?.kind).toBe("ChooseDraw");
  });

  it("does not offer a draw for cards Red played before it", () => {
    const start = setup();
    const before = must(start, free("Red", handCard(start, "Red", standInName(SCRAMBLE_3)).id));
    expect(before.state.pending).toBeNull();
    const { state } = cast(before.state, "Red", "Set 'Em Up");
    expect(state.pending?.kind).toBe("ChooseDraw");
    const after = must(state, noDraw).state;
    expect(after.Gray.hand).toHaveLength(0);
    expect(after.thisTurn.questions).toHaveLength(0);
  });

  it("does not offer a draw for Gray's plays", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Set 'Em Up"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
    });
    const armed = must(cast(state, "Red", "Set 'Em Up").state, noDraw).state;
    const next = must(armed, free("Gray", handCard(armed, "Gray", standInName(SCRAMBLE_3)).id));
    expect(next.state.pending).toBeNull();
  });

  it("stops at the end of the turn", () => {
    const armed = must(cast(setup(), "Red", "Set 'Em Up").state, noDraw).state;
    const ended = exhaustFromDeck(must(armed, { type: "END_PLAY" })).state;
    expect(ended.playZone.some((p) => p.card.name === "Set 'Em Up")).toBe(false);
    expect(ended.thisTurn.questions).toHaveLength(0);
  });
});

describe("Brute Recycle — 'Scrap 1 starter card from your hand or discard pile. If you do, you may draw 1 card'", () => {
  it("offers only starter cards from hand and discard", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Brute Recycle"), card("Shove"), card("Cross Punch")],
        discard: [card("Charge"), standIn(OOMPH_3)],
      }),
    });
    const asked = cast(state, "Red", "Brute Recycle");
    const offered = pendingCards(asked.state).options.map((c) => c.name);
    expect(offered).toEqual(expect.arrayContaining(["Charge"]));
    expect(offered).not.toContain("Cross Punch");
    expect(offered).not.toContain(standInName(OOMPH_3));
  });

  it("Scraps a starter from the discard pile and draws a card", () => {
    const state = playing({
      Red: player({
        deck: pile("Lean In", 3),
        hand: [card("Brute Recycle"), card("Cross Punch")],
        discard: [card("Charge")],
      }),
    });
    const asked = cast(state, "Red", "Brute Recycle");
    const target = pendingCards(asked.state).options[0];
    if (!target) throw new Error("no options");
    expect(target.name).toBe("Charge");
    const scrapped = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [target.id] });
    expect(scrapped.state.pending?.kind).toBe("ChooseDraw");
    const { state: next, events } = must(scrapped.state, drawing("Red", 1));
    expect(next.scrapyard.map((c) => c.id)).toEqual([target.id]);
    expect(next.Red.discard.some((c) => c.id === target.id)).toBe(false);
    expect(eventTypes(events)).toContain("CARD_DRAWN");
  });

  it("Scraps a starter from hand and draws a card", () => {
    const state = playing({
      Red: player({
        deck: pile("Lean In", 3),
        hand: [card("Brute Recycle"), card("Cross Punch"), card("Shove")],
      }),
    });
    const asked = cast(state, "Red", "Brute Recycle");
    const target = pendingCards(asked.state).options[0];
    if (!target) throw new Error("no options");
    const scrapped = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [target.id] });
    const { state: next } = must(scrapped.state, drawing("Red", 1));
    expect(next.scrapyard).toHaveLength(1);
    expect(next.Red.hand.some((c) => c.id === target.id)).toBe(false);
    expect(next.Red.deck).toHaveLength(2);
  });

  it("keeps the Scrap when you decline the draw", () => {
    const state = playing({
      Red: player({
        deck: pile("Lean In", 3),
        hand: [card("Brute Recycle"), card("Cross Punch"), card("Shove")],
      }),
    });
    const asked = cast(state, "Red", "Brute Recycle");
    const target = pendingCards(asked.state).options[0];
    if (!target) throw new Error("no options");
    const scrapped = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [target.id] });
    const { state: next, events } = must(scrapped.state, noDraw);
    expect(next.scrapyard).toHaveLength(1);
    expect(next.Red.deck).toHaveLength(3);
    expect(eventTypes(events)).not.toContain("CARD_DRAWN");
  });

  it("scraps and draws nothing when there is no starter card", () => {
    const state = playing({
      Red: player({
        deck: pile("Lean In", 3),
        hand: [card("Brute Recycle"), card("Cross Punch")],
        discard: [standIn(OOMPH_3)],
      }),
    });
    const { state: next, events } = cast(state, "Red", "Brute Recycle");
    expect(next.pending).toBeNull();
    expect(next.scrapyard).toHaveLength(0);
    expect(eventTypes(events)).not.toContain("CARD_DRAWN");
  });
});

describe("Rhythm & Bruise — 'Oomph equal to 2 times the number of cards Gray has played this turn'", () => {
  const withGrayPlays = (n: number) => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 4),
        hand: [card("Rhythm & Bruise"), card("Shove"), card("Shove")],
      }),
      Gray: player({
        deck: pile("Duck Under", 4),
        hand: standInPile(SCRAMBLE_3, 3),
      }),
    });
    const plays = state.Gray.hand.slice(0, n).map((c) => free("Gray", c.id));
    return play(state, plays).state;
  };

  it("adds 2 Oomph per Gray card in the play zone, recalculated as more arrive", () => {
    const state = withGrayPlays(1);
    const { state: next } = cast(state, "Red", "Rhythm & Bruise");
    const rhythm = next.playZone.find((p) => p.card.name === "Rhythm & Bruise");
    if (!rhythm) throw new Error("not played");
    expect(contributionOf(next, rhythm).oomph).toBe(2);
    const gray = next.Gray.hand[0];
    if (!gray) throw new Error("rig");
    const more = must(next, free("Gray", gray.id));
    expect(contributionOf(more.state, rhythm).oomph).toBe(4);
  });

  it("no longer draws, however many cards Gray has played", () => {
    const { state, events } = cast(withGrayPlays(3), "Red", "Rhythm & Bruise");
    expect(state.pending).toBeNull();
    expect(eventTypes(events)).not.toContain("CARD_DRAWN");
  });

  it("costs 2", () => {
    const state = withGrayPlays(0);
    expect(costOf(state, "Red", handCard(state, "Red", "Rhythm & Bruise"))).toBe(2);
  });

  it("does not draw for cards Gray plays after it", () => {
    const state = withGrayPlays(0);
    const { state: next } = cast(state, "Red", "Rhythm & Bruise");
    const [a, b] = next.Gray.hand;
    if (!a || !b) throw new Error("rig");
    const later = play(next, [free("Gray", a.id), free("Gray", b.id)]);
    expect(later.events.map((e) => e.type)).not.toContain("CARD_DRAWN");
  });
});

describe("Momentum Shift — 'You may draw up to 2 cards, then Exhaust 1 card from your hand'", () => {
  const shift = () =>
    playing({
      Red: player({
        deck: pile("Lean In", 4),
        hand: [card("Momentum Shift"), card("Shove")],
      }),
    });

  it("draws 2, then asks which card in hand to Exhaust", () => {
    const state = shift();
    const paid = handCard(state, "Red", "Shove");
    const asked = cast(state, "Red", "Momentum Shift");
    expect(asked.state.pending?.kind).toBe("ChooseDraw");
    const drawn = must(asked.state, drawing("Red", 2));
    expect(drawn.events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(2);
    const pending = pendingCards(drawn.state);
    expect(pending.options).toHaveLength(2);
    const target = pending.options.find((c) => c.name === "Lean In");
    if (!target) throw new Error("drawn card not offered");
    const { state: next, events } = must(drawn.state, { type: "CHOOSE_CARDS", cardIds: [target.id] });
    // The Shove that paid for Momentum Shift was discarded, not Exhausted.
    expect(next.Red.exhaust.map((c) => c.id)).toEqual([target.id]);
    expect(next.Red.discard.map((c) => c.id)).toContain(paid.id);
    expect(next.Red.hand.some((c) => c.id === target.id)).toBe(false);
    expect(eventTypes(events)).toContain("CARD_EXHAUSTED");
  });

  it("offers 1 or 2, and accepts 0, 1 or 2", () => {
    const asked = cast(shift(), "Red", "Momentum Shift");
    expect(asked.state.pending).toMatchObject({
      kind: "ChooseDraw",
      options: [
        { character: "Red", count: 1 },
        { character: "Red", count: 2 },
      ],
    });
    expect(execute(asked.state, drawing("Red", 3)).ok).toBe(false);
    for (const [command, drawn] of [
      [noDraw, 0],
      [drawing("Red", 1), 1],
      [drawing("Red", 2), 2],
    ] as const) {
      const next = must(asked.state, command);
      expect(next.events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(drawn);
      expect(next.state.Red.hand).toHaveLength(drawn);
    }
  });

  it("still Exhausts 1 from hand when you draw nothing", () => {
    const state = playing({
      Red: player({
        deck: pile("Lean In", 4),
        hand: [card("Momentum Shift"), card("Shove"), standIn(OOMPH_3)],
      }),
    });
    const asked = cast(state, "Red", "Momentum Shift");
    const declined = must(asked.state, noDraw);
    expect(declined.state.Red.deck).toHaveLength(4);
    const pending = pendingCards(declined.state);
    expect(pending.options.map((c) => c.name)).toEqual([standInName(OOMPH_3)]);
    const { state: next } = must(declined.state, { type: "CHOOSE_CARDS", cardIds: [pending.options[0]?.id as CardId] });
    expect(next.Red.hand).toHaveLength(0);
  });
});

describe("Zen Mode — 'While this is in play, you don't exhaust cards'", () => {
  const zen = (red: Card[], gray: Card[] = []) => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Zen Mode"), card("Shove"), ...red] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: gray }),
    });
    return must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Zen Mode").id,
      payWith: [handCard(state, "Red", "Shove").id],
    }).state;
  };

  it("pays its own cost as normal", () => {
    const armed = zen([]);
    expect(names(armed.Red.discard)).toEqual(["Shove"]);
    expect(armed.Red.exhaust).toEqual([]);
  });

  it("still moves Red's payment cards to the discard pile, and logs no EXHAUST_PREVENTED", () => {
    const armed = zen([card("Shove"), card("Shove")]);
    const [played, payer] = armed.Red.hand;
    if (!played || !payer) throw new Error("hand too short");
    const next = must(armed, { type: "PLAY_CARD", character: "Red", cardId: played.id, payWith: [payer.id] });
    expect(next.state.Red.discard.map((c) => c.id)).toContain(payer.id);
    expect(next.state.Red.exhaust).toEqual([]);
    expect(eventTypes(next.events)).not.toContain("EXHAUST_PREVENTED");
    expect(eventTypes(next.events)).toContain("COST_PAID");
  });

  it("still needs the payment cards in hand", () => {
    const armed = zen([card("Shove")]);
    const rejected = execute(armed, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(armed, "Red", "Shove").id,
      payWith: [],
    });
    expect(rejected.ok).toBe(false);
  });

  it("stops a bare Exhaust X off Red's deck", () => {
    const armed = zen([card("Overdrive")]);
    const next = must(armed, free("Red", handCard(armed, "Red", "Overdrive").id));
    expect(next.state.Red.deck).toHaveLength(4);
    expect(next.state.Red.exhaust).toEqual([]);
  });

  it("does not stop an Exhaust of Gray's cards", () => {
    const armed = zen([], [card("Overdrive")]);
    const next = must(armed, free("Gray", handCard(armed, "Gray", "Overdrive").id));
    expect(next.state.Gray.exhaust.length).toBeGreaterThan(0);
    expect(next.state.Gray.deck.length).toBeLessThan(4);
  });
});
