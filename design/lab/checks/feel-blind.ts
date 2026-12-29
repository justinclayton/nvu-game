/* The blind test's arithmetic: the checker's grades (feel-blind-judgements.md,
 * committed before any replay) against the feel meter's numbers for the held
 * playtests, with the same measures and rank code the 03 to 14 test uses
 * (`app/src/lab/feel/playtests.test.ts`).
 *
 *   cd app && node_modules/.bin/tsx --tsconfig tsconfig.json ../design/lab/checks/feel-blind.ts <dir of NN.json dumps>
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { aggregate, scoreOf, valueOf, type FeelReport } from "../../../app/src/lab/feel/aggregate";
import { measureRun } from "../../../app/src/lab/feel/measure";
import { discordantPairs, spearman } from "../../../app/src/lab/feel/rank";
import { reviveStep } from "../../../app/src/lab/feel/steps";

// id: [fleeSpiral, deadTurns, bothAct, scramble, shape], as committed in feel-blind-judgements.md.
const GRADES: Record<string, readonly number[]> = {
  "15": [3, 3, 2, 1, 1],
  "16": [2, 4, 2, 2, 1],
  "17": [3, 4, 2, 1, 1],
  "18": [3, 4, 2, 2, 2],
  "19": [2, 3, 1, 1, 1],
  "20": [3, 2, 1, 1, 3],
  "21": [0, 0, 2, 0, 0],
};
const LINES = ["fleeSpiral", "deadTurns", "bothAct", "scramble", "shape"] as const;

const METERS: readonly { line: (typeof LINES)[number]; name: string; of: (r: FeelReport) => number | null }[] = [
  { line: "fleeSpiral", name: "1 - fleeChain score", of: (r) => 1 - (scoreOf(r, "fleeChain") ?? 1) },
  { line: "fleeSpiral", name: "pFleeAfterFlee", of: (r) => valueOf(r, "pFleeAfterFlee") },
  { line: "deadTurns", name: "noClearFoundShare", of: (r) => valueOf(r, "noClearFoundShare") },
  { line: "deadTurns", name: "hopelessFleeShare", of: (r) => valueOf(r, "hopelessFleeShare") },
  { line: "bothAct", name: "bothActShare", of: (r) => valueOf(r, "bothActShare") },
  { line: "scramble", name: "stretchedWindow", of: (r) => valueOf(r, "stretchedWindow") },
  { line: "scramble", name: "overYourHead score", of: (r) => scoreOf(r, "overYourHead") },
  { line: "shape", name: "shape score", of: (r) => scoreOf(r, "shape") },
];

const dir = process.argv[2] ?? ".";
const ids = Object.keys(GRADES).sort();
const reports = new Map<string, FeelReport>();
for (const id of ids) {
  const dump = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as { steps: unknown[]; commands: number; replayed: number; kit: string };
  const run = measureRun(dump.steps.map(reviveStep), { label: id });
  reports.set(id, aggregate([run]));
  const searched = run.turns.filter((t) => t.slack !== null);
  const cut = searched.filter((t) => t.slack !== null && !t.slack.exact).length;
  console.log(`${id} kit ${dump.kit} replayed ${String(dump.replayed)}/${String(dump.commands)} turns ${String(run.turns.length)} slack searched ${String(searched.length)} (cut short ${String(cut)}) outcome ${run.outcome}`);
}

const f = (x: number | null): string => (x === null ? "n/a" : x.toFixed(3));
console.log("\nmeter values");
console.log(["id", ...METERS.map((m) => m.name)].join(" | "));
for (const id of ids) console.log([id, ...METERS.map((m) => f(m.of(reports.get(id) as FeelReport)))].join(" | "));

console.log("\nall measures per playtest");
for (const id of ids) {
  const r = reports.get(id) as FeelReport;
  console.log(id, r.lines.map((l) => `${l.id}=${f(l.score)} {${l.measures.map((m) => `${m.key}:${f(m.value)}`).join(" ")}}`).join("\n   "));
}

// The grades the judgements file marked "borderline" before the run, taken the other way.
const BORDERLINE: Record<string, readonly number[]> = {
  ...GRADES,
  "16": [3, 4, 2, 2, 2],
  "18": [3, 4, 2, 2, 1],
  "20": [2, 2, 1, 1, 3],
};

function agree(line: (typeof LINES)[number], of: (r: FeelReport) => number | null, leaveOut: readonly string[] = [], grades = GRADES) {
  const k = LINES.indexOf(line);
  const rows = ids
    .filter((id) => !leaveOut.includes(id))
    .map((id) => ({ id, grade: (grades[id] ?? [])[k] ?? null, meter: of(reports.get(id) as FeelReport) }))
    .filter((r): r is { id: string; grade: number; meter: number } => r.grade !== null && r.meter !== null);
  const g = rows.map((r) => r.grade);
  const v = rows.map((r) => r.meter);
  const d = discordantPairs(rows.map((r) => r.id), g, v);
  let strict = 0;
  let tiedByMeter = 0;
  for (let i = 0; i < rows.length; i += 1)
    for (let j = 0; j < rows.length; j += 1) {
      if ((g[i] ?? 0) > (g[j] ?? 0)) {
        strict += 1;
        if (v[i] === v[j]) tiedByMeter += 1;
      }
    }
  return { n: rows.length, rho: spearman(g, v), notePairs: strict, discordant: d.map((x) => `${x.higher}>${x.lower}`), tiedByMeter };
}

console.log("\nagreement (rho = Spearman; notePairs = pairs the notes order strictly; discordant = of those, the meter orders the other way)");
for (const m of METERS) {
  const all = agree(m.line, m.of);
  const no21 = agree(m.line, m.of, ["21"]);
  console.log(`${m.line} / ${m.name}: n=${String(all.n)} rho=${f(all.rho)} pairs=${String(all.notePairs)} discordant=${String(all.discordant.length)} [${all.discordant.join(" ")}] meterTies=${String(all.tiedByMeter)}`);
  console.log(`    without 21: n=${String(no21.n)} rho=${f(no21.rho)} pairs=${String(no21.notePairs)} discordant=${String(no21.discordant.length)} [${no21.discordant.join(" ")}] meterTies=${String(no21.tiedByMeter)}`);
}

console.log("\nsensitivity: the three grades marked borderline before the run, taken the other way (16 Flee chain 3, 20 Flee chain 2; 16 shape 2, 18 shape 1)");
for (const m of METERS.filter((x) => x.line === "fleeSpiral" || x.line === "shape")) {
  const all = agree(m.line, m.of, [], BORDERLINE);
  const no21 = agree(m.line, m.of, ["21"], BORDERLINE);
  console.log(`${m.line} / ${m.name}: n=${String(all.n)} rho=${f(all.rho)} pairs=${String(all.notePairs)} discordant=${String(all.discordant.length)} [${all.discordant.join(" ")}]; without 21: n=${String(no21.n)} rho=${f(no21.rho)} pairs=${String(no21.notePairs)} discordant=${String(no21.discordant.length)} [${no21.discordant.join(" ")}]`);
}
