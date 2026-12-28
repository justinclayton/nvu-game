// compare.mjs <tag> : recorded (replay-*.json) vs model (out/<tag>/model-<kit>-<level>.jsonl)
import { existsSync } from "node:fs";
import { load, runStats, pool } from "./agg.mjs";
const tag = process.argv[2];
const KITS = ["05", "07", "08", "09", "10", "11", "12", "13", "14"];
const LEVELS = (process.argv[3] ?? "first-game,novice,regular,careful").split(",");
const rec = Object.fromEntries(KITS.map((k) => [k, load(`replay-${k}.json`)[0]]));
const recStats = KITS.map((k) => runStats(rec[k]));
const recPool = pool(recStats);
const KEYS = ["fleeShare", "pFleeAfterFlee", "pFleeAfterNo", "fleesWithPlays", "bothActed", "playedPerTurn", "paidPerTurn", "handLeftPerTurn", "clearWhenPossible", "maxLineOfClears", "missedClearOfFlees", "overpayPerClear", "overpayTurnShare", "tookMaxStat", "tookMaxEff", "tookMaxRarity", "declineRate", "tookEasiestRoom", "stairWhenOffered"];
const N = { fleeShare: recPool.turns, pFleeAfterFlee: recPool.nAfterFlee, clearWhenPossible: recPool.nClearPossible, tookMaxStat: recPool.rewardsJudged };
const ms = (xs) => { xs = xs.filter((x) => x != null); const m = xs.reduce((a, b) => a + b, 0) / xs.length; const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1)); return [m, sd, xs.length]; };
const out = { recorded: recPool, levels: {} };
console.log("recorded pooled (kits 05-14):", JSON.stringify(recPool));
const table = {};
for (const lv of LEVELS) {
  const per = {};
  for (const k of KITS) { const f = `../out/${tag}/model-${k}-${lv}.jsonl`; per[k] = existsSync(f) ? load(f) : []; }
  const n = Math.min(...KITS.map((k) => per[k].length));
  if (!n) { console.log(lv, "no data"); continue; }
  // replicates: one run per kit, same seed index. Oracle stats only exist for the first few indices.
  const reps = [];
  for (let i = 0; i < n; i++) reps.push(pool(KITS.map((k) => runStats(per[k][i]))));
  const all = pool(KITS.flatMap((k) => per[k].slice(0, n).map(runStats)));
  table[lv] = {};
  for (const key of KEYS) { const [m, sd, c] = ms(reps.map((r) => r[key])); table[lv][key] = { all: all[key], m, sd, c }; }
  // per kit: floor, turns, outcome
  table[lv].kits = {};
  for (const k of KITS) {
    const runs = per[k].slice(0, n);
    const [fm, fsd] = ms(runs.map((r) => r.floor)); const [tm, tsd] = ms(runs.map((r) => r.turns.length));
    const wins = runs.filter((r) => r.outcome === "Victory").length;
    const fl = runs.map((r) => r.turns.filter((t) => t.fled).length / Math.max(1, r.turns.length)); const [flm, flsd] = ms(fl);
    const bad = runs.filter((r) => !["GameOver", "TurnLimit"].includes(r.stopped)).length;
    const floors = runs.map((r) => r.floor).sort((a, b) => a - b);
    const recFloor = rec[k].recorded.floor;
    table[lv].kits[k] = { floor: `${fm.toFixed(1)}±${fsd.toFixed(1)}`, pctFloorGE: +(floors.filter((f) => f >= recFloor).length / n).toFixed(2), turns: `${tm.toFixed(1)}±${tsd.toFixed(1)}`, wins: `${wins}/${n}`, flee: `${flm.toFixed(2)}±${flsd.toFixed(2)}`, bad };
  }
}
const f = (x) => (x == null ? "  -  " : x.toFixed(2));
console.log("\nstatistic".padEnd(22), "recorded".padEnd(10), ...LEVELS.filter((l) => table[l]).map((l) => l.padEnd(18)));
for (const key of KEYS) console.log(key.padEnd(21), f(recPool[key]).padEnd(10), ...LEVELS.filter((l) => table[l]).map((l) => `${f(table[l][key].all)} (${f(table[l][key].m)}±${f(table[l][key].sd)})`.padEnd(18)));
console.log("\nper kit: recorded floor/turns/outcome/fleeShare vs model floor mean±sd, share of model runs reaching >= recorded floor, turns, wins, flee share");
for (const k of KITS) {
  const r = rec[k].recorded; const s = runStats(rec[k]);
  console.log(k, `rec floor ${r.floor} turn ${r.turn} ${r.outcome ?? "stopped"} flee ${(s.flees / s.turns).toFixed(2)}`.padEnd(42), ...LEVELS.filter((l) => table[l]).map((l) => { const x = table[l].kits[k]; return `${l}: f ${x.floor} (>=rec ${x.pctFloorGE}) t ${x.turns} w ${x.wins} fl ${x.flee}${x.bad ? " BAD" + x.bad : ""}`; }).map((s) => s.padEnd(62)));
}
