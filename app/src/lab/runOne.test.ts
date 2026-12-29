import { describe, expect, it } from "vitest";
import { mismatchedField } from "@application/exportRun";
import { loadSession } from "@application/session";
import { CARD_CONTENT, CARD_LIST_ID, RULES_VERSION } from "@content/index";
import { greedyPolicy, randomPolicy } from "@sim/policy";
import { simulate } from "@sim/run";
import { ENGINE_HAS_RULE_SWITCHES } from "./engineAdapter";
import { createPlayer, parsePlayerSpec, PLAYERS } from "./players";
import { labRunFile } from "./runFile";
import { runOne, type RunTrace } from "./runOne";

const BUDGET = { maxCommands: 400 };

describe("runOne", () => {
  it("plays the same run `simulate` plays", () => {
    for (const policy of [greedyPolicy, randomPolicy]) {
      for (const seed of [10_000, 10_001, 10_002]) {
        const sim = simulate(seed, policy, CARD_CONTENT, BUDGET);
        const lab = runOne(seed, policy, CARD_CONTENT, {}, BUDGET);
        expect(lab).toMatchObject({
          seed,
          outcome: sim.outcome,
          stopped: sim.stopped,
          floor: sim.floor,
          turns: sim.turn,
          commands: sim.commandCount,
          ms: 0,
        });
        // The feel meter rides along: the run's own feel, stamped with which run it was.
        expect(lab.feel).toMatchObject({
          meta: { seed, policy: policy.name, stopped: sim.stopped },
          outcome: sim.outcome,
          floor: sim.floor,
          commands: sim.commandCount,
        });
      }
    }
  });

  it("records one row per turn, read off the event log", () => {
    const lab = runOne(10_000, greedyPolicy, CARD_CONTENT, {}, BUDGET);
    expect(lab.turnRows.length).toBe(lab.turns);
    expect(lab.turnRows.map((r) => r.turn)).toEqual(lab.turnRows.map((_, i) => i + 1));
    for (const row of lab.turnRows) {
      expect(row.room).not.toBe("");
      expect(["Clear", "Flee", ""]).toContain(row.result);
      expect(row.need.length).toBeGreaterThan(0);
      /* A met threshold is one the pool reached. */
      const reached = row.need.filter(([o, s]) => row.pool[0] >= o && row.pool[1] >= s).length;
      expect(row.met).toBeLessThanOrEqual(reached);
      if (row.result === "Clear") expect(row.met).toBeGreaterThan(0);
    }
    expect(lab.turnRows.some((r) => r.result === "Clear")).toBe(true);
    expect(lab.turnRows.some((r) => r.red.length + r.gray.length > 0)).toBe(true);
  });

  it("is the same run every time", () => {
    const a = runOne(10_003, randomPolicy, CARD_CONTENT, {}, BUDGET);
    expect(runOne(10_003, randomPolicy, CARD_CONTENT, {}, BUDGET)).toEqual(a);
  });

  it("feeds the feel plug-in every accepted command and stores its result", () => {
    let steps = 0;
    const lab = runOne(10_000, greedyPolicy, CARD_CONTENT, {}, {
      ...BUDGET,
      feel: { name: "count", createRecorder: () => ({ onStep: () => void (steps += 1), result: () => ({ steps }) }), aggregate: () => null },
    });
    expect(lab.feel).toEqual({ steps: lab.commands });
  });

  it("takes its time from the caller's clock", () => {
    let now = 0;
    expect(runOne(10_000, greedyPolicy, CARD_CONTENT, {}, { ...BUDGET, clock: () => (now += 7) }).ms).toBe(7);
  });

  it("refuses rule options until the engine has rule switches", () => {
    if (ENGINE_HAS_RULE_SWITCHES) return;
    expect(() => runOne(10_000, greedyPolicy, CARD_CONTENT, { lastStand: true })).toThrow(/no rule switches.*lastStand/);
  });

  it("records a player that throws as a run that stopped, not as a crash", () => {
    const lab = runOne(10_000, { name: "broken", choose: () => { throw new Error("boom"); } }, CARD_CONTENT, {});
    expect(lab).toMatchObject({ outcome: "Unfinished", stopped: "Threw", rejection: "boom", commands: 0 });
  });
});

