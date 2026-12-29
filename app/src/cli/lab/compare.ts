/* Two or more summary.json files as a before/after table.
 *
 *   tsx --tsconfig app/tsconfig.json app/src/cli/lab/compare.ts \
 *     before/summary.json after/summary.json [more/summary.json ...] \
 *     [--chain-ratio 1.25] [--both-min 0.5] [--win-min 0.5] [--md FILE] [--json FILE]
 *
 * The first file is "before". Markdown goes to stdout unless --md names a file.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compareSummaries, comparisonMarkdown, DEFAULT_TARGETS, type Comparison, type Targets } from "@lab/compareSummaries";
import type { Summary } from "@lab/stats";

export const USAGE = `usage: compare.ts <summary.json> <summary.json> [...]
                  [--win-min 0.5] [--chain-ratio 1.25] [--both-min 0.5] [--md FILE] [--json FILE]`;

export interface CompareArgs {
  readonly files: readonly string[];
  readonly targets: Targets;
  readonly md: string | null;
  readonly json: string | null;
}

export function parseCompareArgs(argv: readonly string[]): CompareArgs {
  const files: string[] = [];
  const targets = { ...DEFAULT_TARGETS };
  let md: string | null = null;
  let json: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (!arg.startsWith("--")) {
      files.push(arg);
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`${arg} needs a value\n${USAGE}`);
    i += 1;
    const number = (): number => {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) throw new Error(`${arg} must be a number of at least 0`);
      return n;
    };
    if (arg === "--win-min") targets.winRate = number();
    else if (arg === "--chain-ratio") targets.chainRatio = number();
    else if (arg === "--both-min") targets.bothActed = number();
    else if (arg === "--md") md = value;
    else if (arg === "--json") json = value;
    else throw new Error(`unknown argument "${arg}"\n${USAGE}`);
  }
  if (files.length < 2) throw new Error(`give at least two summary files\n${USAGE}`);
  return { files, targets, md, json };
}

export function readSummary(path: string): Summary {
  const summary = JSON.parse(readFileSync(path, "utf8")) as Partial<Summary>;
  if (summary.format !== "nvu-lab-summary/1") throw new Error(`${path} is not a lab summary (format nvu-lab-summary/1)`);
  return summary as Summary;
}

export function compareMain(argv: readonly string[], print: (text: string) => void = console.log): Comparison {
  const args = parseCompareArgs(argv);
  const comparison = compareSummaries(args.files.map(readSummary), args.targets);
  const markdown = comparisonMarkdown(comparison);
  if (args.json !== null) writeFileSync(args.json, JSON.stringify(comparison, null, 2) + "\n");
  if (args.md !== null) writeFileSync(args.md, markdown);
  else print(markdown);
  return comparison;
}

const isScript = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isScript) {
  try {
    compareMain(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
