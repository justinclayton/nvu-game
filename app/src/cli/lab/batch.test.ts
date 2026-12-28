import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { mismatchedField, type RunFile } from "@application/exportRun";
import { FEEL_LINES, type FeelReport } from "@lab/feel";
import type { LabRun } from "@lab/runOne";
import type { Summary } from "@lab/stats";
import { batchMain, parseBatchArgs, parseSeedFile, runSeeds, summarise, type Job } from "./batch";
import { compareMain, parseCompareArgs } from "./compare";
import { loadRulesetFile, REPO } from "./loadRuleset";

const TMP = mkdtempSync(join(tmpdir(), "nvu-lab-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const APP = join(REPO, "app");
const TSX = join(APP, "node_modules", ".bin", "tsx");
const SCRIPT = join(APP, "src", "cli", "lab", "batch.ts");

/** The batch runner as a user runs it: its own process, so `--jobs` forks real workers. */
function batch(...args: string[]): string {
  return execFileSync(TSX, ["--tsconfig", join(APP, "tsconfig.json"), SCRIPT, ...args], { cwd: REPO, encoding: "utf8" });
}

/** A file's text with the wall-clock fields taken out: they are the only ones allowed to differ. */
const timeless = (path: string): string =>
  readFileSync(path, "utf8")
    .replace(/"ms":\d+/g, '"ms":0')
    .replace(/"timing": \{[^}]*\}/, '"timing": {}');

const withoutMs = (runs: readonly LabRun[]) => runs.map((r) => ({ ...r, ms: 0 }));

describe("arguments", () => {
  const base = ["--ruleset", "baseline", "--player", "greedy", "--out", "x"];

  it("reads a seed range, with two jobs unless told", () => {
    expect(parseBatchArgs([...base, "--seeds", "40", "--from", "10000"])).toEqual({
      ruleset: "baseline",
      player: { name: "greedy", level: null },
      seeds: { from: 10000, count: 40 },
      blind: false,
      jobs: 2,
      out: "x",
      saveRuns: 0,
      maxCommands: null,
    });
    expect(parseBatchArgs([...base, "--seeds", "3", "--jobs", "4", "--save-runs", "5", "--player", "novice:2"])).toMatchObject({
      jobs: 4,
      saveRuns: 5,
      player: { name: "novice", level: "2" },
    });
  });

  it("reads a seed file, blind or not", () => {
    expect(parseBatchArgs([...base, "--seed-file", "/elsewhere/seeds.txt", "--blind"])).toMatchObject({
      seeds: { file: "/elsewhere/seeds.txt" },
      blind: true,
    });
  });

  it("refuses what it cannot run", () => {
    expect(() => parseBatchArgs(base)).toThrow(/--seeds is required/);
    expect(() => parseBatchArgs([...base, "--seeds", "0"])).toThrow(/--seeds must be a whole number/);
    expect(() => parseBatchArgs([...base, "--seeds", "4", "--jobs", "0"])).toThrow(/--jobs must be/);
    expect(() => parseBatchArgs([...base, "--seeds", "4", "--seed-file", "f"])).toThrow(/not both/);
    expect(() => parseBatchArgs([...base, "--seeds", "4", "--blind"])).toThrow(/--blind goes with --seed-file/);
    expect(() => parseBatchArgs([...base, "--seed-file", "f", "--blind", "--save-runs", "1"])).toThrow(/cannot be used with --blind/);
    expect(() => parseBatchArgs([...base, "--seeds", "4", "--fast"])).toThrow(/unknown argument "--fast"/);
    expect(() => parseBatchArgs(["--player", "greedy", "--seeds", "1", "--out", "x"])).toThrow(/--ruleset is required/);
  });
});

describe("a seed file", () => {
  it("is one whole number per line, or a JSON array", () => {
    expect(parseSeedFile("# held out\n12\n\n  13  # the second\n-4\n")).toEqual([12, 13, -4]);
    expect(parseSeedFile("[7, 8, 9]")).toEqual([7, 8, 9]);
  });

  it("is refused without quoting what is in it", () => {
    expect(() => parseSeedFile("12\n13.5\n")).toThrow(/^the seed file must hold whole numbers only$/);
    expect(() => parseSeedFile("12\nabc\n")).toThrow(/^the seed file must hold whole numbers only$/);
    expect(() => parseSeedFile("# nothing\n")).toThrow(/holds no seeds/);
  });
});

describe("the runner is deterministic", () => {
  const job: Job = { ruleset: loadRulesetFile("baseline"), player: { name: "greedy", level: null }, maxCommands: 300 };
  const seeds = [10_000, 10_001, 10_002, 10_003, 10_004, 10_005];

  it("a run depends on its seed alone: any split and any order give the same runs", () => {
    const whole = withoutMs(runSeeds(job, seeds));
    expect(withoutMs(runSeeds(job, seeds))).toEqual(whole);
    const odd = runSeeds(job, seeds.filter((_, i) => i % 2 === 1));
    const even = runSeeds(job, seeds.filter((_, i) => i % 2 === 0));
    expect(withoutMs(seeds.map((_, i) => (i % 2 === 0 ? even[i / 2] : odd[(i - 1) / 2]) as LabRun))).toEqual(whole);
    expect(withoutMs([...runSeeds(job, [...seeds].reverse())].reverse())).toEqual(whole);
  });

  it("the same for a player that draws on its own randomness", () => {
    const random: Job = { ...job, player: { name: "random", level: null } };
    expect(withoutMs(runSeeds(random, [10_001, 10_000]).reverse())).toEqual(withoutMs(runSeeds(random, [10_000, 10_001])));
  });

  it("--jobs 1 and --jobs 3 write the same files, apart from wall-clock time", () => {
    const args = ["--ruleset", "gs361", "--player", "greedy", "--seeds", "7", "--from", "10000", "--max-commands", "300"];
    batch(...args, "--jobs", "1", "--out", join(TMP, "j1"));
    batch(...args, "--jobs", "3", "--out", join(TMP, "j3"));
    for (const file of ["results.jsonl", "summary.json", "ruleset.json"]) {
      expect(timeless(join(TMP, "j3", file))).toBe(timeless(join(TMP, "j1", file)));
    }
    const lines = readFileSync(join(TMP, "j3", "results.jsonl"), "utf8").trim().split("\n");
    expect(lines.map((l) => (JSON.parse(l) as LabRun).seed)).toEqual([10000, 10001, 10002, 10003, 10004, 10005, 10006]);
    const summary = JSON.parse(readFileSync(join(TMP, "j3", "summary.json"), "utf8")) as Summary;
    expect(summary.ruleset).toMatchObject({ id: "gs361", hash: loadRulesetFile("gs361").hash });
    expect(summary.seeds).toEqual({ from: 10000, count: 7 });
    expect(summary.timing.jobs).toBe(3);
  }, 60_000);
});

describe("what a batch writes", () => {
  it("results, a summary, the rule set, and run files the table can open", async () => {
    const out = join(TMP, "files");
    const lines: string[] = [];
    const summary = await batchMain(
      ["--ruleset", "baseline", "--player", "greedy", "--seeds", "4", "--from", "10000", "--jobs", "1", "--max-commands", "300", "--save-runs", "2", "--out", out],
      (line) => lines.push(line),
    );
    expect(summary).toMatchObject({ format: "nvu-lab-summary/1", runs: 4, player: { name: "greedy", level: null, policy: "greedy" }, feelMeter: "feel" });
    // The feel report rides in summary.json: every run, every feel line, and the Held turns counted on their own.
    const feel = summary.feel as FeelReport;
    expect(feel.runs).toBe(4);
    expect(feel.lines.map((l) => l.id)).toEqual(expect.arrayContaining(FEEL_LINES.map((l) => l.id)));
    expect(JSON.stringify(feel)).toContain('"heldShare"');
    expect(summary).toMatchObject({ heldTurns: 0, sittingOutTurns: 0 });
    expect(summary.commit).toMatch(/^[0-9a-f]{40}(\+dirty)?$/);
    expect(JSON.parse(readFileSync(join(out, "summary.json"), "utf8"))).toEqual(JSON.parse(JSON.stringify(summary)));
    expect(JSON.parse(readFileSync(join(out, "ruleset.json"), "utf8"))).toMatchObject({ id: "baseline", hash: summary.ruleset.hash, overrides: [] });
    const saved = readdirSync(join(out, "runs"));
    expect(saved).toHaveLength(2);
    for (const name of saved) {
      const file = JSON.parse(readFileSync(join(out, "runs", name), "utf8")) as RunFile;
      expect(file.format).toBe("nvu-run/1");
      expect(mismatchedField(file)).toBeNull();
      expect(name).toContain(String(file.run?.seed));
    }
    expect(lines.join("\n")).toContain("win rate");
  });

  it("with --blind, only aggregates: no seed in any file or on the screen", async () => {
    const seedFile = join(TMP, "held-out.txt");
    const seeds = [918273, 918274, 564738];
    writeFileSync(seedFile, seeds.join("\n") + "\n");
    const out = join(TMP, "blind");
    const lines: string[] = [];
    const summary = await batchMain(
      ["--ruleset", "baseline", "--player", "greedy", "--seed-file", seedFile, "--blind", "--jobs", "1", "--max-commands", "300", "--out", out],
      (line) => lines.push(line),
    );
    expect(summary.seeds).toBe("blind");
    expect(summary.runs).toBe(3);
    expect(readdirSync(out).sort()).toEqual(["ruleset.json", "summary.json"]);
    expect(existsSync(join(out, "results.jsonl"))).toBe(false);
    const written = readdirSync(out).map((f) => readFileSync(join(out, f), "utf8")).join("\n") + lines.join("\n");
    for (const seed of seeds) expect(written).not.toContain(String(seed));
    expect(written).not.toContain("held-out");
  });

  it("without --blind, a seed file's seeds are listed", async () => {
    const seedFile = join(TMP, "open.txt");
    writeFileSync(seedFile, "[10007, 10009]");
    const summary = await batchMain(
      ["--ruleset", "baseline", "--player", "random", "--seed-file", seedFile, "--jobs", "1", "--max-commands", "200", "--out", join(TMP, "open")],
      () => undefined,
    );
    expect(summary.seeds).toEqual({ list: [10007, 10009] });
  });

  it("summarise names what was measured", () => {
    const ruleset = loadRulesetFile("gs361");
    const s = summarise([], ruleset, { name: "random", level: null }, "blind", { commit: "abc", jobs: 2, msTotal: 10 });
    expect(s).toMatchObject({ ruleset: { id: "gs361", hash: ruleset.hash, base: { rules: "R46", cards: "C71" }, overrides: 9 }, commit: "abc", seeds: "blind", runs: 0 });
  });
});

describe("compare", () => {
  it("reads its arguments", () => {
    expect(parseCompareArgs(["a.json", "b.json", "--chain-ratio", "1.1", "--both-min", "0.6", "--md", "t.md"])).toEqual({
      files: ["a.json", "b.json"],
      targets: { winRate: 0.5, chainRatio: 1.1, bothActed: 0.6 },
      md: "t.md",
      json: null,
    });
    expect(() => parseCompareArgs(["a.json"])).toThrow(/at least two/);
    expect(() => parseCompareArgs(["a.json", "b.json", "--nope", "1"])).toThrow(/unknown argument/);
  });

  it("writes a table for two summaries", async () => {
    const run = (id: string) =>
      batchMain(["--ruleset", id, "--player", "greedy", "--seeds", "3", "--from", "10000", "--jobs", "1", "--max-commands", "300", "--out", join(TMP, `c-${id}`)], () => undefined);
    await run("baseline");
    await run("gs361");
    const printed: string[] = [];
    const c = compareMain(
      [join(TMP, "c-baseline", "summary.json"), join(TMP, "c-gs361", "summary.json"), "--json", join(TMP, "c.json")],
      (text) => printed.push(text),
    );
    expect(c.rows.map((r) => r.ruleset)).toEqual(["baseline", "gs361"]);
    expect(printed.join("")).toContain("| before | baseline @");
    expect(JSON.parse(readFileSync(join(TMP, "c.json"), "utf8"))).toMatchObject({ format: "nvu-lab-compare/1" });
    writeFileSync(join(TMP, "not.json"), "{}");
    expect(() => compareMain([join(TMP, "not.json"), join(TMP, "c.json")])).toThrow(/not a lab summary/);
  });
});
