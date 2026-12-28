/* A batch of runs by the second player, one JSON line per run and a summary.
 *
 *   tsx --tsconfig app/tsconfig.json app/src/cli/lab/second-batch.ts \
 *     [--from 10000] [--seeds 20] [--effort 1] [--weights '{"floor":2}'] \
 *     [--rules '{"stairwell":"chosen"}'] [--quiet]
 *
 * One core. Development seeds are 10000 to 19999.
 */

import { CARD_CONTENT } from "@content/index";
import type { RuleOptions } from "@domain/rules";
import { createSecondPlayer, DEFAULT_EFFORT } from "@sim/players/second/index";
import { simulate } from "@sim/run";

function flag(name: string): string | undefined {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? process.argv[at + 1] : undefined;
}

const from = Number(flag("from") ?? 10000);
const count = Number(flag("seeds") ?? 20);
const effort = Number(flag("effort") ?? DEFAULT_EFFORT);
const weights = JSON.parse(flag("weights") ?? "{}") as Record<string, number>;
const rules = JSON.parse(flag("rules") ?? "{}") as Partial<RuleOptions>;
const maxCommands = Number(flag("max-commands") ?? 5000);
const quiet = process.argv.includes("--quiet");

const player = createSecondPlayer({ effort, weights });
const floors = new Map<number, number>();
let wins = 0;
let turns = 0;
let ms = 0;
let slowest = 0;
let cpu = 0;
let calls = 0;
const stops = new Map<string, number>();

for (let i = 0; i < count; i++) {
  const seed = from + i;
  const started = performance.now();
  const cpuStarted = process.cpuUsage();
  const callsBefore = player.stats.engineCalls;
  const run = simulate(seed, player, CARD_CONTENT, { maxCommands, rules });
  const took = Math.round(performance.now() - started);
  // CPU time, which a busy machine does not stretch the way it stretches the clock.
  const cpuTook = Math.round(process.cpuUsage(cpuStarted).user / 1000);
  cpu += cpuTook;
  const engineCalls = player.stats.engineCalls - callsBefore;
  calls += engineCalls;
  if (run.outcome === "Victory") wins++;
  floors.set(run.floor, (floors.get(run.floor) ?? 0) + 1);
  stops.set(run.stopped, (stops.get(run.stopped) ?? 0) + 1);
  turns += run.turn;
  ms += took;
  slowest = Math.max(slowest, took);
  if (!quiet) {
    console.log(
      JSON.stringify({
        seed,
        outcome: run.outcome,
        floor: run.floor,
        turn: run.turn,
        commandCount: run.commandCount,
        ms: took,
        cpuMs: cpuTook,
        engineCalls,
        ...(run.rejection ? { stopped: run.stopped, rejection: run.rejection } : {}),
      }),
    );
  }
}

console.log(
  JSON.stringify({
    summary: true,
    player: player.name,
    from,
    seeds: count,
    wins,
    winRate: count > 0 ? wins / count : 0,
    floorReached: Object.fromEntries([...floors.entries()].sort((a, b) => a[0] - b[0])),
    stopped: Object.fromEntries(stops),
    meanTurns: count > 0 ? turns / count : 0,
    meanMs: count > 0 ? Math.round(ms / count) : 0,
    meanCpuMs: count > 0 ? Math.round(cpu / count) : 0,
    slowestMs: slowest,
    fallbacks: player.stats.fallbacks,
    meanEngineCalls: count > 0 ? Math.round(calls / count) : 0,
  }),
);
