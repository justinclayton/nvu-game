/* The Bad Stuff stall, and the candidate fixes for it (`badStuffPoolEmpty`).
 *
 * The stall is a found defect, not a designer idea: once the Bad Stuff pool is
 * empty, "you gain nothing" makes a `Flee:` line that only hands out Bad Stuff
 * free. Every value but `nothing` is a MACHINE-MADE proposal (rules.ts).
 */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "../content";
import { cards, hands, lab, labRoom } from "./__fixtures__/switches";
import { card, must, play, player, standIn } from "./__fixtures__/rig";
import type { RoomEffect } from "./printed";
import type { RuleOptions } from "./rules";
import type { Card, Command, GameState } from "./types";

const END: Command = { type: "END_PLAY" };
const BOTH_BAD: readonly RoomEffect[] = [{ type: "DealBadStuff", who: "both", count: 1 }];
const badStuff = (n: number): Card[] =>
  Array.from({ length: n }, () => standIn({ kind: "bad_stuff", cost: 0, oomph: 0, scramble: 0 }));

/** Both players healthy, the Bad Stuff pool empty, facing a room whose Flee line is only "Both players get Bad Stuff." */
function emptyPool(rules: Partial<RuleOptions>, over: Partial<GameState> = {}): GameState {
  const base = lab(rules, {
    activeRoom: labRoom({ flee: BOTH_BAD }),
    floorDeck: [labRoom()],
    simplified: true,
    ...hands({ deck: cards(6), hand: cards(2) }),
  });
  return { ...base, pools: { ...base.pools, badStuff: [] }, ...over };
}

const piles = (s: GameState) => ({
  Red: [s.Red.deck.length, s.Red.hand.length, s.Red.discard.length, s.Red.exhaust.length],
  Gray: [s.Gray.deck.length, s.Gray.hand.length, s.Gray.discard.length, s.Gray.exhaust.length],
});

