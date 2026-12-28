// Aggregate calib.ts output lines (one run per line) into behavioural statistics.
import { readFileSync } from "node:fs";
export function runStats(j) {
  const T = j.turns;
  const playedIn = (t) => Object.values(t.played).reduce((a, b) => a + b, 0);
  const s = { turns: T.length, floor: j.floor, outcome: j.outcome, flees: 0, afterFlee: 0, fleeAfterFlee: 0, afterNo: 0, fleeAfterNo: 0, fleesWithPlays: 0, both: 0, played: 0, paid: 0, handLeft: 0,
    v: { "max-line": 0, underplayed: 0, "missed-clear": 0, "forced-flee": 0 }, overpay: 0, overpayN: 0, overpayTurns: 0, clearPossible: 0, judged: 0,
    byFloor: {}, rewards: j.rewards.length, declined: j.declined, maxStat: 0, maxEff: 0, maxRar: 0, rewardJudged: 0, starterScraps: j.starterScraps, scraps: j.scraps };
  T.forEach((t, i) => {
    const f = (s.byFloor[t.floor] ??= { turns: 0, flees: 0 });
    f.turns++;
    if (t.fled) { s.flees++; f.flees++; if (playedIn(t) > 0) s.fleesWithPlays++; }
    if (i > 0) { if (T[i - 1].fled) { s.afterFlee++; if (t.fled) s.fleeAfterFlee++; } else { s.afterNo++; if (t.fled) s.fleeAfterNo++; } }
    if (Object.values(t.played).filter((n) => n > 0).length >= 2) s.both++;
    s.played += playedIn(t); s.paid += t.paid; s.handLeft += t.handLeft ?? 0;
    if (t.verdict && !t.oracle?.truncated) { s.v[t.verdict]++; s.judged++; if (t.oracle.clearPossible) s.clearPossible++; if (t.overpay != null) { s.overpay += t.overpay; s.overpayN++; if (t.overpay > 0) s.overpayTurns++; } }
  });
  for (const r of j.rewards) if (r.shown && r.shown.some((x) => x.startsWith(r.took + "("))) { s.rewardJudged++; if (r.tookMaxStat) s.maxStat++; if (r.tookMaxEff) s.maxEff++; if (r.tookMaxRarity) s.maxRar++; }
  s.roomFree = 0; s.roomEasiest = 0; s.stairOffer = 0; s.stairTaken = 0;
  for (const r of j.rooms ?? []) { if (r.forced) continue; s.roomFree++; if (r.tookEasiest) s.roomEasiest++; if (r.stairOffered && r.options.some((o) => !o.includes('[stairwell'))) { s.stairOffer++; if (r.tookStair) s.stairTaken++; } }
  return s;
}
export function pool(list) {
  const sum = (f) => list.reduce((a, s) => a + f(s), 0);
  const r = (a, b) => (b ? +(a / b).toFixed(3) : null);
  const turns = sum((s) => s.turns);
  const bf = {};
  for (const s of list) for (const [f, x] of Object.entries(s.byFloor)) { (bf[f] ??= { turns: 0, flees: 0, runs: 0 }); bf[f].turns += x.turns; bf[f].flees += x.flees; bf[f].runs++; }
  return {
    runs: list.length, turns, turnsPerRun: r(turns, list.length), fleeShare: r(sum((s) => s.flees), turns),
    pFleeAfterFlee: r(sum((s) => s.fleeAfterFlee), sum((s) => s.afterFlee)), nAfterFlee: sum((s) => s.afterFlee),
    pFleeAfterNo: r(sum((s) => s.fleeAfterNo), sum((s) => s.afterNo)),
    fleesWithPlays: r(sum((s) => s.fleesWithPlays), sum((s) => s.flees)),
    bothActed: r(sum((s) => s.both), turns), playedPerTurn: r(sum((s) => s.played), turns), paidPerTurn: r(sum((s) => s.paid), turns), handLeftPerTurn: r(sum((s) => s.handLeft), turns),
    judged: sum((s) => s.judged),
    clearWhenPossible: r(sum((s) => s.v["max-line"] + s.v.underplayed), sum((s) => s.clearPossible)), nClearPossible: sum((s) => s.clearPossible),
    maxLineOfClears: r(sum((s) => s.v["max-line"]), sum((s) => s.v["max-line"] + s.v.underplayed)),
    missedClearOfFlees: r(sum((s) => s.v["missed-clear"]), sum((s) => s.v["missed-clear"] + s.v["forced-flee"])),
    overpayPerClear: r(sum((s) => s.overpay), sum((s) => s.overpayN)), overpayTurnShare: r(sum((s) => s.overpayTurns), sum((s) => s.overpayN)),
    rewardsJudged: sum((s) => s.rewardJudged), tookMaxStat: r(sum((s) => s.maxStat), sum((s) => s.rewardJudged)), tookMaxEff: r(sum((s) => s.maxEff), sum((s) => s.rewardJudged)), tookMaxRarity: r(sum((s) => s.maxRar), sum((s) => s.rewardJudged)),
    roomChoices: sum((s) => s.roomFree), tookEasiestRoom: r(sum((s) => s.roomEasiest), sum((s) => s.roomFree)), stairWhenOffered: r(sum((s) => s.stairTaken), sum((s) => s.stairOffer)), nStairOffers: sum((s) => s.stairOffer),
    declineRate: r(sum((s) => s.declined), sum((s) => s.declined + s.rewards)), starterScrapsPerRun: r(sum((s) => s.starterScraps), list.length),
    fleeByFloor: Object.fromEntries(Object.entries(bf).map(([f, x]) => [f, `${x.flees}/${x.turns}`])),
    turnsPerFloor: Object.fromEntries(Object.entries(bf).map(([f, x]) => [f, +(x.turns / x.runs).toFixed(1)])),
  };
}
export const load = (file) => readFileSync(file, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
if ((process.argv[1] ?? "").endsWith("agg.mjs")) {
  const files = process.argv.slice(2);
  const all = [];
  for (const f of files) {
    const runs = load(f).map(runStats);
    all.push(...runs);
    if (runs.length === 1) { const s = runs[0]; console.log(f.replace(/.*\//, ""), JSON.stringify({ outcome: s.outcome, floor: s.floor, turns: s.turns, flees: s.flees, fAF: `${s.fleeAfterFlee}/${s.afterFlee}`, fwp: s.fleesWithPlays, both: s.both, played: s.played, paid: s.paid, handLeft: s.handLeft, v: s.v, overpay: `${s.overpay}/${s.overpayN}`, rewards: s.rewards, declined: s.declined, maxStat: `${s.maxStat}/${s.rewardJudged}`, maxEff: s.maxEff, maxRar: s.maxRar, starterScraps: s.starterScraps, byFloor: Object.entries(s.byFloor).map(([f, x]) => `${f}:${x.flees}/${x.turns}`).join(" ") })); }
  }
  console.log("POOLED", JSON.stringify(pool(all), null, 1));
}
