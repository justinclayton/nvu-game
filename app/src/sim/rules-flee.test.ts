/* The Flee chain switches (`fleeHand`, `fledRoom`, `badStuffPays`) through
 * the move list, random legal play and the rules text. The rules themselves
 * are tested in domain/rules-flee.test.ts.
 */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { ruleSetDifferences } from "@application/rulesText";
import { execute } from "@domain/engine";
import type { RuleOptions } from "@domain/rules";
import type { GameState } from "@domain/types";
import { legalCommands } from "./moves";
import { randomPolicy } from "./policy";
import { simulate } from "./run";

describe("the defaults are today's game", () => {
  it("a run under the default rules is the same run as one with the switches named at their defaults", () => {
    const a = simulate(4242, randomPolicy, CARD_CONTENT, { maxCommands: 400 });
    const b = simulate(4242, randomPolicy, CARD_CONTENT, {
      maxCommands: 400,
      rules: { fleeHand: "kept", fledRoom: "bottom", badStuffPays: "never" },
    });
    expect(b.commands).toEqual(a.commands);
    expect(b.final).toEqual(a.final);
  });
});

describe("the move list and the rules text", () => {
  const COMBOS: readonly Partial<RuleOptions>[] = [
    { fleeHand: "discarded" },
    { fleeHand: "discardedButBadStuff", badStuffPays: "allowed" },
    { fledRoom: "removed" },
    { fleeHand: "discarded", fledRoom: "removed", badStuffPays: "allowed", badStuffPoolEmpty: "exhaust1" },
    { fleeHand: "discarded", stairwell: "chosen", stairwellFlee: "forbidden", stairwellStand: "payFleeAndStay", down: "outForFloor" },
  ];

  it.each(COMBOS)("random legal play runs to an end under %j, every listed move legal, no card or room lost", (rules) => {
    for (const seed of [11, 12, 13]) {
      const run = simulate(seed, randomPolicy, CARD_CONTENT, { maxCommands: 1500, rules });
      expect(run.stopped === "GameOver" || run.stopped === "Budget").toBe(true);
      const countCards = (s: GameState) =>
        [s.Red, s.Gray].reduce((n, p) => n + p.deck.length + p.hand.length + p.discard.length + p.exhaust.length, 0) +
        s.playZone.length + s.scrapyard.length + s.pools.Red.length + s.pools.Gray.length + s.pools.goodStuff.length + s.pools.badStuff.length;
      const countRooms = (s: GameState) =>
        s.floorDeck.length + s.cleared.length + s.roomSupply.length + s.stairwells.length + (s.activeRoom ? 1 : 0) + (s.heldRoom ? 1 : 0);
      // Replay the log: each command was on the list, and nothing is made or lost on the way.
      let s = simulate(seed, randomPolicy, CARD_CONTENT, { maxCommands: 0, rules }).final;
      const cardsAtStart = countCards(s);
      const roomsAtStart = countRooms(s);
      for (const command of run.commands) {
        expect(legalCommands(s)).toContainEqual(command);
        const result = execute(s, command);
        if (!result.ok) throw new Error(result.reason.message);
        s = result.state;
        expect(countCards(s)).toBe(cardsAtStart);
        // The floor in play may be mid-pending with revealed rooms held in the question; count at rest only.
        if (s.pending === null && s.phase === "Turn Start") expect(countRooms(s)).toBe(roomsAtStart);
      }
      expect(s).toEqual(run.final);
    }
  });

  it("each switch is written out as a rule a player can follow", () => {
    const text = (rules: Partial<RuleOptions>) =>
      ruleSetDifferences({ rules, overrides: [] }).rules;
    expect(text({})).toEqual([]);
    expect(text({ fleeHand: "discarded" })[0]?.text).toMatch(/^When you Flee, discard your hand/);
    expect(text({ fleeHand: "discardedButBadStuff" })[0]?.text).toMatch(/except Bad Stuff/);
    expect(text({ fledRoom: "removed" })[0]?.text).toMatch(/leaves the floor/);
    expect(text({ badStuffPays: "allowed" })[0]?.text).toMatch(/Bad Stuff may be discarded to pay/);
    expect(text({ fleeHand: "discarded", fledRoom: "removed", badStuffPays: "allowed" })).toHaveLength(3);
  });
});
