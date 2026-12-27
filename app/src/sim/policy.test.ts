import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { SCRAMBLE_3, card, goodStuffShaft, must, pile, player, resetRig, rig, room, standIn } from "@domain/__fixtures__/rig";
import type { Card, Command, GameState, PlayedCard, Room, Threshold } from "@domain/types";
import { legalCommands } from "./moves";
import { greedyPolicy, randomPolicy } from "./policy";
import { policySeed } from "./rng";
import { simulate } from "./run";

describe("random", () => {
  it("is deterministic: the same seed gives the same command log", () => {
    const a = simulate(11, randomPolicy, CARD_CONTENT);
    const b = simulate(11, randomPolicy, CARD_CONTENT);
    expect(b.commands).toEqual(a.commands);
    expect(b.final).toEqual(a.final);
  });
});

/** A one-challenge, one-threshold room, only its shape overridden. */
function roomWith(threshold: Partial<Threshold>): Room {
  const base = room("The Sentry Drone");
  return {
    ...base,
    challenges: [
      {
        thresholds: [
          {
            requires: { oomph: 4, scramble: 0 },
            outcome: "Clear it.",
            clears: true,
            fleeFree: false,
            ascends: false,
            effects: [],
            ...threshold,
          },
        ],
      },
    ],
  };
}

