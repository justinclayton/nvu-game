import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { execute } from "@domain/engine";
import type { RuleOptions } from "@domain/rules";
import { createInitialState } from "@domain/setup";
import type { DomainEvent, GameState } from "@domain/types";
import { capacity } from "@sim/capacity";
import { legalCommands } from "@sim/moves";
import { greedyPolicy, randomPolicy } from "@sim/policy";
import { simulate } from "@sim/run";
import { aggregate, valueOf } from "./aggregate";
import { measureRun } from "./measure";
import { createFeelRecorder, turnSlack } from "./recorder";
import { reviveStep } from "./steps";

/** Development seeds only: 10000 to 19999. */
const SEED = 10003;
const BUDGET = 400;

function record(seed: number, policy = greedyPolicy, options: Parameters<typeof createFeelRecorder>[0] = {}) {
  const recorder = createFeelRecorder(options);
  const events: DomainEvent[] = [];
  const playStarts: GameState[] = [];
  const run = simulate(seed, policy, CARD_CONTENT, {
    maxCommands: BUDGET,
    onStep: (before, command, after, stepEvents) => {
      recorder.onStep(before, command, after, stepEvents);
      events.push(...stepEvents);
      if (before.phase !== "Play" && after.phase === "Play") playStarts.push(after);
    },
  });
  return { recorder, run, events, playStarts, feel: recorder.result({ seed, policy: policy.name, stopped: run.stopped }) };
}

describe("the feel recorder on a real run", () => {
  const { recorder, run, events, feel } = record(SEED);

  it("sees every command, turn and room the engine saw", () => {
    expect(feel.commands).toBe(run.commandCount);
    expect(feel.turns).toHaveLength(run.turn);
    expect(feel.turns.filter((t) => t.result === "Cleared")).toHaveLength(events.filter((e) => e.type === "ROOM_CLEARED").length);
    expect(feel.turns.filter((t) => t.result === "Fled")).toHaveLength(events.filter((e) => e.type === "ROOM_FLED").length);
    expect(feel.floor).toBe(run.floor);
    expect(feel.characters).toEqual(["Red", "Gray"]);
  });

  it("counts cards played per character as the events do", () => {
    for (const c of ["Red", "Gray"] as const) {
      const played = events.filter((e) => e.type === "CARD_PLAYED" && e.character === c).length;
      expect(feel.turns.reduce((n, t) => n + (t.played[c] ?? 0), 0)).toBe(played);
    }
  });

  it("knows how close every room-ending turn was, and its sign agrees with the result", () => {
    const rooms = feel.turns.filter((t) => t.result !== "None");
    expect(rooms.length).toBeGreaterThan(5);
    for (const t of rooms) {
      if (t.margin === null) continue;
      if (t.result === "Cleared") expect(t.margin).toBeGreaterThanOrEqual(0);
      else expect(t.margin).toBeLessThan(0);
    }
    expect(rooms.filter((t) => t.margin !== null).length).toBeGreaterThan(rooms.length / 2);
  });

  it("reads every event type today's engine emits", () => {
    expect(feel.unknownEvents).toEqual({});
  });

  it("gives the same answer from its own steps after a trip through JSON", () => {
    const revived = (JSON.parse(JSON.stringify(recorder.steps())) as unknown[]).map(reviveStep);
    expect(measureRun(revived, feel.meta)).toEqual(feel);
  });

  it("is deterministic", () => {
    expect(record(SEED).feel).toEqual(feel);
  });

  it("measures any policy, not only the greedy one", () => {
    const random = record(SEED + 1, randomPolicy).feel;
    expect(random.turns.length).toBeGreaterThan(0);
    expect(valueOf(aggregate([random]), "optionsPerDecision")).toBeGreaterThan(1);
  });
});

describe("recorder options", () => {
  it("takes the legal list from a caller that already has it, to the same result", () => {
    const own = createFeelRecorder({ countLegal: false });
    const given = createFeelRecorder();
    simulate(SEED, greedyPolicy, CARD_CONTENT, {
      maxCommands: 120,
      onStep: (before, command, after, events) => {
        own.onStepWithLegal(before, legalCommands(before), command, after, events);
        given.onStep(before, command, after, events);
      },
    });
    expect(own.result()).toEqual(given.result());
  });

  it("leaves decision load unmeasured when told not to count", () => {
    const recorder = createFeelRecorder({ countLegal: false });
    simulate(SEED, greedyPolicy, CARD_CONTENT, { maxCommands: 60, onStep: recorder.onStep });
    const report = aggregate([recorder.result()]);
    expect(valueOf(report, "optionsPerDecision")).toBeNull();
    expect(valueOf(report, "bothActShare")).not.toBeNull();
  });
});

