import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { card, player, resetRig, rig, room } from "@domain/__fixtures__/rig";
import type { GameState, Room, Threshold } from "@domain/types";
import { capacity, linesOnFloor, percentile } from "./capacity";
import { greedyPolicy } from "./policy";
import { buildReport } from "./report";

function roomWith(requires: Threshold["requires"]): Room {
  const base = room("The Sentry Drone");
  return {
    ...base,
    challenges: [
      {
        thresholds: [{ requires, outcome: "Clear it.", clears: true, fleeFree: false, ascends: false, effects: [] }],
      },
    ],
  };
}

/** Four Red cards in hand: Charge (cost 2, 4 Oomph) and three Shoves (cost 1, 2 Oomph), each payable only by another hand card. */
function rigged(requires: Threshold["requires"]): GameState {
  resetRig();
  return rig({
    phase: "Play",
    activeRoom: roomWith(requires),
    Red: player({ hand: [card("Charge"), card("Shove"), card("Shove"), card("Shove")] }),
  });
}

describe("capacity", () => {
  it("finds the best pool over every line of play, and a line that clears the room", () => {
    const result = capacity(rigged({ oomph: 4, scramble: 0 }), 60_000);
    expect(result.oomph).toBe(4);
    expect(result.scramble).toBe(0);
    expect(result.both).toBe(0);
    expect(result.clearable).toBe(true);
    expect(result.hitLimit).toBe(false);
    expect(result.front).toEqual([{ oomph: 4, scramble: 0 }]);
  });

  it("is not clearable when no line reaches the threshold", () => {
    const result = capacity(rigged({ oomph: 5, scramble: 0 }), 60_000);
    expect(result.clearable).toBe(false);
    expect(result.oomph).toBe(4);
  });

  it("counts the do-nothing line, and leaves out END_PLAY as a move", () => {
    const empty = rig({ phase: "Play", activeRoom: roomWith({ oomph: 1, scramble: 0 }) });
    const result = capacity(empty, 60_000);
    expect(result).toMatchObject({ oomph: 0, scramble: 0, both: 0, clearable: false, hitLimit: false });
    expect(result.front).toEqual([{ oomph: 0, scramble: 0 }]);
  });

  it("reports a search cut off at its limit, with what it had found so far", () => {
    const result = capacity(rigged({ oomph: 4, scramble: 0 }), 1);
    expect(result.hitLimit).toBe(true);
    expect(result.oomph).toBeLessThanOrEqual(4);
  });
});

describe("percentile", () => {
  it("takes the nearest rank, and 0 for nothing", () => {
    expect(percentile([], 0.5)).toBe(0);
    expect(percentile([5, 1, 3, 2, 4], 0.5)).toBe(3);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.9)).toBe(9);
  });
});

describe("linesOnFloor", () => {
  it("lists each stat line printed on a floor's rooms once, easiest first", () => {
    const lines = linesOnFloor(CARD_CONTENT, 1);
    expect(lines.length).toBeGreaterThan(0);
    expect(new Set(lines.map((l) => l.label)).size).toBe(lines.length);
    const totals = lines.map((l) => l.requires.oomph + l.requires.scramble);
    expect(totals).toEqual([...totals].sort((a, b) => a - b));
  });
});

describe("buildReport with capacity", () => {
  it("measures at most `turns` turn-starts per floor per run and keeps shares in range", () => {
    const report = buildReport(greedyPolicy, CARD_CONTENT, 1, 2, { limit: 300, turns: 2 });
    const capacityReport = report.capacity!;
    expect(capacityReport.limit).toBe(300);
    expect(capacityReport.turns).toBe(2);
    expect(capacityReport.floors.length).toBeGreaterThan(0);
    for (const f of capacityReport.floors) {
      expect(f.turnStarts).toBeGreaterThan(0);
      expect(f.turnStarts).toBeLessThanOrEqual(2 * 2);
      expect(f.botCleared).toBeLessThanOrEqual(f.turnStarts);
      expect(f.clearable).toBeLessThanOrEqual(f.turnStarts);
      expect(f.hitLimit).toBeLessThanOrEqual(f.turnStarts);
      expect(f.oomph.p50).toBeLessThanOrEqual(f.oomph.p90);
      expect(f.seeds.reduce((n, s) => n + s.turnStarts, 0)).toBe(f.turnStarts);
      for (const r of f.reach) expect(r.rate).toBeGreaterThanOrEqual(0);
      for (const r of f.reach) expect(r.rate).toBeLessThanOrEqual(1);
    }
  });

  it("leaves capacity out when not asked", () => {
    expect(buildReport(greedyPolicy, CARD_CONTENT, 1, 1).capacity).toBeNull();
  });
});
