import { load, runStats, pool } from "./agg.mjs";
const [tag, kit, levels = "first-game,novice,regular,careful"] = process.argv.slice(2);
const KEYS = ["turnsPerRun","fleeShare", "pFleeAfterFlee", "pFleeAfterNo", "fleesWithPlays", "bothActed", "playedPerTurn", "paidPerTurn", "handLeftPerTurn", "clearWhenPossible", "nClearPossible", "maxLineOfClears", "missedClearOfFlees", "overpayPerClear", "overpayTurnShare", "tookMaxStat", "tookMaxEff", "tookMaxRarity", "declineRate","roomChoices","tookEasiestRoom","stairWhenOffered","nStairOffers","starterScrapsPerRun"];
const rec = pool(load(`replay-${kit}.json`).map(runStats));
const cols = { recorded: rec };
for (const lv of levels.split(",")) { try { const runs = load(`../out/${tag}/model-${kit}-${lv}.jsonl`); cols[lv] = pool(runs.map(runStats)); cols[lv].floors = runs.map(r=>r.floor).sort().join(""); } catch {} }
console.log("kit", kit, Object.keys(cols).join(" | "));
for (const k of KEYS) console.log(k.padEnd(20), Object.values(cols).map((c) => String(c[k] ?? "-").padEnd(10)).join(" "));
for (const [n, c] of Object.entries(cols)) console.log(n, "fleeByFloor", JSON.stringify(c.fleeByFloor), "turnsPerFloor", JSON.stringify(c.turnsPerFloor), c.floors ?? "");