describe("turn slack on today's engine", () => {
  const { playStarts } = record(SEED);

  it("never contradicts the capacity search on whether a turn could be Cleared", () => {
    let compared = 0;
    for (const start of playStarts.slice(8, 20)) {
      const slack = turnSlack(start, 3_000);
      const cap = capacity(start, 3_000);
      if (!slack) continue;
      // A clearing line the slack search found is one capacity must find if it saw everything.
      if (slack.best >= 0 && !cap.hitLimit) expect(cap.clearable).toBe(true);
      // And if the slack search saw everything and found none, capacity cannot have one.
      if (slack.exact && slack.best < 0) expect(cap.clearable).toBe(false);
      if (slack.exact && !cap.hitLimit) {
        expect(slack.best >= 0).toBe(cap.clearable);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
  }, 30_000);

  it("is recorded once per turn when asked for", () => {
    const { feel } = record(SEED, greedyPolicy, { slackLimit: 500 });
    const searched = feel.turns.filter((t) => t.slack !== null);
    expect(searched.length).toBeGreaterThan(feel.turns.length / 2);
    const report = aggregate([feel]);
    expect(valueOf(report, "noClearFoundShare")).not.toBeNull();
    expect(valueOf(report, "searchCutShare")).not.toBeNull();
  });
});

describe("the feel recorder under the rule switches", () => {
  /** A run on today's engine with some rules switched, the recorder fed by hand. */
  function play(seed: number, rules: Partial<RuleOptions>, policy = greedyPolicy) {
    const recorder = createFeelRecorder({ countLegal: false });
    const events: DomainEvent[] = [];
    const types: string[] = [];
    let [state] = createInitialState(seed, CARD_CONTENT, { rules });
    let rng = seed;
    for (let n = 0; n < 600 && state.phase !== "GameOver"; n += 1) {
      const legal = legalCommands(state);
      if (legal.length === 0) break;
      const [command, next] = policy.choose(state, legal, rng);
      rng = next;
      const result = execute(state, command);
      if (!result.ok) throw new Error(result.reason.message);
      recorder.onStep(state, command, result.state, result.events);
      events.push(...result.events);
      types.push(command.type);
      state = result.state;
    }
    return { feel: recorder.result({ seed }), events, types, state };
  }
  const count = (events: readonly DomainEvent[], type: string): number => events.filter((e) => e.type === type).length;
  const SEEDS = [10100, 10101, 10102, 10103];

  it("counts a Stairwell that cannot be Fled as Held, once per FLEE_FORBIDDEN, with the pool it fell short by", () => {
    const runs = SEEDS.map((seed) => play(seed, { stairwellFlee: "forbidden", stairwellStand: "payFleeAndStay" }, randomPolicy));
    const held = runs.flatMap((r) => r.feel.turns).filter((t) => t.result === "Held");
    expect(held.length).toBeGreaterThan(0);
    for (const r of runs) {
      expect(r.feel.turns.filter((t) => t.result === "Held")).toHaveLength(count(r.events, "FLEE_FORBIDDEN"));
      expect(r.feel.turns.filter((t) => t.result === "Fled")).toHaveLength(count(r.events, "ROOM_FLED"));
      expect(r.feel.unknownEvents).toEqual({});
    }
    expect(held.every((t) => t.fleeCost !== null && (t.margin === null || t.margin < 0))).toBe(true);
    expect(valueOf(aggregate(runs.map((r) => r.feel)), "heldShare")).toBeGreaterThan(0);
  });

  it("goes on measuring after a Down that does not end the run", () => {
    const runs = SEEDS.map((seed) => play(seed, { down: "outForFloor" }, randomPolicy));
    for (const r of runs) {
      const outs = r.events.filter((e) => e.type === "WENT_DOWN" && e.out === true).length;
      expect(r.feel.turns.reduce((a, t) => a + t.wentOut.length, 0)).toBe(outs);
      expect(r.feel.unknownEvents).toEqual({});
    }
    const turns = runs.flatMap((r) => r.feel.turns);
    expect(turns.some((t) => t.wentOut.length > 0)).toBe(true);
    // Turns were played, and measured, with a character out.
    expect(turns.filter((t) => t.satOut.length > 0 && t.result !== "None").length).toBeGreaterThan(0);
    expect(turns.filter((t) => t.satOut.length > 0).every((t) => !t.bothActed)).toBe(true);
  });

  it("follows last stand and reads GO_TO_STAIRWELL as the start of a turn", () => {
    const stand = SEEDS.map((seed) => play(seed, { lastStand: "deckEmpty" }));
    for (const r of stand) {
      expect(r.feel.turns.reduce((a, t) => a + t.survived.length, 0)).toBe(count(r.events, "LAST_STAND_SURVIVED"));
      expect(r.feel.unknownEvents).toEqual({});
    }
    expect(stand.flatMap((r) => r.feel.turns).some((t) => t.lastStand.length > 0)).toBe(true);

    const chosen = SEEDS.map((seed) => play(seed, { stairwell: "chosen" }));
    for (const r of chosen) {
      expect(r.feel.turns.filter((t) => t.stairwell)).toHaveLength(r.types.filter((t) => t === "GO_TO_STAIRWELL").length);
      expect(r.feel.turns).toHaveLength(r.state.turn);
      expect(r.feel.unknownEvents).toEqual({});
    }
    expect(chosen.flatMap((r) => r.feel.turns).some((t) => t.stairwell)).toBe(true);
  });
});
