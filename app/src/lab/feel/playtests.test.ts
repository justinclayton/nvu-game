/* The meter against the recorded playtests: does it rank them as their notes do?
 *
 * `__fixtures__/playtest-judgements.ts` grades playtests 03 to 14 on five feel
 * lines from the notes' prose; it was written and committed before the meter
 * was run on any of them. `__fixtures__/playtests/NN.json` is each run replayed
 * on the engine of the commit that recorded it (`cli/lab/feel-dump-steps.ts`,
 * slack search at 200,000 engine calls a turn) and written out as feel steps.
 * Playtests 15 to 20 are not here: they are held back for a blind test.
 *
 * Three lines agree with the notes and two do not. The two that do not are
 * pinned here as they are, not hidden: see the comments on them.
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLAYTEST_JUDGEMENTS, type PlaytestJudgement } from "./__fixtures__/playtest-judgements";
import { aggregate, scoreOf, valueOf, type FeelReport } from "./aggregate";
import { measureRun } from "./measure";
import { discordantPairs, spearman } from "./rank";
import { reviveStep } from "./steps";

interface Dump {
  readonly id: string;
  readonly commit: string;
  readonly commands: number;
  readonly replayed: number;
  readonly rejectedAt: number | null;
  readonly file: { readonly floor: number; readonly turn: number; readonly outcome: string | null };
  readonly final: { readonly floor: number; readonly turn: number; readonly outcome: string | null };
  readonly steps: readonly unknown[];
}

const load = (id: string): Dump =>
  JSON.parse(readFileSync(new URL(`./__fixtures__/playtests/${id}.json`, import.meta.url), "utf8")) as Dump;

const replayable = PLAYTEST_JUDGEMENTS.filter((j) => j.replayable);
const dumps = new Map(replayable.map((j) => [j.id, load(j.id)]));
const reports = new Map<string, FeelReport>(
  replayable.map((j) => [j.id, aggregate([measureRun((dumps.get(j.id)?.steps ?? []).map(reviveStep), { label: j.id })])]),
);

type LineKey = "fleeSpiral" | "deadTurns" | "bothAct" | "scramble" | "shape";

/** Rank agreement between the notes' grade on one line and one number from the meter. */
function agreement(line: LineKey, meter: (report: FeelReport) => number | null) {
  const rows = replayable
    .map((j: PlaytestJudgement) => {
      const report = reports.get(j.id);
      return { id: j.id, grade: j[line].grade, meter: report ? meter(report) : null };
    })
    .filter((r): r is { id: string; grade: number; meter: number } => r.grade !== null && r.meter !== null);
  const grades = rows.map((r) => r.grade);
  const values = rows.map((r) => r.meter);
  return {
    n: rows.length,
    rho: spearman(grades, values) ?? 0,
    /** Pairs the notes order one way and the meter the other, as "noteHigher>noteLower". */
    discordant: discordantPairs(rows.map((r) => r.id), grades, values).map((d) => `${d.higher}>${d.lower}`),
  };
}

describe("the recorded playtests replay on their own commits", () => {
  it("has a fixture for every playtest with a run file, and none for 15 to 20", () => {
    expect(replayable.map((j) => j.id)).toEqual(["03", "04", "05", "07", "08", "09", "10", "11", "12", "13", "14"]);
    expect(PLAYTEST_JUDGEMENTS.filter((j) => !j.replayable).map((j) => j.id)).toEqual(["01", "02", "06"]);
  });

  it("replays ten of the eleven to the turn, floor and outcome their run files record", () => {
    for (const [id, dump] of dumps) {
      if (id === "05") continue;
      expect(dump.rejectedAt, id).toBeNull();
      expect(dump.replayed, id).toBe(dump.commands);
      expect(dump.final, id).toMatchObject({ floor: dump.file.floor, turn: dump.file.turn, outcome: dump.file.outcome });
    }
  });

  it("replays playtest 05 only as far as command 127 of 151", () => {
    // No commit holds the engine that recorded it: at 401a30c, 83abbd7 and
    // 8094656 the engine refuses command 128 ("Nothing is waiting to be
    // answered"), 17 turns in on floor 7. The note's run went on to turn 21.
    // The meter reads the 17 turns that replay.
    const dump = dumps.get("05");
    expect(dump?.replayed).toBe(127);
    expect(dump?.rejectedAt).toBe(127);
    expect(reports.get("05")?.turns).toBe(18);
  });

  it("reads every event the old engines emitted", () => {
    for (const [id, report] of reports) expect(report.unknownEvents, id).toEqual({});
  });
});

