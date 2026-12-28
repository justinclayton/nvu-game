/* Play a batch of seeds with the novice player and print what happened.
 *
 *   tsx --tsconfig app/tsconfig.json app/src/cli/lab/novice-batch.ts \
 *     [--level novice] [--from 10000] [--seeds 200] [--quiet]
 *
 * One JSON line per run (seed, level, outcome, floor, turns, flees, ...),
 * then one JSON line with `summary`. `--quiet` prints the summary only.
 * `--level all` runs every level on the same seeds, one summary each.
 */

import { CARD_CONTENT } from "@content/index";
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

if (levelArg !== "all" && !isLevel(levelArg)) {
  console.error(`Unknown level "${levelArg}". Levels: ${LEVEL_NAMES.join(", ")}, or all.`);
  process.exit(2);
}
const levels: readonly NoviceLevel[] = levelArg === "all" ? LEVEL_NAMES : [levelArg as NoviceLevel];

for (const level of levels) {
  const policy = noviceAt(level);
  const runs: RunStats[] = [];
  const started = Date.now();
  for (let i = 0; i < seeds; i++) {
    const seed = from + i;
    const recorder = new RunRecorder();
    const result = simulate(seed, policy, CARD_CONTENT, {
      onStep: (before, _command, after, events) => recorder.step(before, after, events),
    });
    const stats = recorder.finish(result.final);
    runs.push(stats);
    if (!quiet) {
      const flat = { ...stats, rows: undefined };
      console.log(JSON.stringify({ seed, level, stopped: result.stopped, rejection: result.rejection, commands: result.commandCount, ...flat }));
    }
  }
  const seconds = (Date.now() - started) / 1000;
  console.log(JSON.stringify({ summary: { level, from, ...summarize(runs), secondsPerRun: seconds / Math.max(1, seeds) } }));
}