describe("a saved run", () => {
  const context = (cardListId: string) => ({
    seed: 10_000,
    exportedAt: "2026-12-28T00:00:00.000Z",
    kit: "R46.C71-v1",
    ruleset: { id: "baseline", hash: "0123456789ab", cardListId, base: { rules: RULES_VERSION }, rules: {} },
    player: "greedy",
  });
  const traces: RunTrace[] = [];
  const lab = runOne(10_000, greedyPolicy, CARD_CONTENT, {}, { ...BUDGET, onFinish: (t) => traces.push(t) });
  const trace = traces[0] as RunTrace;

  it("under the baseline rule set opens in today's loaders and replays to the same end", () => {
    const file = labRunFile(trace, context(CARD_LIST_ID));
    expect(file.format).toBe("nvu-run/1");
    expect(mismatchedField(file)).toBeNull();
    expect(file.run).not.toBeNull();
    if (!file.run) return;
    const state = loadSession(file.run, CARD_CONTENT).getState().state;
    expect({ floor: state.floor, turn: state.turn, outcome: state.outcome }).toEqual({ floor: lab.floor, turn: lab.turns, outcome: file.outcome });
    expect(file.log.length).toBe(trace.events.length);
    expect(file.ruleset).toEqual({ id: "baseline", hash: "0123456789ab", options: {} });
  });

  it("under any other rule set is refused by a reader with no rule set in hand: its card list is not this build's", () => {
    const file = labRunFile(trace, context("ffffffffffff"));
    expect(file.cards).toBe("ffffffffffff");
    expect(mismatchedField(file)).toBe("ruleset");
    // A reader that predates rule sets compares the two fields alone, and refuses it on the first.
    expect(file.cards).not.toBe(CARD_LIST_ID);
  });

  it("under a rule set that changes only rule options is refused too: its rules field carries the hash", () => {
    const base = context(CARD_LIST_ID);
    const file = labRunFile(trace, { ...base, ruleset: { ...base.ruleset, rules: { lastStand: true } } });
    expect(file.rules).toBe(`${RULES_VERSION}+0123456789ab`);
    expect(mismatchedField(file)).toBe("ruleset");
    expect(file.rules).not.toBe(RULES_VERSION);
    expect(file.ruleset.options).toEqual({ lastStand: true });
  });
});

describe("the player registry", () => {
  it("reads name and name:level", () => {
    expect(parsePlayerSpec("greedy")).toEqual({ name: "greedy", level: null });
    expect(parsePlayerSpec("novice:2")).toEqual({ name: "novice", level: "2" });
    expect(parsePlayerSpec("strong:time=200:x")).toEqual({ name: "strong", level: "time=200:x" });
    expect(() => parsePlayerSpec(":2")).toThrow(/name or name:level/);
    expect(() => parsePlayerSpec("greedy:")).toThrow(/name or name:level/);
  });

  it("makes the registered players and names the ones it has when asked for another", () => {
    expect(Object.keys(PLAYERS)).toEqual(expect.arrayContaining(["greedy", "random"]));
    expect(createPlayer({ name: "greedy", level: null }, CARD_CONTENT, {})).toBe(greedyPolicy);
    expect(() => createPlayer({ name: "nobody", level: null }, CARD_CONTENT, {})).toThrow(/no player named "nobody" \(registered: .*greedy/);
    expect(() => createPlayer({ name: "greedy", level: "9" }, CARD_CONTENT, {})).toThrow(/takes no level/);
    expect(() => createPlayer({ name: "toString", level: null }, CARD_CONTENT, {})).toThrow(/no player named/);
  });
});
