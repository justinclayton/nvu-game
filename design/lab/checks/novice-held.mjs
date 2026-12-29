// The novice calibration's three statistics on the held playtests, against the
// novice levels on each playtest's own kit.
//   node novice-held.mjs <dir with replay-NN.json and model-NN-<level>.jsonl> <path to novice-calibration/agg.mjs>
// replay-NN.json and model-*.jsonl are the output of design/lab/novice-calibration/calib.ts
// (`replay` and `model <level> 10000 30 150 30`, ORACLE_LIMIT=6000), run inside each kit's commit.
import { join, resolve } from "node:path";
const [dir, aggPath] = process.argv.slice(2);
const { load, runStats, pool } = await import(resolve(aggPath));
const LEVELS = ["first-game", "novice", "regular", "careful"];
const HELD = ["15", "16", "17", "18", "19", "20", "21"];
const KIT_OF = { 21: "20" }; // 21 was played on the kit 20 was played on
const KEYS = ["fleeShare", "pFleeAfterFlee", "clearWhenPossible"];
const f = (x) => (x == null ? "  -  " : x.toFixed(2));
const q = (xs, p) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };

const rec = Object.fromEntries(HELD.map((k) => [k, runStats(load(join(dir, `replay-${k}.json`))[0])]));
const model = {};
for (const k of new Set(HELD.map((h) => KIT_OF[h] ?? h))) { model[k] = {}; for (const lv of LEVELS) model[k][lv] = load(join(dir, `model-${k}-${lv}.jsonl`)); }

console.log("per playtest: recorded | each level pooled over 30 runs on that kit | span of the four levels | 10th..90th percentile of the 120 single runs | inside?");
for (const h of HELD) {
  const k = KIT_OF[h] ?? h;
  const r = pool([rec[h]]);
  console.log(`\n${h} (kit of ${k}) recorded: floor ${rec[h].floor}, ${rec[h].turns} turns, ${rec[h].flees} Flees, after-Flee n ${r.nAfterFlee}, clear-possible n ${r.nClearPossible} of ${r.judged} judged turns`);
  for (const key of KEYS) {
    const lv = LEVELS.map((l) => pool(model[k][l].map(runStats))[key]);
    const single = LEVELS.flatMap((l) => model[k][l].map((x) => pool([runStats(x)])[key]));
    const lo = Math.min(...lv), hi = Math.max(...lv);
    const p10 = q(single, 0.1), p90 = q(single, 0.9);
    const v = r[key];
    const inSpan = v == null ? "n/a" : v >= lo && v <= hi ? "yes" : "no";
    const inRuns = v == null || p10 == null ? "n/a" : v >= p10 && v <= p90 ? "yes" : "no";
    console.log(`  ${key.padEnd(18)} rec ${f(v)} | ${LEVELS.map((l, i) => `${l} ${f(lv[i])}`).join("  ")} | span ${f(lo)}..${f(hi)} in span: ${inSpan} | runs ${f(p10)}..${f(p90)} in runs: ${inRuns}`);
  }
  const floors = LEVELS.map((l) => { const xs = model[k][l].map((x) => x.floor); return `${l} ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1)} (>=rec ${(xs.filter((x) => x >= rec[h].floor).length / xs.length).toFixed(2)})`; });
  const turns = LEVELS.map((l) => { const xs = model[k][l].map((x) => x.turns.length); return `${l} ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1)}`; });
  const bad = LEVELS.map((l) => model[k][l].filter((x) => x.stopped !== "GameOver" && x.stopped !== "TurnLimit").length).reduce((a, b) => a + b, 0);
  console.log(`  floor reached: ${floors.join("  ")}\n  turns: rec ${rec[h].turns} | ${turns.join("  ")}${bad ? `  RUNS THAT DID NOT END CLEANLY: ${bad}` : ""}`);
}

console.log("\npooled, as fit-v3.txt pools: the seven held runs against one model run per held playtest, 30 replicates");
const recPool = pool(HELD.map((h) => rec[h]));
console.log(`recorded: runs ${recPool.runs}, turns ${recPool.turns}, after-Flee n ${recPool.nAfterFlee}, clear-possible n ${recPool.nClearPossible}`);
for (const key of KEYS) {
  const cols = LEVELS.map((l) => {
    const all = pool(HELD.flatMap((h) => model[KIT_OF[h] ?? h][l].map(runStats)))[key];
    const reps = []; for (let i = 0; i < 30; i++) reps.push(pool(HELD.map((h, j) => runStats(model[KIT_OF[h] ?? h][l][(i + (h === "21" ? 15 : 0)) % 30])))[key]);
    const xs = reps.filter((x) => x != null); const m = xs.reduce((a, b) => a + b, 0) / xs.length; const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1));
    return { all, m, sd };
  });
  const lo = Math.min(...cols.map((c) => c.all)), hi = Math.max(...cols.map((c) => c.all));
  const lo2 = Math.min(...cols.map((c) => c.m - 2 * c.sd)), hi2 = Math.max(...cols.map((c) => c.m + 2 * c.sd));
  const v = recPool[key];
  console.log(`${key.padEnd(18)} rec ${f(v)} | ${LEVELS.map((l, i) => `${l} ${f(cols[i].all)} (${f(cols[i].m)}±${f(cols[i].sd)})`).join("  ")} | span ${f(lo)}..${f(hi)}: ${v >= lo && v <= hi ? "inside" : "outside"} | span ±2sd ${f(lo2)}..${f(hi2)}: ${v >= lo2 && v <= hi2 ? "inside" : "outside"}`);
}