describe("the stall, under the rulebook's rule (badStuffPoolEmpty: nothing)", () => {
  it("the printed card list has rooms whose Flee line is only Bad Stuff", () => {
    const onlyBadStuff = CARD_CONTENT.rooms.filter(
      (r) => r.flee.effects.length > 0 && r.flee.effects.every((e) => e.type === "DealBadStuff"),
    );
    expect(onlyBadStuff.length).toBeGreaterThan(0);
  });

  it("nothing refills the pool: a played Bad Stuff is Scrapped", () => {
    const torn = card("Torn Seal");
    const [payment] = cards(1);
    if (!payment) throw new Error("no card");
    const base = lab({}, { activeRoom: labRoom(), Red: player({ hand: [torn, payment], deck: cards(3) }) });
    const after = must(base, { type: "PLAY_CARD", character: "Red", cardId: torn.id, payWith: [payment.id] }).state;
    expect(after.scrapyard).toEqual([torn]);
    expect(after.pools.badStuff).toHaveLength(base.pools.badStuff.length);
  });

  it("with the pool empty, Fleeing a Bad-Stuff-only room costs nothing at all", () => {
    const before = emptyPool({});
    const { state, events } = play(before, [END]);
    expect(piles(state)).toEqual(piles(before));
    expect(events.filter((e) => e.type === "STUFF_POOL_EMPTY")).toHaveLength(2);
    expect(state.floorDeck.at(-1)).toEqual(before.activeRoom);
    expect(state.phase).toBe("Turn Start");
  });

  it("with cards in the pool the same Flee costs each player a Bad Stuff", () => {
    const before = { ...emptyPool({}), pools: { ...emptyPool({}).pools, badStuff: badStuff(4) } };
    const { state } = play(before, [END]);
    expect(state.Red.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(1);
    expect(state.Gray.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(1);
  });
});

describe("candidate fix: exhaust1 (machine-made)", () => {
  it("each Bad Stuff the pool cannot give is an Exhaust 1 instead", () => {
    const { state, events } = play(emptyPool({ badStuffPoolEmpty: "exhaust1" }), [END]);
    expect(state.Red.exhaust).toHaveLength(1);
    expect(state.Gray.exhaust).toHaveLength(1);
    expect(events.find((e) => e.type === "STUFF_POOL_EMPTY")).toMatchObject({ pool: "bad_stuff", exhausts: 1 });
  });

  it("is an Exhaust X the player picks, as any other", () => {
    const ended = must(emptyPool({ badStuffPoolEmpty: "exhaust1" }), END).state;
    expect(ended.pending?.kind).toBe("ChooseExhaust");
    const pick = ended.pending?.kind === "ChooseExhaust" ? ended.pending.options[0] : undefined;
    if (!pick || ended.pending?.kind !== "ChooseExhaust") throw new Error("no Exhaust asked");
    const who = ended.pending.character;
    const after = must(ended, { type: "EXHAUST_CARD", cardId: pick.id }).state;
    expect(after[who].exhaust).toEqual([pick]);
  });

  it("counts every card owed: two Bad Stuff from an empty pool is Exhaust 2", () => {
    const state = emptyPool(
      { badStuffPoolEmpty: "exhaust1" },
      { activeRoom: labRoom({ flee: [{ type: "DealBadStuff", who: "Red", count: 2 }] }) },
    );
    expect(play(state, [END]).state.Red.exhaust).toHaveLength(2);
  });

  it("takes what the pool still has first", () => {
    const base = emptyPool({ badStuffPoolEmpty: "exhaust1" });
    const state = { ...base, simplified: false, pools: { ...base.pools, badStuff: badStuff(1) } };
    const after = play(state, [END]).state;
    expect(after.Red.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(1);
    expect(after.Red.exhaust).toEqual([]);
    expect(after.Gray.exhaust).toHaveLength(1);
  });

  it("a card that stops Exhaust X stops it", () => {
    const zen = card("Zen Mode");
    const state = emptyPool(
      { badStuffPoolEmpty: "exhaust1" },
      { activeRoom: labRoom({ oomph: 99, flee: BOTH_BAD }), playZone: [{ owner: "Red", card: zen }] },
    );
    const { state: after, events } = play(state, [END]);
    expect(after.Red.exhaust).toEqual([]);
    expect(after.Gray.exhaust).toHaveLength(1);
    expect(events.some((e) => e.type === "EXHAUST_PREVENTED" && e.character === "Red")).toBe(true);
  });

  it("can take a character's last card, which puts them Down", () => {
    const state = emptyPool({ badStuffPoolEmpty: "exhaust1" }, { Red: player({ hand: cards(1) }) });
    expect(play(state, [END]).state.outcome).toBe("Defeat");
  });

  it("covers a Toxic room entered with the pool empty", () => {
    const toxic = labRoom({ keywords: ["Toxic"] });
    const base = emptyPool({ badStuffPoolEmpty: "exhaust1" }, { phase: "Turn Start", turn: 0, activeRoom: null, floorDeck: [toxic] });
    const after = play(base, [{ type: "FLIP_ROOM" }]).state;
    expect(after.Red.exhaust).toHaveLength(1);
    expect(after.Gray.exhaust).toHaveLength(1);
  });

  it("an Exhaust owed for the empty pool at the very end of a turn is carried into the next, not dropped", () => {
    const owed = { character: "Red" as const, amount: 1, cause: "the empty Bad Stuff pool", fromDeck: false, preventable: true as const };
    const between = (rules: Partial<RuleOptions>) => {
      const base = emptyPool(rules, { phase: "Turn Start", turn: 1, activeRoom: null });
      return { ...base, thisTurn: { ...base.thisTurn, exhaustOwed: [owed] } };
    };
    expect(play(between({ badStuffPoolEmpty: "exhaust1" }), [{ type: "FLIP_ROOM" }]).state.Red.exhaust).toHaveLength(1);
    expect(play(between({}), [{ type: "FLIP_ROOM" }]).state.Red.exhaust).toEqual([]);
  });
});

describe("candidate fix: reshuffleScrapped (machine-made)", () => {
  const withScrapped = (rules: Partial<RuleOptions>, scrapped: readonly Card[]) =>
    emptyPool(rules, { scrapyard: scrapped });

  it("the Bad Stuff in the Scrapyard becomes a new pool, and the Flee is paid from it", () => {
    const other = standIn({ cost: 0, oomph: 1, scramble: 0 });
    const scrapped = badStuff(3);
    const { state, events } = play(withScrapped({ badStuffPoolEmpty: "reshuffleScrapped" }, [...scrapped, other]), [END]);
    expect(events.find((e) => e.type === "BAD_STUFF_RESHUFFLED")).toEqual({
      type: "BAD_STUFF_RESHUFFLED",
      cards: 3,
      source: expect.any(String) as string,
    });
    expect(state.Red.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(1);
    expect(state.Gray.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(1);
    expect(state.pools.badStuff).toHaveLength(1);
    expect(state.scrapyard).toEqual([other]);
  });

  it("with no Bad Stuff Scrapped either, nothing: the stall is narrower, not gone", () => {
    const before = withScrapped({ badStuffPoolEmpty: "reshuffleScrapped" }, []);
    const { state } = play(before, [END]);
    expect(piles(state)).toEqual(piles(before));
  });

  it("leaves the Scrapyard alone under the rulebook's rule", () => {
    const scrapped = badStuff(3);
    const { state } = play(withScrapped({}, scrapped), [END]);
    expect(state.scrapyard).toEqual(scrapped);
    expect(state.pools.badStuff).toEqual([]);
  });
});

describe("candidate fix: reshuffleThenExhaust1 (machine-made)", () => {
  it("reshuffles first, and Exhausts 1 for each Bad Stuff still not to be had", () => {
    const base = emptyPool({ badStuffPoolEmpty: "reshuffleThenExhaust1" }, { scrapyard: badStuff(1) });
    const { state } = play({ ...base, simplified: false }, [END]);
    expect(state.Red.hand.filter((c) => c.kind === "bad_stuff")).toHaveLength(1);
    expect(state.Red.exhaust).toEqual([]);
    expect(state.Gray.exhaust).toHaveLength(1);
    expect(state.scrapyard).toEqual([]);
  });

  it("with nothing Scrapped it is exhaust1", () => {
    const { state } = play(emptyPool({ badStuffPoolEmpty: "reshuffleThenExhaust1" }), [END]);
    expect(state.Red.exhaust).toHaveLength(1);
    expect(state.Gray.exhaust).toHaveLength(1);
  });
});
