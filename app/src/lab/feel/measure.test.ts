import { describe, expect, it } from "vitest";
import { marginOf, measureRun } from "./measure";
import { runSteps, turnSteps } from "./testkit";

describe("marginOf", () => {
  const end = (oomph: number, scramble: number, thresholds: { oomph: number; scramble: number }[]) => ({ pool: { oomph, scramble }, thresholds, spare: 0 });

  it("is the surplus over the hardest threshold met on a Clear", () => {
    expect(marginOf("Cleared", end(5, 0, [{ oomph: 5, scramble: 0 }]))).toBe(0);
    // Oomph 3 and Oomph 6 are both printed; a pool of 7 met the 6 with 1 to spare.
    expect(marginOf("Cleared", end(7, 0, [{ oomph: 3, scramble: 0 }, { oomph: 6, scramble: 0 }]))).toBe(1);
    // A both-stats line: 10/12 against 10/10 is 2 over.
    expect(marginOf("Cleared", end(10, 12, [{ oomph: 10, scramble: 10 }]))).toBe(2);
  });

  it("is minus the shortfall to the nearest clearing threshold on a Flee", () => {
    expect(marginOf("Fled", end(10, 9, [{ oomph: 10, scramble: 10 }, { oomph: 18, scramble: 0 }]))).toBe(-1);
    expect(marginOf("Fled", end(0, 0, [{ oomph: 0, scramble: 14 }]))).toBe(-14);
  });

  it("is unknown without a pool, without a threshold, or when a met line Fled the room", () => {
    expect(marginOf("Fled", undefined)).toBeNull();
    expect(marginOf("Cleared", end(3, 3, []))).toBeNull();
    expect(marginOf("Fled", end(5, 0, [{ oomph: 5, scramble: 0 }]))).toBeNull();
  });
});

describe("measureRun", () => {
  it("splits a run into turns and floors and says who acted", () => {
    const run = measureRun(
      runSteps([
        { turn: 1, red: 2, gray: 1, result: "Cleared", pool: { oomph: 5, scramble: 2 }, thresholds: [{ oomph: 5, scramble: 0 }] },
        { turn: 2, gray: 1, result: "Cleared", after: [{ type: "FLOOR_CLEARED", floor: 1 }] },
        { turn: 3, floor: 2, result: "Fled", pool: { oomph: 0, scramble: 0 }, thresholds: [{ oomph: 0, scramble: 8 }], after: [{ type: "CARD_EXHAUSTED", character: "Red" }, { type: "STUFF_TAKEN", character: "Gray", stuff: "bad" }] },
      ]),
      { label: "test" },
    );
    expect(run.characters).toEqual(["Red", "Gray"]);
    expect(run.turns.map((t) => t.result)).toEqual(["Cleared", "Cleared", "Fled"]);
    expect(run.turns.map((t) => t.bothActed)).toEqual([true, false, false]);
    expect(run.turns[0]?.played).toEqual({ Red: 2, Gray: 1 });
    expect(run.turns[0]?.used).toBe(6);
    expect(run.turns[0]?.margin).toBe(0);
    expect(run.turns[1]?.idle).toEqual(["Red"]);
    expect(run.turns[1]?.ascended).toBe(true);
    expect(run.turns[2]?.idle).toEqual(["Red", "Gray"]);
    expect(run.turns[2]?.fleeCost).toEqual({ exhausted: 1, badStuff: 1, scrapped: 0, total: 2 });
    expect(run.turns[2]?.margin).toBe(-8);
    expect(run.floors).toMatchObject([
      { floor: 1, turns: 2, cleared: 2, fled: 0, ascended: true },
      { floor: 2, turns: 1, cleared: 0, fled: 1, ascended: false },
    ]);
  });

  it("counts a Flee's cost only from the Flee to the end of the turn", () => {
    const steps = [...turnSteps({ turn: 1, red: 1, result: "Fled" })];
    // An Overdrive-style Exhaust during Play is the price of a card, not of the Flee.
    const play = steps[1];
    if (!play) throw new Error("no play step");
    steps[1] = { ...play, events: [...play.events, { type: "CARD_EXHAUSTED", character: "Red" }] };
    const run = measureRun(steps);
    expect(run.turns[0]?.fleeCost?.total).toBe(0);
  });

  it("notes a Flee the empty Bad Stuff pool let off", () => {
    const run = measureRun(turnSteps({ turn: 1, result: "Fled", after: [{ type: "STUFF_POOL_EMPTY", character: "Red", pool: "bad" }] }));
    expect(run.turns[0]?.badPoolEmpty).toBe(true);
    expect(run.turns[0]?.fleeCost?.total).toBe(0);
  });

  it("counts decisions as steps with more than one distinct choice", () => {
    const run = measureRun(turnSteps({ turn: 1, red: 1, gray: 1, result: "Cleared", options: 3 }));
    // The flip is forced; two plays and the end of play each offered three things.
    expect(run.turns[0]).toMatchObject({ decisions: 3, options: 9, forced: 1, counted: 4, commands: 4 });
  });

  it("treats a character who is Down as sitting the turn out, not as a crash", () => {
    const run = measureRun(
      runSteps([
        { turn: 1, red: 1, gray: 1, result: "Cleared", down: [] },
        { turn: 2, red: 1, result: "Cleared", down: ["Gray"] },
        { turn: 3, red: 1, result: "Cleared", down: ["Gray"] },
      ]),
    );
    expect(run.turns.map((t) => t.satOut)).toEqual([[], [], ["Gray"]]);
    expect(run.turns[2]?.bothActed).toBe(false);
  });

  it("counts a character as acting on a Play-phase command of their own that plays no card", () => {
    const steps = [...turnSteps({ turn: 1, red: 1, result: "Cleared" })];
    const flip = steps[0];
    if (!flip) throw new Error("no flip");
    steps.splice(1, 0, { ...flip, command: { type: "LAST_STAND", character: "Gray" }, phase: "Play", events: [{ type: "LAST_STAND_TAKEN", character: "Gray" }] });
    const run = measureRun(steps);
    expect(run.turns[0]?.acted).toEqual(["Red", "Gray"]);
    expect(run.unknownEvents).toEqual({ LAST_STAND_TAKEN: 1 });
  });

  it("keeps the low point of a turn apart from the heal of an Ascend", () => {
    const steps = [...turnSteps({ turn: 1, red: 1, result: "Cleared", live: { Red: 3, Gray: 9 }, after: [{ type: "FLOOR_CLEARED", floor: 1 }] })];
    const last = steps[steps.length - 1];
    if (!last) throw new Error("no end");
    const healed = { ...last.after.players, Red: { ...last.after.players.Red!, live: 14 } };
    steps[steps.length - 1] = { ...last, after: { ...last.after, players: healed } };
    const run = measureRun(steps);
    expect(run.turns[0]?.liveMin.Red).toBe(3);
    expect(run.turns[0]?.liveEnd.Red).toBe(14);
    expect(run.floors[0]?.liveMin.Red).toBe(3);
  });

  it("reports how the run ended in the engine's own word", () => {
    expect(measureRun(turnSteps({ turn: 1, result: "Fled", outcome: "Defeat", after: [{ type: "WENT_DOWN", character: "Red" }] })).outcome).toBe("Defeat");
    expect(measureRun(turnSteps({ turn: 1, result: "Cleared" })).outcome).toBe("Unfinished");
    expect(measureRun([]).turns).toEqual([]);
  });
});
