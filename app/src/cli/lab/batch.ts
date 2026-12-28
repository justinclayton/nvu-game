/* The lab's batch runner: one rule set, one player, many seeds.
 *
 *   tsx --tsconfig app/tsconfig.json app/src/cli/lab/batch.ts \
 *     --ruleset design/lab/rulesets/baseline.yaml --player greedy \
 *     --seeds 40 --from 10000 --jobs 2 --out runs/lab/baseline-greedy
 *
 * Writes results.jsonl (one run per line, in seed order), summary.json and
 * ruleset.json into --out, and with --save-runs K, K replayable run files
 * under --out/runs. The same inputs give the same files whatever --jobs is,
 * apart from the wall-clock fields (`ms` in a run, `timing` in the summary).
 *
 * With --blind (for a held-out --seed-file) only summary.json and ruleset.json
 * are written, and no seed is printed or stored anywhere.
 */

import { execFileSync, fork } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FEEL } from "@lab/feelPlugin";
import { createPlayer, parsePlayerSpec, type PlayerSpec } from "@lab/players";
import { labRunFile } from "@lab/runFile";
import type { ResolvedRuleset } from "@lab/ruleset";
import { runOne, type LabRun, type RunTrace } from "@lab/runOne";
import { batchStats, finishedOnly, pickRunsToSave, type Summary } from "@lab/stats";
import { loadRulesetFile, REPO, rulesetPath } from "./loadRuleset";

export interface BatchArgs {
  readonly ruleset: string;
  readonly player: PlayerSpec;
  readonly seeds: { readonly from: number; readonly count: number } | { readonly file: string };
  readonly blind: boolean;
  readonly jobs: number;
  readonly out: string;
  readonly saveRuns: number;
  readonly maxCommands: number | null;
}

export const USAGE = `usage: batch.ts --ruleset <file|id> --player <name>[:level]
                (--seeds N [--from S] | --seed-file <path> [--blind])
                [--jobs J] --out <dir> [--save-runs K] [--max-commands N]`;

export function parseBatchArgs(argv: readonly string[]): BatchArgs {
  const values = new Map<string, string>();
  let blind = false;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] ?? "";
    if (flag === "--blind") {
      blind = true;
      continue;
    }
    const known = ["--ruleset", "--player", "--seeds", "--from", "--seed-file", "--jobs", "--out", "--save-runs", "--max-commands"];
    if (!known.includes(flag)) throw new Error(`unknown argument "${flag}"\n${USAGE}`);
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`${flag} needs a value\n${USAGE}`);
    values.set(flag, value);
    i += 1;
  }
  const need = (flag: string): string => {
    const v = values.get(flag);
    if (v === undefined) throw new Error(`${flag} is required\n${USAGE}`);
    return v;
  };
  const int = (flag: string, fallback: number, min: number): number => {
    const raw = values.get(flag);
    if (raw === undefined) return fallback;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < min) throw new Error(`${flag} must be a whole number of at least ${String(min)}`);
    return n;
  };
  const file = values.get("--seed-file");
  if (file !== undefined && (values.has("--seeds") || values.has("--from"))) {
    throw new Error("give --seed-file or --seeds/--from, not both");
  }
  if (blind && file === undefined) throw new Error("--blind goes with --seed-file");
  const saveRuns = int("--save-runs", 0, 0);
  if (blind && saveRuns > 0) throw new Error("--save-runs would write seeds; it cannot be used with --blind");
  return {
    ruleset: need("--ruleset"),
    player: parsePlayerSpec(need("--player")),
    seeds: file !== undefined ? { file } : { from: int("--from", 10_000, -2147483648), count: int("--seeds", Number(need("--seeds")), 1) },
    blind,
    jobs: int("--jobs", 2, 1),
    out: need("--out"),
    saveRuns,
    maxCommands: values.has("--max-commands") ? int("--max-commands", 0, 1) : null,
  };
}