describe("greedy", () => {
  it("is deterministic: the same seed gives the same command log", () => {
    const a = simulate(5, greedyPolicy, CARD_CONTENT);
    const b = simulate(5, greedyPolicy, CARD_CONTENT);
    expect(b.commands).toEqual(a.commands);
    expect(b.final).toEqual(a.final);
  });

  it("plays the card that clears the room over one that does not", () => {
    resetRig();
    const chargeIn = card("Charge"); // cost 2, oomph 4 — clears a 4-Oomph threshold alone
    const shove = card("Shove"); // cost 1, oomph 2 — does not
    const payerA = card("Shove");
    const payerB = card("Shove");
    const state: GameState = rig({
      phase: "Play",
      activeRoom: roomWith({}),
      Red: player({ hand: [chargeIn, shove, payerA, payerB] }),
    });
    const legal: readonly Command[] = [
      { type: "PLAY_CARD", character: "Red", cardId: chargeIn.id, payWith: [payerA.id, payerB.id] },
      { type: "PLAY_CARD", character: "Red", cardId: shove.id, payWith: [payerA.id] },
      { type: "END_PLAY" },
    ];
    const [chosen] = greedyPolicy.choose(state, legal, policySeed(1));
    expect(chosen).toEqual({
      type: "PLAY_CARD",
      character: "Red",
      cardId: chargeIn.id,
      payWith: [payerA.id, payerB.id],
    });
  });

  it("prefers a play that clears the room without Exhausting over one that also clears but costs an Exhaust", () => {
    resetRig();
    const chargeIn = card("Charge"); // cost 2, oomph 4, no Exhaust
    const recklessSwing = card("Reckless Swing"); // cost 1, oomph 4, Exhaust 1 — clears just as well
    const payerA = card("Shove");
    const payerB = card("Shove");
    const state: GameState = rig({
      phase: "Play",
      activeRoom: roomWith({ requires: { oomph: 4, scramble: 0 } }),
      Red: player({ hand: [chargeIn, recklessSwing, payerA, payerB] }),
    });
    const legal: readonly Command[] = [
      { type: "PLAY_CARD", character: "Red", cardId: chargeIn.id, payWith: [payerA.id, payerB.id] },
      { type: "PLAY_CARD", character: "Red", cardId: recklessSwing.id, payWith: [payerA.id] },
      { type: "END_PLAY" },
    ];
    const [chosen] = greedyPolicy.choose(state, legal, policySeed(1));
    expect(chosen).toEqual({
      type: "PLAY_CARD",
      character: "Red",
      cardId: chargeIn.id,
      payWith: [payerA.id, payerB.id],
    });
  });

  it("stops playing instead of pouring cards into a room nothing in hand can clear this turn", () => {
    resetRig();
    const shove = card("Shove"); // 2 Oomph — the room asks for far more than the whole hand could add up to
    const payer = card("Shove");
    const state: GameState = rig({
      phase: "Play",
      activeRoom: roomWith({ requires: { oomph: 1000, scramble: 0 } }),
      Red: player({ hand: [shove, payer] }),
    });
    const legal: readonly Command[] = [
      { type: "PLAY_CARD", character: "Red", cardId: shove.id, payWith: [payer.id] },
      { type: "END_PLAY" },
    ];
    const [chosen] = greedyPolicy.choose(state, legal, policySeed(1));
    expect(chosen).toEqual({ type: "END_PLAY" });
  });

  it("declines an optional ChooseCards prompt instead of always taking the minimum", () => {
    resetRig();
    const toScrap = card("Shove");
    const other = card("Overdrive");
    const state: GameState = rig({
      phase: "Play",
      pending: {
        kind: "ChooseCards",
        prompt: "Scrap a card from your hand?",
        character: "Red",
        options: [toScrap, other],
        count: 1,
        optional: true,
        source: null,
      },
    });
    const legal: readonly Command[] = [
      { type: "CHOOSE_CARDS", cardIds: [] },
      { type: "CHOOSE_CARDS", cardIds: [toScrap.id] },
      { type: "CHOOSE_CARDS", cardIds: [other.id] },
    ];
    const [chosen] = greedyPolicy.choose(state, legal, policySeed(1));
    expect(chosen).toEqual({ type: "CHOOSE_CARDS", cardIds: [] });
  });

  it("scraps a starter on a Level Up, one of the gained card's cost first, and nothing when no starter is on offer", () => {
    resetRig();
    const cards = [card("Shove"), card("Charge"), card("Overdrive"), card("Fast Follow")];
    const chosenFor = (options: readonly Card[], cost: number) => {
      const taken = { ...card("Tag Team"), cost };
      const state: GameState = rig({
        phase: "Outcome",
        pending: {
          kind: "ChooseCards",
          prompt: "Red Levels Up",
          character: "Red",
          options,
          count: 1,
          optional: true,
          source: null,
          levelUp: { character: "Red", revealed: [taken], taken, queue: [] },
        },
      });
      const [chosen] = greedyPolicy.choose(state, legalCommands(state), policySeed(1));
      const [id] = chosen?.type === "CHOOSE_CARDS" ? chosen.cardIds : [];
      return options.find((c) => c.id === id) ?? null;
    };
    for (const starter of cards.filter((c) => c.starter)) {
      expect(chosenFor(cards, starter.cost)?.cost).toBe(starter.cost);
      expect(chosenFor(cards, starter.cost)?.starter).toBe(true);
    }
    expect(chosenFor(cards.filter((c) => !c.starter), 1)).toBeNull();
  });

  it("takes a room's Scrap offer when a Bad Stuff card is among the options", () => {
    resetRig();
    const rust = card("Rust");
    const other = card("Shove");
    const state: GameState = rig({
      phase: "Play",
      pending: {
        kind: "ChooseCards",
        prompt: "Red may Scrap a card from hand or discard pile?",
        character: "Red",
        options: [other, rust],
        count: 1,
        optional: true,
        source: null,
      },
    });
    const legal: readonly Command[] = [
      { type: "CHOOSE_CARDS", cardIds: [] },
      { type: "CHOOSE_CARDS", cardIds: [other.id] },
      { type: "CHOOSE_CARDS", cardIds: [rust.id] },
    ];
    const [chosen] = greedyPolicy.choose(state, legal, policySeed(1));
    expect(chosen).toEqual({ type: "CHOOSE_CARDS", cardIds: [rust.id] });
  });

  describe("a ChooseDraw", () => {
    const asked = (red: GameState["Red"], count = 1): GameState =>
      rig({
        phase: "Play",
        Red: red,
        pending: {
          kind: "ChooseDraw",
          prompt: "Draw?",
          options: Array.from({ length: count }, (_, i) => ({ character: "Red", count: i + 1 })),
          source: null,
        },
      });
    const choose = (state: GameState) => greedyPolicy.choose(state, legalCommands(state), policySeed(1))[0];

    it("draws when there is a card to draw", () => {
      resetRig();
      expect(choose(asked(player({ deck: pile("Shove", 3) })))).toEqual({
        type: "CHOOSE_DRAW",
        character: "Red",
        count: 1,
      });
    });

    it("draws from the discard pile when the deck is empty", () => {
      resetRig();
      expect(choose(asked(player({ deck: [], discard: pile("Shove", 2) })))).toMatchObject({ count: 1 });
    });

    it("declines when the draw would put it Down", () => {
      resetRig();
      expect(choose(asked(player({ deck: [], discard: [] })))).toEqual({
        type: "CHOOSE_DRAW",
        character: null,
        count: 0,
      });
    });

    it("draws as many of 'up to 2' as the deck and discard can give without going Down", () => {
      resetRig();
      expect(choose(asked(player({ deck: pile("Shove", 5) }), 2))).toMatchObject({ count: 2 });
      expect(choose(asked(player({ deck: pile("Shove", 1) }), 2))).toMatchObject({ count: 1 });
      expect(choose(asked(player({ deck: [], discard: [] }), 2))).toMatchObject({ character: null });
    });
  });

  it("pays with the card worth least: one that adds nothing toward the line", () => {
    resetRig();
    const chargeIn = card("Charge"); // cost 2, oomph 4 — clears a 4-Oomph line alone
    const slime = card("Faceful Of Slime"); // Bad Stuff: cannot pay
    const shove = card("Shove"); // oomph 2 — the next-best Oomph card, worth keeping
    const leanIn = card("Lean In"); // oomph 1, scramble 1 — least Oomph of the three
    const state: GameState = rig({
      phase: "Play",
      activeRoom: roomWith({ requires: { oomph: 4, scramble: 0 } }),
      Red: player({ hand: [chargeIn, slime, shove, leanIn] }),
    });
    const [chosen] = greedyPolicy.choose(state, legalCommands(state), policySeed(1));
    expect(chosen).toEqual({
      type: "PLAY_CARD",
      character: "Red",
      cardId: chargeIn.id,
      payWith: [shove.id, leanIn.id],
    });
  });

  it("does not throw away a free Oomph card as payment when the line still needs it", () => {
    resetRig();
    const chargeIn = card("Charge"); // cost 2, oomph 4
    const overdrive = card("Overdrive"); // cost 0, oomph 2 — printed cost says "cheapest", but it is the card that gets to 6
    const shoveA = card("Shove");
    const shoveB = card("Shove");
    const state: GameState = rig({
      phase: "Play",
      activeRoom: roomWith({ requires: { oomph: 6, scramble: 0 } }),
      Red: player({ hand: [chargeIn, overdrive, shoveA, shoveB] }),
    });
    const [chosen] = greedyPolicy.choose(state, legalCommands(state), policySeed(1));
    expect(chosen).toEqual({
      type: "PLAY_CARD",
      character: "Red",
      cardId: chargeIn.id,
      payWith: [shoveA.id, shoveB.id],
    });
  });

  /** Greedy play from `state` until the Play phase ends, the way `simulate` would drive it. */
  function playOut(state: GameState): { readonly state: GameState; readonly commands: readonly Command[] } {
    let s = state;
    const commands: Command[] = [];
    // Through Outcome's own questions too, such as which Good Stuff to keep.
    while (s.phase === "Play" || s.pending) {
      const [command] = greedyPolicy.choose(s, legalCommands(s), policySeed(1));
      commands.push(command);
      s = must(s, command).state;
    }
    return { state: s, commands };
  }

  it("stacks both hands on one stat of a Stairwell instead of splitting 4 Oomph and 4 Scramble across its two lines", () => {
    resetRig();
    // A Stairwell with only Oomph 8 → Ascend and Scramble 8 → Ascend; no line
    // pays for a 4-and-4 split. Red can reach 8 alone (Charge 4, Overdrive
    // 2, Overdrive 2); Gray tops out at 6.
    const ascend = (oomph: number, scramble: number): Threshold => ({
      requires: { oomph, scramble },
      outcome: "Ascend.",
      clears: true,
      fleeFree: false,
      ascends: true,
      effects: [],
    });
    const stairwell: Room = {
      ...room("The Sentry Drone"),
      challenges: [{ thresholds: [ascend(8, 0)] }, { thresholds: [ascend(0, 8)] }],
    };
    const red = [card("Charge"), card("Overdrive"), card("Overdrive"), card("Shove"), card("Shove")];
    const gray = [card("Pick The Lock"), card("Duck Under"), card("Duck Under"), card("Peek Around Corner"), card("Peek Around Corner")];
    const state: GameState = rig({
      phase: "Play",
      activeRoom: stairwell,
      floorDeck: [room("Security Turnstile")],
      Red: player({ hand: red, deck: pile("Shove", 4) }),
      Gray: player({ hand: gray, deck: pile("Duck Under", 4) }),
    });
    const { state: after, commands } = playOut(state);
    const grayPlays = commands.filter((c) => c.type === "PLAY_CARD" && c.character === "Gray");
    expect(grayPlays).toEqual([]);
    expect(after.floor).toBe(2);
  });

  it("goes for the line that pays out when a line paying nothing is just as reachable", () => {
    resetRig();
    // A Scramble 4 line that pays nothing, beside Oomph 3 and Scramble 5 for
    // Good Stuff each. Gray's Pick The Lock alone meets the first; the second
    // needs Red too, and is worth a card.
    const shaft = goodStuffShaft();
    const bare: Room = {
      ...shaft,
      challenges: [
        {
          thresholds: [
            {
              requires: { oomph: 0, scramble: 4 },
              outcome: "Nothing.",
              clears: true,
              fleeFree: false,
              ascends: false,
              effects: [],
            },
          ],
        },
        ...shaft.challenges,
      ],
    };
    const chargeIn = card("Charge");
    const state: GameState = rig({
      phase: "Play",
      activeRoom: bare,
      floorDeck: [room("Security Turnstile")],
      Red: player({ hand: [chargeIn, card("Shove"), card("Shove")], deck: pile("Shove", 4) }),
      Gray: player({ hand: [card("Pick The Lock"), card("Duck Under"), card("Duck Under"), standIn(SCRAMBLE_3)], deck: pile("Duck Under", 4) }),
    });
    const { state: after, commands } = playOut(state);
    const played = commands.filter((c): c is Extract<Command, { type: "PLAY_CARD" }> => c.type === "PLAY_CARD");
    expect(played.map((c) => c.character).sort()).toEqual(["Gray", "Gray", "Red"]);
    expect(after.Gray.hand.some((c) => c.kind === "good_stuff")).toBe(true);
  });

  it("Clears rather than Flees when the Oomph line is reachable for free", () => {
    resetRig();
    const clean: GameState = rig({
      phase: "Play",
      activeRoom: room("Security Turnstile"),
      Red: player({ hand: [card("Charge"), card("Shove"), card("Shove"), card("Shove"), card("Shove")] }),
      Gray: player({ hand: [card("Peek Around Corner")] }),
    });
    const [first] = greedyPolicy.choose(clean, legalCommands(clean), policySeed(1));
    expect(first.type).toBe("PLAY_CARD");
  });

  it("enters the revealed room with the cheapest Clearing line, the rest to the bottom as shown", () => {
    resetRig();
    const turnstile = room("Security Turnstile"); // Oomph 5 or Scramble 5
    const shaft = room("Ventilation Shaft"); // Oomph 4 and Scramble 4
    const drone = room("The Sentry Drone"); // Oomph 8 or Scramble 8
    const state = must(
      rig({
        phase: "Turn Start",
        floorDeck: [drone, turnstile, shaft],
        Red: player({ deck: pile("Shove", 5) }),
        Gray: player({ deck: pile("Duck Under", 5) }),
      }),
      { type: "FLIP_ROOM" },
    ).state;
    const [chosen] = greedyPolicy.choose(state, legalCommands(state), policySeed(1));
    expect(chosen).toEqual({
      type: "CHOOSE_ROOM",
      roomId: turnstile.id,
      bottom: [drone.id, shaft.id],
    });
  });

  it("clears floor 1 and Ascends on a fixed seed", () => {
    const run = simulate(6, greedyPolicy, CARD_CONTENT);
    expect(run.floor).toBeGreaterThan(1);
  });

  it("ends the Play phase once the room is already Cleared, instead of spending more stamina", () => {
    resetRig();
    const chargeIn = card("Charge");
    const alreadyPlayed = card("Charge");
    const state: GameState = rig({
      phase: "Play",
      activeRoom: roomWith({}),
      playZone: [{ owner: "Red", card: alreadyPlayed }], // 4 Oomph already on the table
      Red: player({ hand: [chargeIn] }),
    });
    const legal: readonly Command[] = [
      { type: "PLAY_CARD", character: "Red", cardId: chargeIn.id, payWith: [] },
      { type: "END_PLAY" },
    ];
    const [chosen] = greedyPolicy.choose(state, legal, policySeed(1));
    expect(chosen).toEqual({ type: "END_PLAY" });
  });

  it("takes the reward that fits best when card rewards are revealed", () => {
    resetRig();
    const weak = card("Shove"); // Oomph 2
    const best = card("Fast Follow"); // Oomph 3
    const state: GameState = rig({
      phase: "Play",
      Red: player({ deck: pile("Duck Under", 6) }), // all Scramble: Red is weak on Oomph
      pending: { kind: "TakeReward", prompt: "Take one?", character: "Red", cards: [weak, best], queue: [], source: null },
    });
    const legal: readonly Command[] = [
      { type: "TAKE_REWARD", cardId: weak.id },
      { type: "TAKE_REWARD", cardId: best.id },
      { type: "TAKE_REWARD", cardId: null },
    ];
    const [chosen] = greedyPolicy.choose(state, legal, policySeed(1));
    expect(chosen).toEqual({ type: "TAKE_REWARD", cardId: best.id });
  });

  /** A TakeReward prompt for Red over `cards`, Red's deck being `deck`. */
  function rewardChoice(deck: ReturnType<typeof pile>, cards: readonly Card[], playZone: GameState["playZone"] = []) {
    const state: GameState = rig({
      phase: "Play",
      Red: player({ deck }),
      playZone,
      pending: { kind: "TakeReward", prompt: "Take one?", character: "Red", cards, queue: [], source: null },
    });
    const legal: readonly Command[] = [
      ...cards.map((c): Command => ({ type: "TAKE_REWARD", cardId: c.id })),
      { type: "TAKE_REWARD", cardId: null },
    ];
    return greedyPolicy.choose(state, legal, policySeed(1))[0];
  }

  it("takes the cheaper of two rewards that are otherwise equal", () => {
    resetRig();
    // The dearer card is made first, so it wins the id tie-break if cost is ignored.
    const dear: Card = { ...card("Shove"), cost: 2 };
    const cheap = card("Shove");
    expect(rewardChoice(pile("Shove", 6), [dear, cheap])).toEqual({ type: "TAKE_REWARD", cardId: cheap.id });
  });

  it("scores a conditional-stat reward by what it contributes", () => {
    resetRig();
    const setEmUp = card("Rhythm & Bruise"); // Oomph 0 + 2 per card Gray has played
    const shove = card("Shove");
    const gray = (): PlayedCard => ({ owner: "Gray", card: card("Shove") });
    const deck = pile("Shove", 6); // Red is weak on Scramble
    expect(rewardChoice(deck, [shove, setEmUp])).toEqual({ type: "TAKE_REWARD", cardId: shove.id });
    expect(rewardChoice(deck, [shove, setEmUp], [gray(), gray(), gray()])).toEqual({
      type: "TAKE_REWARD",
      cardId: setEmUp.id,
    });
  });

  it("takes nothing when every card offered scores below the deck's average", () => {
    resetRig();
    const offered = [card("Shove"), card("Shove")];
    expect(rewardChoice(pile("Charge", 6), offered)).toEqual({ type: "TAKE_REWARD", cardId: null });
  });
});
