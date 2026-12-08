/* The simplified playthrough option: the engine picks an order from the seed
 * instead of asking for one. */

import { beforeEach, describe, expect, it } from "vitest";
import { execute } from "./engine";
import { createInitialState } from "./setup";
import {
  card,
  exhaustFromDeck,
  free,
  FULL_CONTENT,
  goodStuffShaft,
  handCard,
  ids,
  must,
  pile,
  play,
  player,
  playing,
  resetRig,
  rig,
  room,
  standIn,
  standInPile,
  OOMPH_3,
  SCRAMBLE_3,
} from "./__fixtures__/rig";
import type { Card, CardId, Challenge, GameState, Room, Threshold } from "./types";

beforeEach(resetRig);

const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);
const idsOf = (items: readonly { readonly id: string }[]) => items.map((x) => x.id);
const sorted = (items: readonly { readonly id: string }[]) => idsOf(items).sort();

/** Every distinct result of `run` over a spread of seeds. */
const outcomesOver = (run: (seed: number) => string): Set<string> => new Set(SEEDS.map(run));

describe("the option itself", () => {
  it("is on for a new game unless setup says otherwise", () => {
    expect(createInitialState(1, FULL_CONTENT)[0].simplified).toBe(true);
    expect(createInitialState(1, FULL_CONTENT, { simplified: false })[0].simplified).toBe(false);
  });
});

