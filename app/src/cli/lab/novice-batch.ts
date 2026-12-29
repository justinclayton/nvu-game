/* Play a batch of seeds with the novice player and print what happened.
 *
 *   tsx --tsconfig app/tsconfig.json app/src/cli/lab/novice-batch.ts \
 *     [--level novice] [--from 10000] [--seeds 200] [--quiet] [--rules '{"stairwell":"chosen"}']
 *
 * `--budget N` stops a run after N commands (default 1500, about 150 turns): a run that
 * long is a stall, counted as `stalled` in the summary and not as a loss or a win.
 *
 * One JSON line per run (seed, level, outcome, floor, turns, flees, ...),
 * then one JSON line with `summary`. `--quiet` prints the summary only.
 * `--level all` runs every level on the same seeds, one summary each.
 */

import { CARD_CONTENT } from "@content/index";
import type { RuleOptions } from "@domain/rules";
import { simulate } from "@sim/run";
import { isLevel, LEVEL_NAMES, noviceAt, type NoviceLevel } from "@sim/players/novice/index";
import { RunRecorder, summarize, type RunStats } from "@sim/players/novice/stats";

function option(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1] ?? fallback) : fallback;
}

const levelArg = option("level", "novice");
const from = Number(option("from", "10000"));
const seeds = Number(option("seeds", "200"));
const quiet = process.argv.includes("--quiet");
const budget = Number(option("budget", "1500"));
/** Rule options as JSON, laid over the rulebook's defaults (app/src/domain/rules.ts). */
const rules = JSON.parse(option("rules", "{}")) as Partial<RuleOptions>;

if (levelArg !== "all" && !isLevel(levelArg)) {
  console.error(`Unknown level "${levelArg}". Levels: ${LEVEL_NAMES.join(", ")}, or all.`);
  process.exit(2);
}
const levels: readonly NoviceLevel[] = levelArg === "all" ? LEVEL_NAMES : [levelArg as NoviceLevel];

for (const level of levels) {
  const policy = noviceAt(level);
  const runs: RunStats[] = [];
  let stalled = 0;
  const started = Date.now();
  for (let i = 0; i < seeds; i++) {
    const seed = from + i;
    const recorder = new RunRecorder();
    const result = simulate(seed, policy, CARD_CONTENT, {
      rules,
      maxCommands: budget,
      onStep: (before, _command, after, events) => recorder.step(before, after, events),
    });
    const stats = recorder.finish(result.final);
    runs.push(stats);
    if (result.stopped === "Budget") stalled += 1;
    if (!quiet) {
      const flat = { ...stats, rows: undefined };
      console.log(JSON.stringify({ seed, level, stopped: result.stopped, rejection: result.rejection, commands: result.commandCount, ...flat }));
    }
  }
  const seconds = (Date.now() - started) / 1000;
  console.log(JSON.stringify({ summary: { level, from, rules, ...summarize(runs), stalled, secondsPerRun: seconds / Math.max(1, seeds) } }));
}
