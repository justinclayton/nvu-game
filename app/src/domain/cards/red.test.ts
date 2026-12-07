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
  room,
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

describe("Tag Team — 'If Gray played a card this turn, both players draw 1 card'", () => {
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

  it("has both players draw 1 once Gray has played, with no question", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Tag Team"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    const played = play(state, [free("Gray", ids(state, "Gray")[0] as CardId)]);
    const { state: next, events } = cast(played.state, "Red", "Tag Team");
    expect(events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(2);
    expect(next.pending).toBeNull();
    expect(next.Red.deck).toHaveLength(3);
    expect(next.Gray.deck).toHaveLength(3);
  });

  it("skips a Down player", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 4), hand: [card("Tag Team"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 4), hand: [standIn(SCRAMBLE_3)] }),
    });
    const played = play(state, [free("Gray", ids(state, "Gray")[0] as CardId)]);
    const downed = { ...played.state, Gray: { ...played.state.Gray, down: true } };
    const { state: next } = cast(downed, "Red", "Tag Team");
    expect(next.Red.deck).toHaveLength(3);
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

describe("Heavy Pockets — 'Put 1 card from your hand on the bottom of your deck'", () => {
  it("offers every card in hand and puts the chosen one on the bottom of the deck", () => {
    const state = playing({
      Red: player({
        deck: pile("Shove", 3),
        hand: [card("Heavy Pockets"), card("Shove"), card("Charge"), standIn(OOMPH_3)],
      }),
    });
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Heavy Pockets").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    const pending = pendingCards(asked.state);
    expect(pending.options.map((c) => c.name).sort()).toEqual(["Charge", standInName(OOMPH_3)].sort());
    const chosen = pending.options.find((c) => c.name === "Charge");
    if (!chosen) throw new Error("Charge not offered");
    const { state: next } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [chosen.id] });
    expect(next.Red.deck).toHaveLength(4);
    expect(next.Red.deck[3]?.id).toBe(chosen.id);
    expect(next.Red.deck.slice(0, 3).map((c) => c.name)).toEqual(["Shove", "Shove", "Shove"]);
    expect(next.Red.hand.map((c) => c.name)).toEqual([standInName(OOMPH_3)]);
  });

  it("asks nothing when the hand is empty", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 3), hand: [card("Heavy Pockets"), card("Shove")] }),
    });
    const { state: next } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(state, "Red", "Heavy Pockets").id,
      payWith: [handCard(state, "Red", "Shove").id],
    });
    expect(next.pending?.kind).not.toBe("ChooseCards");
    expect(next.Red.deck).toHaveLength(3);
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

