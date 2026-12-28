/* Runs the strong player over a range of seeds, one JSON line per run and a summary.
 *
 *   node_modules/.bin/tsx --tsconfig tsconfig.json src/cli/lab/strong-batch.ts \
 *     --from 10000 --seeds 100 [--budget fast|default|best] [--knobs '{"turn":800}']
 *     [--weights '{"hand":2}'] [--rules '{"stairwell":"chosen"}'] [--quiet]
 *
 * One core. Development seeds are 10000 to 19999.
 */

import { CARD_CONTENT } from "@content/index";
import {
  BUDGETS,
  createStrongPlayer,
  type BudgetName,
  type StrongBudget,
  type Weights,
} from "@sim/players/strong/index";
import type { RuleOptions } from "@domain/rules";
import { simulate } from "@sim/run";

function flag(name: string): string | undefined {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? process.argv[at + 1] : undefined;
}

const from = Number(flag("from") ?? "10000");
const seeds = Number(flag("seeds") ?? "20");
const budgetName = (flag("budget") ?? "default") as BudgetName;
const quiet = process.argv.includes("--quiet");
const rules = JSON.parse(flag("rules") ?? "{}") as Partial<RuleOptions>;
const weights = JSON.parse(flag("weights") ?? "{}") as Partial<Weights>;
if (!(budgetName in BUDGETS)) throw new Error(`unknown budget ${budgetName}`);
// `--knobs '{"turn":800}'` overrides single numbers of the named budget.
const budget: StrongBudget = { ...BUDGETS[budgetName], ...(JSON.parse(flag("knobs") ?? "{}") as Partial<StrongBudget>) };

const floors = new Map<number, number>();
let wins = 0;
let turns = 0;
let totalMs = 0;
let maxMs = 0;
let commands = 0;
const stops = new Map<string, number>();

for (let i = 0; i < seeds; i++) {
  const seed = from + i;
  const player = createStrongPlayer({ budget, weights });
  const started = performance.now();
  const run = simulate(seed, player, CARD_CONTENT, { maxCommands: 20_000, rules });
  const ms = Math.round(performance.now() - started);
  if (run.outcome === "Victory") wins += 1;
  floors.set(run.floor, (floors.get(run.floor) ?? 0) + 1);
  stops.set(run.stopped, (stops.get(run.stopped) ?? 0) + 1);
  turns += run.turn;
  commands += run.commandCount;
  totalMs += ms;
  maxMs = Math.max(maxMs, ms);
  if (!quiet) {
    console.log(
      JSON.stringify({
        seed,
        outcome: run.outcome,
        floor: run.floor,
        turn: run.turn,
        commandCount: run.commandCount,
        ms,
        ...(run.stopped === "GameOver" ? {} : { stopped: run.stopped, rejection: run.rejection }),
      }),
    );
  }
}

console.log(
  JSON.stringify({
    summary: true,
    budget: budgetName,
    knobs: budget,
    from,
    seeds,
    wins,
    winRate: seeds > 0 ? wins / seeds : 0,
    floorReached: Object.fromEntries([...floors.entries()].sort((a, b) => a[0] - b[0])),
    meanTurns: seeds > 0 ? Math.round((turns / seeds) * 10) / 10 : 0,
    meanCommands: seeds > 0 ? Math.round(commands / seeds) : 0,
    meanMs: seeds > 0 ? Math.round(totalMs / seeds) : 0,
    maxMs,
    stopped: Object.fromEntries(stops),
  }),
);
