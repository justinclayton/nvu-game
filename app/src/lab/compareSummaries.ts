/* Two or more summaries side by side: the first is "before", every other is
 * read against it. The three targets are marked per summary; the pass marks
 * that are the designer's to set are parameters. */

import type { Proportion, Summary } from "./stats";

export interface Targets {
  /** The win rate to beat. The brief says over half. */
  readonly winRate: number;
  /** The most P(Flee | previous Flee) may be, as a multiple of P(Flee | previous Clear). The designer's to set. */
  readonly chainRatio: number;
  /** The share of turns both characters must act on. "Most turns", read literally, is over half. */
  readonly bothActed: number;
}

export const DEFAULT_TARGETS: Targets = { winRate: 0.5, chainRatio: 1.25, bothActed: 0.5 };

/** confirmed: the whole 95% interval is past the mark. indicated: the point estimate is. */
export type Verdict = "confirmed" | "indicated" | "not met" | "no data";

export function above(p: Proportion, mark: number): Verdict {
  if (p.p === null || p.lo === null) return "no data";
  if (p.lo > mark) return "confirmed";
  return p.p > mark ? "indicated" : "not met";
}

export interface Delta {
  /** This summary's value minus the first summary's. */
  readonly diff: number | null;
  /** A 95% interval for the difference (Newcombe's, from the two Wilson intervals). */
  readonly lo: number | null;
  readonly hi: number | null;
  /** True when that interval does not hold 0. */
  readonly clear: boolean;
}

export function delta(after: Proportion, before: Proportion): Delta {
  if (after.p === null || before.p === null || after.lo === null || after.hi === null || before.lo === null || before.hi === null) {
    return { diff: null, lo: null, hi: null, clear: false };
  }
  const diff = after.p - before.p;
  const lo = diff - Math.sqrt((after.p - after.lo) ** 2 + (before.hi - before.p) ** 2);
  const hi = diff + Math.sqrt((after.hi - after.p) ** 2 + (before.p - before.lo) ** 2);
  return { diff, lo, hi, clear: lo > 0 || hi < 0 };
}

export interface ComparedRow {
  readonly label: string;
  readonly ruleset: string;
  readonly hash: string;
  readonly player: string;
  readonly commit: string;
  readonly runs: number;
  readonly aborted: number;
  readonly unfinished: number;
  readonly winRate: Proportion;
  readonly winRateDelta: Delta | null;
  readonly fleeAfterFlee: Proportion;
  readonly fleeAfterClear: Proportion;
  readonly fleeChainRatio: number | null;
  readonly fleeAfterFleeDelta: Delta | null;
  readonly bothActed: Proportion;
  readonly bothActedDelta: Delta | null;
  readonly turnsMean: number | null;
  readonly targets: {
    readonly winRate: Verdict;
    readonly fleeChain: "met" | "not met" | "no data";
    readonly bothActed: Verdict;
    readonly all: boolean;
  };
}

export interface Comparison {
  readonly format: "nvu-lab-compare/1";
  readonly targets: Targets;
  readonly rows: readonly ComparedRow[];
}

function chainVerdict(s: Summary, mark: number): "met" | "not met" | "no data" {
  const ff = s.fleeAfterFlee.p;
  const fc = s.fleeAfterClear.p;
  if (ff === null || fc === null) return "no data";
  /* No Flee after a Clear at all: any Flee after a Flee is a chain, none is not. */
  if (fc === 0) return ff === 0 ? "met" : "not met";
  return ff / fc <= mark ? "met" : "not met";
}