describe("the meter ranks the playtests as their notes do", () => {
  it("on the Flee chain: rank correlation 0.99, no pair out of order", () => {
    const a = agreement("fleeSpiral", (r) => 1 - (scoreOf(r, "fleeChain") ?? 1));
    expect(a.n).toBe(11);
    expect(a.rho).toBeGreaterThan(0.95);
    expect(a.discordant).toEqual([]);
    // The spirals the notes name are the meter's worst three, the lone-Flee runs its best.
    for (const id of ["10", "13", "14"]) expect(scoreOf(reports.get(id) as FeelReport, "fleeChain")).toBeLessThan(0.2);
    for (const id of ["03", "05", "08", "11"]) expect(scoreOf(reports.get(id) as FeelReport, "fleeChain")).toBe(1);
  });

  it("on both players acting: rank correlation 0.91, one pair out of order", () => {
    const a = agreement("bothAct", (r) => valueOf(r, "bothActShare"));
    expect(a.rho).toBeGreaterThan(0.85);
    // The note for 09 reads as more of a team game than 07's; the meter has 07 at 64% and 09 at 56%.
    expect(a.discordant).toEqual(["09>07"]);
    expect(valueOf(reports.get("11") as FeelReport, "bothActShare")).toBe(1);
    expect(valueOf(reports.get("14") as FeelReport, "bothActShare")).toBeLessThan(0.3);
  });

  it("on dead turns: rank correlation 0.73 by search, 0.81 by hopeless Flees, and it disagrees with the notes on 07 and 08", () => {
    const found = agreement("deadTurns", (r) => valueOf(r, "noClearFoundShare"));
    const hopeless = agreement("deadTurns", (r) => valueOf(r, "hopelessFleeShare"));
    expect(found.rho).toBeGreaterThan(0.7);
    expect(hopeless.rho).toBeGreaterThan(0.75);
    // 08: the note calls its last room "unreachable before a single card was
    // played"; the search finds a line that Clears it exactly, with the decks
    // as they lay. 07: the note says no Flee was forced; the search finds no
    // clearing line on five turns, four of them misses by one or two.
    expect(found.discordant).toEqual(["08>04", "08>07", "08>12", "09>07", "12>07"]);
    expect(hopeless.discordant).toEqual(["08>07", "08>12", "12>07"]);
    // The eleven unreachable turns of playtest 10's floor 7 are there to the turn.
    const ten = measureRun((dumps.get("10")?.steps ?? []).map(reviveStep));
    expect(ten.turns.filter((t) => t.slack !== null && t.slack.best < 0)).toHaveLength(11);
  });

  it("does NOT rank them as the notes do on the scramble: rank correlation -0.30", () => {
    // The notes grade a run's memorable stretch (11 and 12: "a sequence of
    // exact-fit turns" in the last three floors). The meter counts a share of
    // all turns, and 25 comfortable early turns dilute five tight ones. It also
    // finds tight turns the notes never felt as such (04, 07). The line's own
    // score, which adds Flee share and decision load, does better and still
    // not well. Pinned so a change to the measure shows up here.
    const share = agreement("scramble", (r) => valueOf(r, "scrambleShare"));
    const score = agreement("scramble", (r) => scoreOf(r, "overYourHead"));
    expect(share.rho).toBeCloseTo(-0.3, 1);
    expect(score.rho).toBeCloseTo(0.48, 1);
  });

  it("only weakly ranks them as the notes do on the shape of the run: rank correlation 0.44", () => {
    // The shape score has no target from the designer to aim at (question D).
    // Its proposed band does not punish a run with no pressure at all, so 03
    // and 04 score as high as the two Victories.
    const a = agreement("shape", (r) => scoreOf(r, "shape"));
    expect(a.rho).toBeCloseTo(0.44, 1);
    expect(scoreOf(reports.get("13") as FeelReport, "shape")).toBeLessThan(scoreOf(reports.get("11") as FeelReport, "shape") ?? 0);
  });
});
