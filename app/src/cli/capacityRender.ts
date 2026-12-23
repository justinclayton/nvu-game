/* What `bin/nvu sim` and `bin/nvu compare` print for the capacity section. */

import { floorName } from "@domain/setup";
import type { CapacityReport } from "@sim/capacity";
import type { CapacityComparison, ComparisonRow } from "@sim/compare";

const pct = (n: number): string => `${(n * 100).toFixed(1)}%`;
const signedPct = (n: number): string => `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1)} pts`;
const signed = (n: number): string => `${n >= 0 ? "+" : ""}${Number.isInteger(n) ? String(n) : n.toFixed(1)}`;

const LOWER_BOUND_NOTE =
  "Searches that hit the limit stop early, so the numbers for those turns are lower bounds.";

export function renderCapacity(capacity: CapacityReport): string {
  const lines: string[] = [];
  lines.push(
    `What each turn could have done (search limit ${String(capacity.limit)} engine calls, first ${String(capacity.turns)} turns per floor):`,
  );
  lines.push(`  ${LOWER_BOUND_NOTE}`);
  for (const f of capacity.floors) {
    lines.push(`  ${floorName(f.floor)}: ${String(f.turnStarts)} turn-starts`);
    lines.push(`    room clearable by some line: ${pct(f.clearableShare)} (${String(f.clearable)})`);
    lines.push(`    room Cleared by the bot: ${pct(f.botClearedShare)} (${String(f.botCleared)})`);
    for (const [name, s] of [
      ["best Oomph", f.oomph],
      ["best Scramble", f.scramble],
      ["best both", f.both],
    ] as const) {
      lines.push(`    ${name}: p50 ${String(s.p50)}, p90 ${String(s.p90)}`);
    }
    if (f.reach.length > 0) {
      lines.push("    reach rate by printed line:");
      for (const r of f.reach) lines.push(`      ${r.label}: ${pct(r.rate)} (${String(r.reached)})`);
    }
    lines.push(`    searches that hit the limit (lower bounds): ${String(f.hitLimit)}`);
  }
  return lines.join("\n");
}

const cell = (kind: ComparisonRow["kind"], n: number | null): string =>
  n === null ? "-" : kind === "share" ? pct(n) : Number.isInteger(n) ? String(n) : n.toFixed(1);

const diffCell = (kind: ComparisonRow["kind"], n: number | null): string =>
  n === null ? "-" : kind === "share" ? signedPct(n) : signed(n);

export function renderComparison(comparison: CapacityComparison): string {
  const lines: string[] = [];
  lines.push(
    `Capacity, before and after (search limit ${String(comparison.limit)}, first ${String(comparison.turns)} turns per floor).`,
  );
  lines.push(LOWER_BOUND_NOTE);
  for (const f of comparison.floors) {
    lines.push("");
    lines.push(f.floor === 0 ? "All floors" : floorName(f.floor));
    const width = Math.max(...f.rows.map((r) => r.label.length));
    lines.push(`  ${"".padEnd(width)}  ${"before".padStart(8)}  ${"after".padStart(8)}  ${"change".padStart(10)}`);
    for (const r of f.rows) {
      lines.push(
        `  ${r.label.padEnd(width)}  ${cell(r.kind, r.before).padStart(8)}  ${cell(r.kind, r.after).padStart(8)}  ${diffCell(r.kind, r.difference).padStart(10)}`,
      );
    }
    const c = f.clearableChange;
    if (c.seeds === 0) {
      lines.push("  clearable, change per seed: no seed has turn-starts on both sides");
    } else if (c.low === null || c.high === null) {
      lines.push(`  clearable, change per seed: ${signedPct(c.mean)} over ${String(c.seeds)} seed (no interval)`);
    } else {
      const verdict = c.low > 0 || c.high < 0 ? "outside the noise" : "inside the noise";
      lines.push(
        `  clearable, change per seed: ${signedPct(c.mean)}, 95% interval ${signedPct(c.low)} to ${signedPct(c.high)} over ${String(c.seeds)} seeds (${verdict})`,
      );
    }
  }
  return lines.join("\n");
}