describe("Brute Recycle — 'Reveal 2 cards from the top of your deck. Choose one to scrap and put the other into your hand'", () => {
  const recycle = (deck: readonly Card[], discard: readonly Card[] = [], corrosive = false) => {
    const state = playing({
      Red: player({ deck, hand: [card("Brute Recycle"), card("Cross Punch")], discard }),
    });
    return cast(corrosive ? { ...state, activeRoom: room("Bubbly Slime Monster") } : state, "Red", "Brute Recycle");
  };

  it("reveals the top 2, Scraps the chosen one and puts the other in hand", () => {
    const deck = [card("Charge"), card("Shove"), card("Lean In")];
    const asked = recycle(deck);
    expect(eventTypes(asked.events)).toContain("CARDS_PEEKED");
    expect(pendingCards(asked.state).options.map((c) => c.id)).toEqual([deck[0]?.id, deck[1]?.id]);
    const second = deck[1];
    if (!second) throw new Error("no second card");
    const { state: next } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [second.id] });
    expect(next.scrapyard.map((c) => c.id)).toEqual([deck[1]?.id]);
    expect(next.Red.hand.map((c) => c.id)).toContain(deck[0]?.id);
    expect(next.Red.deck.map((c) => c.id)).toEqual([deck[2]?.id]);
    expect(next.pending).toBeNull();
  });

  it("shuffles the discard pile in when the deck is short, then reveals 2", () => {
    const deck = [card("Charge")];
    const asked = recycle(deck, [card("Shove"), card("Lean In")]);
    expect(eventTypes(asked.events)).toContain("DISCARD_RESHUFFLED");
    const offered = pendingCards(asked.state).options;
    expect(offered).toHaveLength(2);
    expect(offered[0]?.id).toBe(deck[0]?.id);
    expect(asked.state.Red.discard).toHaveLength(0);
  });

  it("reveals the one card there is and Scraps it, putting nothing in hand", () => {
    const only = card("Charge");
    const asked = recycle([only], [], true);
    expect(eventTypes(asked.events)).not.toContain("DISCARD_RESHUFFLED");
    expect(pendingCards(asked.state).options.map((c) => c.id)).toEqual([only.id]);
    const { state: next } = must(asked.state, { type: "CHOOSE_CARDS", cardIds: [only.id] });
    expect(next.scrapyard.map((c) => c.id)).toContain(only.id);
    expect(next.Red.hand).toHaveLength(0);
    expect(next.Red.deck).toHaveLength(0);
  });

  it("does nothing when the deck and discard pile are both empty", () => {
    const { state: next, events } = recycle([], [], true);
    expect(next.pending).toBeNull();
    expect(eventTypes(events)).not.toContain("CARDS_PEEKED");
    expect(next.Red.hand).toHaveLength(0);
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

describe("Momentum Shift — 'Draw 2 cards, then Exhaust 1 card from your hand'", () => {
  const shift = () =>
    playing({
      Red: player({
        deck: pile("Lean In", 4),
        hand: [card("Momentum Shift"), card("Shove")],
      }),
    });

  it("draws 2 with no question, then asks which card in hand to Exhaust", () => {
    const state = shift();
    const paid = handCard(state, "Red", "Shove");
    const drawn = cast(state, "Red", "Momentum Shift");
    expect(drawn.events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(2);
    expect(drawn.state.pending?.kind).toBe("ChooseCards");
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

  it("stops Momentum Shift's Exhaust: Red draws 2 and nothing is asked", () => {
    const armed = zen([card("Momentum Shift"), card("Shove")]);
    const next = must(armed, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: handCard(armed, "Red", "Momentum Shift").id,
      payWith: [handCard(armed, "Red", "Shove").id],
    });
    expect(next.events.filter((e) => e.type === "CARD_DRAWN")).toHaveLength(2);
    expect(next.state.pending).toBeNull();
    expect(next.state.Red.exhaust).toEqual([]);
    expect(eventTypes(next.events)).toContain("EXHAUST_PREVENTED");
  });

  it("stops Draining: Red's played cards are discarded at Cleanup, Gray's are Exhausted", () => {
    const armed = { ...zen([standIn(OOMPH_3)], [standIn(SCRAMBLE_3)]), activeRoom: room("Vacuum Chamber") };
    const next = play(armed, [
      free("Red", handCard(armed, "Red", standInName(OOMPH_3)).id),
      free("Gray", handCard(armed, "Gray", standInName(SCRAMBLE_3)).id),
      { type: "END_PLAY" },
    ]).state;
    expect(names(next.Red.discard)).toEqual(expect.arrayContaining(["Zen Mode", standInName(OOMPH_3)]));
    expect(next.Red.exhaust).toEqual([]);
    expect(names(next.Gray.exhaust)).toContain(standInName(SCRAMBLE_3));
  });

  it("does not stop an Exhaust of Gray's cards", () => {
    const armed = zen([], [card("Overdrive")]);
    const next = must(armed, free("Gray", handCard(armed, "Gray", "Overdrive").id));
    expect(next.state.Gray.exhaust.length).toBeGreaterThan(0);
    expect(next.state.Gray.deck.length).toBeLessThan(4);
  });
});