export function compareSummaries(summaries: readonly Summary[], targets: Targets = DEFAULT_TARGETS): Comparison {
  const first = summaries[0];
  const rows = summaries.map((s, index): ComparedRow => {
    const win = above(s.winRate, targets.winRate);
    const chain = chainVerdict(s, targets.chainRatio);
    const both = above(s.bothActed, targets.bothActed);
    const player = s.player.level === null ? s.player.name : `${s.player.name}:${s.player.level}`;
    return {
      label: index === 0 ? "before" : summaries.length === 2 ? "after" : `after ${String(index)}`,
      ruleset: s.ruleset.id,
      hash: s.ruleset.hash,
      player,
      commit: s.commit,
      runs: s.runs,
      aborted: s.aborted,
      unfinished: s.unfinished,
      winRate: s.winRate,
      winRateDelta: index === 0 || !first ? null : delta(s.winRate, first.winRate),
      fleeAfterFlee: s.fleeAfterFlee,
      fleeAfterClear: s.fleeAfterClear,
      fleeChainRatio: s.fleeChainRatio,
      fleeAfterFleeDelta: index === 0 || !first ? null : delta(s.fleeAfterFlee, first.fleeAfterFlee),
      bothActed: s.bothActed,
      bothActedDelta: index === 0 || !first ? null : delta(s.bothActed, first.bothActed),
      turnsMean: s.turnsPerRun.mean,
      targets: {
        winRate: win,
        fleeChain: chain,
        bothActed: both,
        all: (win === "confirmed" || win === "indicated") && chain === "met" && (both === "confirmed" || both === "indicated"),
      },
    };
  });
  return { format: "nvu-lab-compare/1", targets, rows };
}

/* ------------------------------------------------------------- as markdown */

const pct = (x: number | null): string => (x === null ? "n/a" : `${(x * 100).toFixed(1)}%`);

const interval = (p: Proportion): string =>
  p.p === null ? "n/a" : `${pct(p.p)} [${pct(p.lo)}, ${pct(p.hi)}] (${String(p.k)}/${String(p.n)})`;

const points = (x: number): string => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)}`;

function change(d: Delta | null): string {
  if (d === null) return "";
  if (d.diff === null || d.lo === null || d.hi === null) return "n/a";
  return `${points(d.diff)} pt [${points(d.lo)}, ${points(d.hi)}]${d.clear ? "" : " (interval holds 0)"}`;
}

export function comparisonMarkdown(c: Comparison): string {
  const head = [
    "| | rule set | player | runs | win rate (95%) | change | P(Flee after Flee) | P(Flee after Clear) | ratio | change in P(Flee after Flee) | both act (95%) | change | turns/run |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
  ];
  const body = c.rows.map((r) =>
    [
      "",
      r.label,
      `${r.ruleset} @${r.hash}`,
      r.player,
      r.aborted + r.unfinished > 0
        ? `${String(r.runs)} (${String(r.aborted)} aborted, ${String(r.unfinished)} unfinished)`
        : String(r.runs),
      interval(r.winRate),
      change(r.winRateDelta),
      interval(r.fleeAfterFlee),
      interval(r.fleeAfterClear),
      r.fleeChainRatio === null ? "n/a" : r.fleeChainRatio.toFixed(2),
      change(r.fleeAfterFleeDelta),
      interval(r.bothActed),
      change(r.bothActedDelta),
      r.turnsMean === null ? "n/a" : r.turnsMean.toFixed(1),
      "",
    ].join(" | ").trim(),
  );
  const marks = [
    "| | rule set | win rate over " + pct(c.targets.winRate) + " | Flee chain ratio at most " + c.targets.chainRatio.toFixed(2) + " | both act on over " + pct(c.targets.bothActed) + " of turns | all three |",
    "|---|---|---|---|---|---|",
    ...c.rows.map((r) =>
      ["", r.label, `${r.ruleset} @${r.hash}`, r.targets.winRate, r.targets.fleeChain, r.targets.bothActed, r.targets.all ? "yes" : "no", ""]
        .join(" | ")
        .trim(),
    ),
  ];
  const notes = [
    "Intervals are Wilson 95% score intervals; a change is this row minus the first, with Newcombe's interval for the difference.",
    "\"confirmed\" means the whole interval is past the mark, \"indicated\" that only the point estimate is.",
    "Turn-level shares count turns, and turns of one run are not independent, so their intervals are narrower than the truth.",
    `The Flee chain mark (${c.targets.chainRatio.toFixed(2)}) and the both-act mark (${pct(c.targets.bothActed)}) are parameters: the designer sets them.`,
  ];
  return [...head, ...body, "", ...marks, "", ...notes.map((n) => `- ${n}`), ""].join("\n");
}
