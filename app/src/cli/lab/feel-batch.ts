/* Run N seeds of a shipped policy with the feel recorder and print the
 * aggregate feel report.
 *
 *   app/node_modules/.bin/tsx --tsconfig app/tsconfig.json app/src/cli/lab/feel-batch.ts \
 *     --from 10000 --seeds 20 [--policy greedy|random] [--json] [--slack LIMIT] [--out FILE]
 *
 * `--json` prints the report as JSON instead of the text table; `--out` writes
 * the JSON to a file and still prints the table. `--slack LIMIT` also searches
 * every turn for its slack (at most LIMIT engine calls a turn), so the report
 * can say how many turns no line of play could Clear and how many were tight;
 * it is slow.
 */

import { writeFileSync } from "node:fs";

import { CARD_CONTENT } from "@content/index";
import { POLICIES } from "@sim/policy";
import { seedsFrom, simulate } from "@sim/run";
import { aggregate, createFeelRecorder, renderReport, type RunFeel } from "../../lab/feel";

interface Args {
  readonly from: number;
  readonly seeds: number;
  readonly policy: keyof typeof POLICIES;
  readonly json: boolean;
  readonly slack: number | null;
  readonly out: string | null;
}

function parse(argv: readonly string[]): Args {
  const value = (flag: string): string | null => {
    const i = argv.indexOf(flag);
    return i >= 0 ? (argv[i + 1] ?? null) : null;
  };
  const int = (flag: string, fallback: number): number => {
    const v = value(flag);
    if (v === null) return fallback;
    const n = Number(v);
    if (!Number.isInteger(n)) throw new Error(`${flag} wants a whole number, got ${v}`);
    return n;
  };
  const policy = value("--policy") ?? "greedy";
  if (policy !== "greedy" && policy !== "random") throw new Error(`--policy wants greedy or random, got ${policy}`);
  return {
    from: int("--from", 10000),
    seeds: int("--seeds", 20),
    policy,
    json: argv.includes("--json"),
    slack: value("--slack") === null ? null : int("--slack", 0),
    out: value("--out"),
  };
}

function main(): void {
  const args = parse(process.argv.slice(2));
  const policy = POLICIES[args.policy];
  const limit = args.slack;
  const runs: RunFeel[] = [];
  for (const seed of seedsFrom(args.from, args.seeds)) {
    const recorder = createFeelRecorder(limit === null ? {} : { slackLimit: limit });
    const run = simulate(seed, policy, CARD_CONTENT, { onStep: recorder.onStep });
    runs.push(recorder.result({ seed, policy: policy.name, stopped: run.stopped }));
  }
  const report = aggregate(runs);
  const title = `Feel report, ${policy.name}, seeds ${String(args.from)}..${String(args.from + args.seeds - 1)}`;
  if (args.out !== null) writeFileSync(args.out, `${JSON.stringify({ title, report }, null, 2)}\n`);
  process.stdout.write(args.json ? `${JSON.stringify({ title, report }, null, 2)}\n` : `${renderReport(report, title)}\n`);
}

main();