describe("returned cards go back in a random order", () => {
  const flipped = (seed: number) => {
    const rooms = [room("Security Turnstile"), room("Ventilation Shaft"), room("The Sentry Drone")];
    const under = room("Security Turnstile");
    const state = rig({
      seed,
      simplified: true,
      phase: "Turn Start",
      floorDeck: [...rooms, under],
      Red: player({ deck: pile("Shove", 5) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
    });
    return { rooms, under, revealed: must(state, { type: "FLIP_ROOM" }).state };
  };

  it("the rooms not entered go to the bottom of the floor deck without an order being named", () => {
    const orders = outcomesOver((seed) => {
      const { rooms, under, revealed } = flipped(seed);
      const [a, b, c] = rooms as [Room, Room, Room];
      const { state: next } = must(revealed, { type: "CHOOSE_ROOM", roomId: b.id, bottom: [] });
      expect(next.activeRoom?.id).toBe(b.id);
      expect(next.floorDeck[0]?.id).toBe(under.id);
      expect(sorted(next.floorDeck.slice(1))).toEqual(sorted([a, c]));
      return next.floorDeck[1]?.id === a.id ? "a first" : "c first";
    });
    expect(orders.size).toBe(2);
  });

  it("refuses a room choice that names an order", () => {
    const { rooms, revealed } = flipped(1);
    const [a, b, c] = rooms as [Room, Room, Room];
    expect(execute(revealed, { type: "CHOOSE_ROOM", roomId: b.id, bottom: [a.id, c.id] }).ok).toBe(false);
  });

  it("the Level Up cards not taken go to the bottom of the reward pool without a question", () => {
    const rewards = [card("Fast Follow"), card("Tag Team"), card("Bull Rush"), card("Second Wind")];
    const state = rig({
      simplified: true,
      activeRoom: room("Maintenance"),
      Red: player({ deck: pile("Shove", 5), hand: [card("Charge"), card("Shove"), card("Shove"), standIn(OOMPH_3)] }),
      Gray: player({ deck: pile("Duck Under", 5) }),
      pools: { Red: rewards, Gray: [], goodStuff: [], badStuff: [] },
    });
    const r = ids(state, "Red");
    const { state: asked } = play(state, [
      { type: "PLAY_CARD", character: "Red", cardId: r[0] as CardId, payWith: [r[1] as CardId, r[2] as CardId] },
      free("Red", r[3] as CardId),
      { type: "END_PLAY" },
    ]);
    const { state: next } = must(asked, { type: "TAKE_REWARD", cardId: null });
    expect(next.pending?.kind).not.toBe("OrderCards");
    expect(next.pools.Red[0]?.id).toBe(rewards[3]?.id);
    expect(sorted(next.pools.Red.slice(1))).toEqual(sorted(rewards.slice(0, 3)));
  });

  it("the Good Stuff not kept goes to the bottom of the pool without a question", () => {
    const pool = [card("Stim Pack"), standIn(OOMPH_3), standIn(SCRAMBLE_3), card("Riot Shield")];
    const turnstile = room("Security Turnstile");
    const state = rig({
      simplified: true,
      activeRoom: {
        ...turnstile,
        challenges: turnstile.challenges.map((challenge) => ({
          thresholds: challenge.thresholds.map((t) =>
            t.requires.oomph > 0
              ? { ...t, outcome: "Red gets Good Stuff.", effects: [{ type: "TakeGoodStuff", who: "Red", count: 1 } as const] }
              : t,
          ),
        })),
      },
      Red: player({ deck: pile("Shove", 5), hand: standInPile(OOMPH_3, 2) }),
      Gray: player({ deck: pile("Duck Under", 5) }),
      pools: { Red: [], Gray: [], goodStuff: pool, badStuff: [] },
    });
    const r = ids(state, "Red");
    const { state: asked } = play(state, [free("Red", r[0] as CardId), free("Red", r[1] as CardId), { type: "END_PLAY" }]);
    expect(asked.pending?.kind).toBe("ChooseGoodStuff");
    const { state: next } = must(asked, { type: "CHOOSE_CARDS", cardIds: [] });
    expect(next.pending).toBeNull();
    expect(next.pools.goodStuff[0]?.id).toBe(pool[3]?.id);
    expect(sorted(next.pools.goodStuff.slice(1))).toEqual(sorted(pool.slice(0, 3)));
  });

  it.each(["Gray deck", "Floor deck"] as const)("Peek puts cards on the bottom and back on top of the %s without a question", (name) => {
    const state = playing({
      simplified: true,
      floorDeck: [room("Security Turnstile"), room("Ventilation Shaft"), room("The Sentry Drone"), room("Maintenance")],
      Gray: player({ deck: pile("Duck Under", 4), hand: [card("Hack the Doors"), card("Duck Under")] }),
    });
    const asked = must(state, {
      type: "PLAY_CARD",
      character: "Gray",
      cardId: handCard(state, "Gray", "Hack the Doors").id,
      payWith: [handCard(state, "Gray", "Duck Under").id],
    });
    const looked = must(asked.state, { type: "CHOOSE_PILE", pile: name });
    const pileNow = (s: GameState) => (name === "Gray deck" ? s.Gray.deck : s.floorDeck);
    const [a, b, c, rest] = pileNow(looked.state) as [Card, Card, Card, Card];

    const allDown = must(looked.state, { type: "CHOOSE_CARDS", cardIds: [a.id, b.id, c.id] });
    expect(allDown.state.pending).toBeNull();
    expect(pileNow(allDown.state)[0]?.id).toBe(rest.id);
    expect(sorted(pileNow(allDown.state).slice(1))).toEqual(sorted([a, b, c]));

    const allStay = must(looked.state, { type: "CHOOSE_CARDS", cardIds: [] });
    expect(allStay.state.pending).toBeNull();
    expect(pileNow(allStay.state)[3]?.id).toBe(rest.id);
    expect(sorted(pileNow(allStay.state).slice(0, 3))).toEqual(sorted([a, b, c]));
  });

  it("Catch Your Breath's cards go to the bottom of the deck in a random order", () => {
    const orders = outcomesOver((seed) => {
      const exhaust = [card("Duck Under"), card("Shove"), card("Charge")];
      const state = playing({
        seed,
        simplified: true,
        activeRoom: room("Security Turnstile"),
        Gray: player({ deck: pile("Duck Under", 10), hand: [card("Catch Your Breath")], exhaust }),
      });
      const { state: next } = play(state, [
        free("Gray", handCard(state, "Gray", "Catch Your Breath").id),
        { type: "END_PLAY" },
      ]);
      const moved = [...next.Gray.deck, ...next.Gray.hand, ...next.Gray.discard, ...next.Gray.exhaust].filter((x) =>
        exhaust.some((e) => e.id === x.id),
      );
      expect(sorted(moved)).toEqual(sorted(exhaust));
      return moved.map((x) => exhaust.findIndex((e) => e.id === x.id)).join("");
    });
    expect(orders.size).toBeGreaterThan(1);
  });

  it("Peek's put-back order varies with the seed", () => {
    const orders = outcomesOver((seed) => {
      const state = playing({
        seed,
        simplified: true,
        Gray: player({ deck: pile("Duck Under", 4), hand: [card("Hack the Doors"), card("Duck Under")] }),
      });
      const asked = must(state, {
        type: "PLAY_CARD",
        character: "Gray",
        cardId: handCard(state, "Gray", "Hack the Doors").id,
        payWith: [handCard(state, "Gray", "Duck Under").id],
      });
      const looked = must(asked.state, { type: "CHOOSE_PILE", pile: "Gray deck" });
      const top = looked.state.Gray.deck.slice(0, 3);
      const done = must(looked.state, { type: "CHOOSE_CARDS", cardIds: [] });
      return done.state.Gray.deck.slice(0, 3).map((x) => top.findIndex((t) => t.id === x.id)).join("");
    });
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe("simultaneous effects resolve in a random order", () => {
  const line = (scramble: number, outcome: string, effects: Threshold["effects"]): Challenge => ({
    thresholds: [{ requires: { oomph: 0, scramble }, outcome, clears: true, fleeFree: false, ascends: false, effects }],
  });

  it("two met challenges resolve without the team being asked which is next", () => {
    const firsts = outcomesOver((seed) => {
      const state = rig({
        seed,
        simplified: true,
        activeRoom: {
          ...room("Security Turnstile"),
          keywords: [],
          challenges: [
            line(1, "Red gets Good Stuff.", [{ type: "TakeGoodStuff", who: "Red", count: 1 }]),
            line(2, "Red Levels Up.", [{ type: "LevelUp", who: "Red" }]),
          ],
        },
        Red: player({ deck: pile("Shove", 5) }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
      });
      const { state: next } = play(state, [free("Gray", ids(state, "Gray")[0] as CardId), { type: "END_PLAY" }]);
      expect(["ChooseGoodStuff", "TakeReward"]).toContain(next.pending?.kind);
      return next.pending?.kind ?? "none";
    });
    expect(firsts.size).toBe(2);
  });

  it("two held cards' lines fire without the team being asked which is next", () => {
    const firsts = outcomesOver((seed) => {
      const slime = card("Faceful Of Slime");
      const cloud = card("Spore Cloud");
      const state = playing({
        seed,
        simplified: true,
        activeRoom: room("Security Turnstile"),
        Red: player({ deck: pile("Shove", 3), hand: [slime, card("Shove")] }),
        Gray: player({ deck: pile("Duck Under", 3), hand: [cloud, ...pile("Duck Under", 3)] }),
      });
      const { state: next } = exhaustFromDeck(must(state, { type: "END_PLAY" }));
      const pending = next.pending;
      if (pending?.kind !== "ChooseCards") throw new Error("expected Spore Cloud's question");
      expect(pending.heldOrder).toBeUndefined();
      expect(pending.character).toBe("Gray");
      return next.Red.deck[0]?.id === slime.id ? "slime first" : "cloud first";
    });
    expect(firsts.size).toBe(2);
  });

  it("when both players Level Up, who reveals and takes first is random", () => {
    const firsts = outcomesOver((seed) => {
      const state = rig({
        seed,
        simplified: true,
        activeRoom: {
          ...room("Security Turnstile"),
          keywords: [],
          challenges: [line(1, "Both players Level Up.", [{ type: "LevelUp", who: "both" }])],
        },
        Red: player({ deck: pile("Shove", 5) }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
      });
      const { state: next } = play(state, [free("Gray", ids(state, "Gray")[0] as CardId), { type: "END_PLAY" }]);
      if (next.pending?.kind !== "TakeReward") throw new Error("expected a Level Up reveal");
      return next.pending.character;
    });
    expect(firsts).toEqual(new Set(["Red", "Gray"]));
  });

  it("when both players get Bad Stuff, who takes the top card is random", () => {
    const firsts = outcomesOver((seed) => {
      const state = rig({
        seed,
        simplified: true,
        activeRoom: {
          ...room("Security Turnstile"),
          keywords: [],
          challenges: [line(1, "Both players get Bad Stuff.", [{ type: "DealBadStuff", who: "both", count: 1 }])],
        },
        Red: player({ deck: pile("Shove", 5) }),
        Gray: player({ deck: pile("Duck Under", 5), hand: [standIn(SCRAMBLE_3)] }),
      });
      const top = state.pools.badStuff[0];
      const { events } = play(state, [free("Gray", ids(state, "Gray")[0] as CardId), { type: "END_PLAY" }]);
      const taken = events.find((e) => e.type === "STUFF_TAKEN" && e.card.id === top?.id);
      if (taken?.type !== "STUFF_TAKEN") throw new Error("nobody took the top Bad Stuff");
      return taken.character;
    });
    expect(firsts).toEqual(new Set(["Red", "Gray"]));
  });

  it("when both players Get Good Stuff, who reveals and chooses first is random", () => {
    const firsts = outcomesOver((seed) => {
      const pool = [
        card("Stim Pack"),
        standIn(OOMPH_3),
        standIn(SCRAMBLE_3),
        card("Duct Tape & Wire"),
        card("Riot Shield"),
        card("Cutting Torch"),
      ];
      const state = rig({
        seed,
        simplified: true,
        activeRoom: goodStuffShaft(),
        Red: player({ deck: pile("Shove", 5), hand: [standIn(OOMPH_3), ...standInPile(SCRAMBLE_3, 2)] }),
        Gray: player({ deck: pile("Duck Under", 5) }),
        pools: { Red: [], Gray: [], goodStuff: pool, badStuff: [] },
      });
      const r = ids(state, "Red");
      const { state: asked } = play(state, [
        free("Red", r[0] as CardId),
        free("Red", r[1] as CardId),
        free("Red", r[2] as CardId),
        { type: "END_PLAY" },
      ]);
      const pending = asked.pending;
      if (pending?.kind !== "ChooseGoodStuff") throw new Error("no Good Stuff spread is waiting");
      expect(idsOf(pending.options)).toEqual(idsOf(pool.slice(0, 3)));
      expect(pending.spreads.map((s) => s.character).sort()).toEqual(["Gray", "Red"]);
      return pending.character;
    });
    expect(firsts).toEqual(new Set(["Red", "Gray"]));
  });
});

describe("a simplified game is still the same game from the same seed", () => {
  it("picks the same order twice", () => {
    const run = () => {
      resetRig();
      const rooms = [room("Security Turnstile"), room("Ventilation Shaft"), room("The Sentry Drone")];
      const state = rig({
        seed: 7,
        simplified: true,
        phase: "Turn Start",
        floorDeck: rooms,
        Red: player({ deck: pile("Shove", 5) }),
        Gray: player({ deck: pile("Duck Under", 5) }),
      });
      const [first] = rooms as [Room];
      return idsOf(play(state, [{ type: "FLIP_ROOM" }, { type: "CHOOSE_ROOM", roomId: first.id, bottom: [] }]).state.floorDeck);
    };
    expect(run()).toEqual(run());
  });
});
