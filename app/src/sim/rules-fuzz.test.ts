/* Random legal play under the rule options (domain/rules.ts).
 *
 * The same sweep fuzz.test.ts makes for the rulebook's rules, made for sets of
 * switches turned on together, with the engine's standing promises checked on
 * every step: the move generator's list is legal, no card or room is made or
 * lost, a Down character holds nothing, the state handed in is not touched,
 * and the run replays from its seed, its rules and its command log.
 */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { loadSession, saveOf, createSession, type SavedRun } from "@application/session";
import { execute, validate } from "@domain/engine";
import { inLastStand } from "@domain/queries";
import { nonDefaultRules, resolveRules, type RuleOptions } from "@domain/rules";
import { createInitialState } from "@domain/setup";
import type { GameState } from "@domain/types";
import { CHARACTERS } from "@domain/verbs";
import { legalCommands } from "./moves";
import { randomPolicy } from "./policy";
import { policySeed } from "./rng";
import { seedsFrom, simulate } from "./run";

interface Combo {
  readonly name: string;
  readonly rules: Partial<RuleOptions>;
  readonly simplified?: boolean;
}

const COMBOS: readonly Combo[] = [
  { name: "chosen Stairwell", rules: { stairwell: "chosen" } },
  {
    name: "chosen after the reveal, one room first, Relentless as printed, orders named",
    rules: { stairwell: "chosen", stairwellChoice: "afterReveal", stairwellAfterCleared: 1, stairwellRelentless: "floorDeck" },
    simplified: false,
  },
  { name: "no Flee: pay the Flee line and stay", rules: { stairwellFlee: "forbidden", stairwellStand: "payFleeAndStay" } },
  {
    name: "chosen, no Flee: stay, Roof exempt",
    rules: { stairwell: "chosen", stairwellFlee: "forbidden", stairwellStand: "stay", roofFlee: "allowed" },
  },
  {
    name: "chosen after two rooms, no Flee: run lost",
    rules: { stairwell: "chosen", stairwellAfterCleared: 2, stairwellFlee: "forbidden", stairwellStand: "runLost" },
  },
  { name: "last stand, out for the floor", rules: { lastStand: "deckAndDiscardEmpty", down: "outForFloor" } },
  {
    name: "last stand on the deck pile, today's Exhaust, hand returns, survivor takes both shares",
    rules: {
      lastStand: "deckEmpty",
      lastStandExhaust: "asToday",
      lastStandReturns: "handAndPlayZone",
      lastStandExitCost: 1,
      down: "outForFloor",
      downShare: "survivor",
    },
    simplified: false,
  },
  { name: "last stand, run lost", rules: { lastStand: "deckAndDiscardEmpty" } },
  { name: "out for the floor, Exhaust 1 for an empty pool", rules: { down: "outForFloor", badStuffPoolEmpty: "exhaust1" } },
  {
    name: "reshuffle then Exhaust 1, other numbers",
    rules: {
      badStuffPoolEmpty: "reshuffleThenExhaust1",
      roomsRevealed: 4,
      handSize: 6,
      dimHandSize: 5,
      levelUpReveal: 4,
      goodStuffReveal: 2,
      capLimit: 4,
      unstableExhaust: 1,
      heavyExhaust: 2,
    },
  },
  {
    name: "everything at once",
    rules: {
      stairwell: "chosen",
      stairwellFlee: "forbidden",
      stairwellStand: "payFleeAndStay",
      lastStand: "deckAndDiscardEmpty",
      down: "outForFloor",
      downShare: "survivor",
      badStuffPoolEmpty: "reshuffleScrapped",
    },
  },
];

const SEEDS = seedsFrom(10100, 30);

const everyCard = (s: GameState): string[] =>
  [
    ...CHARACTERS.flatMap((c) => [...s[c].deck, ...s[c].hand, ...s[c].discard, ...s[c].exhaust]),
    ...s.playZone.map((p) => p.card),
    ...s.pools.Red,
    ...s.pools.Gray,
    ...s.pools.goodStuff,
    ...s.pools.badStuff,
    ...s.scrapyard,
  ]
    .map((c) => c.id)
    .sort();

const everyRoom = (s: GameState): string[] =>
  [
    ...s.floorDeck,
    ...s.cleared,
    ...s.roomSupply,
    ...s.stairwells,
    ...(s.activeRoom ? [s.activeRoom] : []),
    ...(s.heldRoom ? [s.heldRoom] : []),
    // A room that has ended is off the table until Cleanup puts it somewhere, unless it was Cleared.
    ...(s.resolution && s.resolution.roomEnded !== "Cleared" ? [s.resolution.room] : []),
  ]
    .map((r) => r.id)
    .sort();