/** One whole number per line, or a JSON array; blank lines and # comments are skipped. */
export function parseSeedFile(text: string): readonly number[] {
  const trimmed = text.trim();
  const raw: unknown[] = trimmed.startsWith("[")
    ? (JSON.parse(trimmed) as unknown[])
    : trimmed
        .split("\n")
        .map((l) => l.replace(/#.*$/, "").trim())
        .filter((l) => l !== "")
        .map(Number);
  /* The message never quotes an entry: a seed file may be a held-out list. */
  if (raw.length === 0) throw new Error("the seed file holds no seeds");
  if (!raw.every((n) => typeof n === "number" && Number.isInteger(n))) {
    throw new Error("the seed file must hold whole numbers only");
  }
  return raw as number[];
}

export interface Job {
  readonly ruleset: ResolvedRuleset;
  readonly player: PlayerSpec;
  readonly maxCommands: number | null;
}

const optionsOf = (job: Job, extra: { onFinish?: (trace: RunTrace) => void } = {}) => ({
  clock: () => performance.now(),
  ...(job.maxCommands === null ? {} : { maxCommands: job.maxCommands }),
  ...extra,
});

/** Runs in this process, in the order given. A fresh player per seed, so no state crosses runs. */
export function runSeeds(job: Job, seeds: readonly number[]): LabRun[] {
  return seeds.map((seed) =>
    runOne(seed, createPlayer(job.player, job.ruleset.content, job.ruleset.rules), job.ruleset.content, job.ruleset.rules, optionsOf(job)),
  );
}

interface WorkerTask {
  readonly ruleset: string;
  readonly player: PlayerSpec;
  readonly maxCommands: number | null;
  readonly hash: string;
  readonly seeds: readonly (readonly [index: number, seed: number])[];
}
type WorkerReply =
  | { readonly index: number; readonly run: LabRun }
  | { readonly error: string }
  | { readonly done: true };

/** Seed i goes to worker i mod J; each run depends on its seed alone, so the split changes nothing. */
function farm(args: BatchArgs, job: Job, seeds: readonly number[], onDone: () => void): Promise<LabRun[]> {
  const jobs = Math.min(args.jobs, seeds.length);
  const runs: (LabRun | undefined)[] = seeds.map(() => undefined);
  const script = fileURLToPath(import.meta.url);
  return new Promise((done, failed) => {
    let live = jobs;
    let dead = false;
    const stop = (error: Error) => {
      if (dead) return;
      dead = true;
      failed(error);
    };
    for (let w = 0; w < jobs; w++) {
      const child = fork(script, ["--worker"], { stdio: ["ignore", "inherit", "inherit", "ipc"] });
      const task: WorkerTask = {
        ruleset: rulesetPath(args.ruleset),
        player: args.player,
        maxCommands: args.maxCommands,
        hash: job.ruleset.hash,
        seeds: seeds.flatMap((seed, index) => (index % jobs === w ? [[index, seed] as const] : [])),
      };
      let finished = false;
      child.on("message", (reply: WorkerReply) => {
        if ("error" in reply) return stop(new Error(`worker ${String(w)}: ${reply.error}`));
        if ("run" in reply) {
          runs[reply.index] = reply.run;
          onDone();
          return;
        }
        /* The worker's last message: every run it was given has arrived before it. */
        finished = true;
        live -= 1;
        if (live > 0 || dead) return;
        const missing = runs.filter((r) => r === undefined).length;
        if (missing > 0) return stop(new Error(`${String(missing)} run(s) never came back`));
        done(runs as LabRun[]);
      });
      child.on("error", stop);
      child.on("exit", (code) => {
        if (!finished) stop(new Error(`worker ${String(w)} stopped early (exit code ${String(code)})`));
      });
      child.send(task);
    }
  });
}

function workerMain(): void {
  process.on("message", (task: WorkerTask) => {
    const send = (reply: WorkerReply, then?: () => void) => process.send?.(reply, undefined, undefined, then);
    const leave = () => process.disconnect?.();
    try {
      const ruleset = loadRulesetFile(task.ruleset);
      if (ruleset.hash !== task.hash) throw new Error("the rule set changed on disk while the batch was running");
      const job: Job = { ruleset, player: task.player, maxCommands: task.maxCommands };
      for (const [index, seed] of task.seeds) {
        const run = runSeeds(job, [seed])[0];
        if (run) send({ index, run });
      }
      send({ done: true }, leave);
    } catch (error) {
      send({ error: error instanceof Error ? error.message : String(error) }, leave);
    }
  });
}

function git(...args: string[]): string {
  try {
    return execFileSync("git", args, { cwd: REPO, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function commitOf(): string {
  const head = git("rev-parse", "HEAD");
  if (head === "") return "unknown";
  return git("status", "--porcelain") === "" ? head : `${head}+dirty`;
}

function kitOf(): string | undefined {
  try {
    return execFileSync(join(REPO, "tools", "kit-revision.sh"), { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return undefined;
  }
}

export function summarise(
  runs: readonly LabRun[],
  ruleset: ResolvedRuleset,
  player: PlayerSpec,
  seeds: Summary["seeds"],
  extra: { commit: string; jobs: number; msTotal: number },
): Summary {
  const policy = createPlayer(player, ruleset.content, ruleset.rules).name;
  return {
    format: "nvu-lab-summary/1",
    ruleset: {
      id: ruleset.id,
      hash: ruleset.hash,
      title: ruleset.title,
      base: ruleset.base,
      cardListId: ruleset.cardListId,
      rules: ruleset.rules,
      overrides: ruleset.overrides.length,
    },
    player: { name: player.name, level: player.level, policy },
    commit: extra.commit,
    seeds,
    ...batchStats(runs),
    finishedOnly: finishedOnly(runs),
    feel: FEEL.aggregate(runs.map((r) => r.feel)),
    feelMeter: FEEL.name,
    timing: { msTotal: Math.round(extra.msTotal), msPerRun: runs.length ? Math.round(extra.msTotal / runs.length) : null, jobs: extra.jobs },
  };
}

const json = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";

export async function batchMain(argv: readonly string[], print: (line: string) => void = console.log): Promise<Summary> {
  const args = parseBatchArgs(argv);
  const ruleset = loadRulesetFile(args.ruleset);
  const job: Job = { ruleset, player: args.player, maxCommands: args.maxCommands };
  createPlayer(args.player, ruleset.content, ruleset.rules);

  const range = args.seeds;
  const seeds =
    "file" in range
      ? parseSeedFile(readFileSync(range.file, "utf8"))
      : Array.from({ length: range.count }, (_, i) => (range.from + i) | 0);
  const shown: Summary["seeds"] = args.blind ? "blind" : "file" in args.seeds ? { list: seeds } : args.seeds;

  print(`rule set ${ruleset.id} @${ruleset.hash} (${ruleset.title}), ${String(ruleset.overrides.length)} override(s)`);
  print(`player ${args.player.name}${args.player.level === null ? "" : `:${args.player.level}`}, ${String(seeds.length)} seed(s)${args.blind ? " (blind)" : ""}, ${String(Math.min(args.jobs, seeds.length))} job(s)`);

  const started = performance.now();
  let finished = 0;
  const tick = () => {
    finished += 1;
    if (finished % 50 === 0) print(`  ${String(finished)}/${String(seeds.length)}`);
  };
  const runs =
    args.jobs <= 1 || seeds.length < 2
      ? seeds.map((seed) => {
          const run = runSeeds(job, [seed])[0] as LabRun;
          tick();
          return run;
        })
      : await farm(args, job, seeds, tick);
  const msTotal = performance.now() - started;

  const summary = summarise(runs, ruleset, args.player, shown, { commit: commitOf(), jobs: Math.min(args.jobs, seeds.length), msTotal });
  mkdirSync(args.out, { recursive: true });
  writeFileSync(join(args.out, "summary.json"), json(summary));
  /* The rule set as measured, without the card list itself: its hash names that. */
  writeFileSync(join(args.out, "ruleset.json"), json({ ...ruleset, content: undefined }));
  if (!args.blind) {
    writeFileSync(join(args.out, "results.jsonl"), runs.map((r) => JSON.stringify(r)).join("\n") + "\n");
  }

  if (args.saveRuns > 0) {
    const dir = join(args.out, "runs");
    mkdirSync(dir, { recursive: true });
    const kit = kitOf();
    const exportedAt = new Date().toISOString();
    const playerName = `${args.player.name}${args.player.level === null ? "" : `:${args.player.level}`}`;
    for (const picked of pickRunsToSave(runs, args.saveRuns)) {
      /* Played again here, from its seed: a run is its seed and its player, so this is the same run. */
      const traces: RunTrace[] = [];
      runOne(picked.seed, createPlayer(args.player, ruleset.content, ruleset.rules), ruleset.content, ruleset.rules, optionsOf(job, { onFinish: (t) => traces.push(t) }));
      const trace = traces[0];
      if (!trace) continue;
      const file = labRunFile(trace, { seed: picked.seed, exportedAt, ...(kit === undefined ? {} : { kit }), ruleset, player: playerName });
      const name = `${ruleset.id}-${args.player.name}-${String(picked.seed)}-${picked.outcome.toLowerCase()}.json`;
      writeFileSync(join(dir, name), json(file));
      print(`  saved ${join(dir, name)}`);
    }
  }

  const pct = (x: number | null) => (x === null ? "n/a" : `${(x * 100).toFixed(1)}%`);
  print(
    `win rate ${pct(summary.winRate.p)} [${pct(summary.winRate.lo)}, ${pct(summary.winRate.hi)}] (${String(summary.winRate.k)}/${String(summary.runs)}), ` +
      `P(Flee|Flee) ${pct(summary.fleeAfterFlee.p)}, P(Flee|Clear) ${pct(summary.fleeAfterClear.p)}, both act ${pct(summary.bothActed.p)}, ` +
      `${String(summary.aborted)} aborted, ${String(summary.unfinished)} unfinished`,
  );
  print(`wrote ${join(args.out, "summary.json")}`);
  return summary;
}

const isScript = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isScript) {
  if (process.argv[2] === "--worker") {
    workerMain();
  } else {
    batchMain(process.argv.slice(2)).catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    });
  }
}