describe("random play under rule options", () => {
  it.each(COMBOS)("$name: thirty seeds with no failure and every invariant held", ({ rules, simplified }) => {
    const resolved = resolveRules(rules);
    const stops: Record<string, number> = {};
    for (const seed of SEEDS) {
      let cardsAtStart: string[] | null = null;
      let roomsAtStart: string[] | null = null;
      let gameOvers = 0;
      let broken: string | null = null;
      const note = (what: string) => {
        broken ??= what;
      };
      // The full check of the legal list and of mutation is slow, so it runs on a third of the seeds.
      const thorough = seed % 3 === 0;

      const run = simulate(seed, randomPolicy, CARD_CONTENT, {
        rules,
        ...(simplified === undefined ? {} : { simplified }),
        maxCommands: 3000,
        onStep(before, command, after, events) {
          gameOvers += events.filter((e) => e.type === "GAME_OVER").length;
          cardsAtStart ??= everyCard(before);
          roomsAtStart ??= everyRoom(before);
          if (thorough) {
            for (const legal of legalCommands(before)) {
              const refused = validate(before, legal);
              if (refused) note(`legal list offered ${legal.type}, refused: ${refused.message}`);
            }
          }
          // Counted between questions: a card being taken (a Level Up whose rest is still to be
          // ordered) is in the answer and its pile both until the question is closed.
          if (!after.pending) {
            if (everyCard(after).join() !== cardsAtStart.join()) note(`${command.type} made or lost a card`);
            if (everyRoom(after).join() !== roomsAtStart.join()) note(`${command.type} made or lost a room`);
          }
          for (const c of CHARACTERS) {
            if (after[c].down && after[c].hand.length > 0) note(`${c} is Down holding cards`);
            if (after[c].down && inLastStand(after, c)) note(`${c} is Down and in last stand`);
          }
          if (after.rules !== before.rules) note("the rules changed mid-run");
          if (after.phase !== "GameOver" && !after.pending && (after.phase === "Outcome" || after.phase === "Cleanup")) {
            note(`rests in ${after.phase} with nothing pending`);
          }
        },
      });

      const detail = `seed ${String(seed)}: ${broken ?? run.rejection ?? run.stopped}, floor ${String(run.floor)}, turn ${String(run.turn)}`;
      expect(broken, detail).toBeNull();
      expect(gameOvers, detail).toBe(run.stopped === "GameOver" ? 1 : 0);
      expect(["GameOver", "Budget"], detail).toContain(run.stopped);
      expect(run.final.rules, detail).toEqual(resolved);
      expect(run.final.outcome, detail).not.toBe("Aborted");
      stops[run.stopped] = (stops[run.stopped] ?? 0) + 1;

      // The run replays from what a run file records: the seed, the options it changed, and the commands.
      if (thorough) {
        const saved: SavedRun = {
          seed,
          simplified: simplified ?? true,
          ruleOptions: nonDefaultRules(resolved),
          commands: run.commands,
        };
        const replayed = loadSession(JSON.parse(JSON.stringify(saved)) as SavedRun, CARD_CONTENT);
        expect(replayed.getState().state, detail).toEqual(run.final);
      }
    }
    // Random play ends nearly every run; a set of rules under which it never does is a stall.
    expect(stops.GameOver ?? 0, JSON.stringify(stops)).toBeGreaterThan(SEEDS.length / 2);
  }, 60_000);

  it("does not touch the state it is handed", () => {
    for (const { rules, simplified } of COMBOS) {
      let [state] = createInitialState(10200, CARD_CONTENT, { rules, simplified: simplified ?? true });
      let rng = policySeed(10200);
      for (let i = 0; i < 400 && state.phase !== "GameOver"; i++) {
        const [command, next] = randomPolicy.choose(state, legalCommands(state), rng);
        rng = next;
        const snapshot = structuredClone(state);
        const result = execute(state, command);
        expect(state).toEqual(snapshot);
        if (!result.ok) throw new Error(result.reason.message);
        state = result.state;
      }
    }
  }, 60_000);

  it("a session saves the options it changed, and its file loads back as the same run", () => {
    const rules: Partial<RuleOptions> = { stairwell: "chosen", down: "outForFloor" };
    const session = createSession(10201, CARD_CONTENT, { rules });
    const stairwell = session.getState().state.stairwells[0];
    if (!stairwell) throw new Error("no Stairwell set aside");
    session.getState().dispatch({ type: "GO_TO_STAIRWELL", roomId: stairwell.id, bottom: [] });
    session.getState().dispatch({ type: "END_PLAY" });
    const saved = saveOf(session.getState());
    expect(saved?.ruleOptions).toEqual(rules);
    const loaded = loadSession(JSON.parse(JSON.stringify(saved)) as SavedRun, CARD_CONTENT);
    expect(loaded.getState().state).toEqual(session.getState().state);
    expect(loaded.getState().events).toEqual(session.getState().events);
  });
});
