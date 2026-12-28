/* Calibration harness: runs inside any commit's app/ (copied to src/cli/lab/).
 *   calib.ts replay <run.json>
 *   calib.ts model <level> <from> <n> [maxTurns] [oracleRuns]
 * Duck-typed on purpose: it must run on engines from rules 0.1 to today.
 */
/* eslint-disable */
// @ts-nocheck
import { readFileSync } from "node:fs";
import { execute } from "@domain/engine";
import { createInitialState } from "@domain/setup";
import { statPool } from "@domain/queries";
import { CARD_CONTENT } from "@content/index";
import { legalCommands } from "@sim/moves";
import { policySeed } from "@sim/rng";

const linesOfChallenge = (room: any): any[][] =>
  room.challenges ? room.challenges.map((c: any) => c.thresholds) : [room.thresholds];
const req = (t: any) =>
  t.requires ?? { oomph: t.stat === "Oomph" ? t.value : 0, scramble: t.stat === "Scramble" ? t.value : 0 };
const met = (pool: any, t: any) => pool.oomph >= req(t).oomph && pool.scramble >= req(t).scramble;

function classOf(state: any) {
  const room = state.activeRoom;
  if (!room) return { key: "", depth: 0, clears: false };
  const pool = statPool(state);
  let depth = 0;
  let clears = false;
  const key = linesOfChallenge(room)
    .map((ts) => {
      let idx = -1;
      ts.forEach((t: any, i: number) => {
        if (met(pool, t)) {
          idx = i;
          if (t.clears || t.ascends) clears = true;
        }
      });
      depth += idx + 1;
      return idx;
    })
    .join(",");
  return { key, depth, clears };
}

const handCount = (s: any) => s.Red.hand.length + s.Gray.hand.length;

function oracle(start: any, limit = Number(process.env.ORACLE_LIMIT ?? 20000)) {
  const seen = new Set<string>();
  const classes = new Map<string, { depth: number; clears: boolean; minCards: number }>();
  const h0 = handCount(start);
  let nodes = 0;
  let truncated = false;
  const stack = [start];
  while (stack.length) {
    const s = stack.pop();
    const key = [...s.Red.hand, ...s.Gray.hand].map((c: any) => c.id).sort().join("|") + "//" + s.playZone.map((p: any) => p.card.id).sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    if (++nodes > limit) { truncated = true; break; }
    const cls = classOf(s);
    const used = h0 - handCount(s);
    const prev = classes.get(cls.key);
    if (!prev || used < prev.minCards) classes.set(cls.key, { depth: cls.depth, clears: cls.clears, minCards: used });
    for (const cmd of legalCommands(s)) {
      if (cmd.type === "END_PLAY") continue;
      let r: any;
      try { r = execute(s, cmd); } catch { continue; }
      if (!r.ok) continue;
      let t = r.state;
      for (let i = 0; i < 6 && t.pending; i++) {
        const L = legalCommands(t);
        if (!L.length) break;
        const rr = execute(t, L[0]);
        if (!rr.ok) break;
        t = rr.state;
      }
      if (t.phase !== "Play" || t.pending || t.outcome) continue;
      stack.push(t);
    }
  }
  let maxDepth = 0, clearPossible = false, minClearCards = Infinity;
  for (const c of classes.values()) {
    if (c.depth > maxDepth) maxDepth = c.depth;
    if (c.clears) { clearPossible = true; minClearCards = Math.min(minClearCards, c.minCards); }
  }
  return { classes, maxDepth, clearPossible, minClearCards, nodes, truncated };
}

const statSum = (c: any) => c.oomph + c.scramble;

function track(doOracle: boolean) {
  const turns: any[] = [];
  let cur: any = null;
  const rewards: any[] = [];
  const rooms: any[] = [];
  let lastReveal: Record<string, any[]> = {};
  let scraps = 0, starterScraps = 0, declined = 0;
  return {
    step(before: any, cmd: any, after: any, events: any[]) {
      if (cmd.type === "CHOOSE_ROOM" && before.pending?.options) {
        const opts = before.pending.options;
        const chosen = opts.find((r: any) => r.id === cmd.roomId);
        const ease = (r: any) => Math.min(...linesOfChallenge(r).flat().filter((t: any) => t.clears || t.ascends).map((t: any) => req(t).oomph + req(t).scramble));
        rooms.push({
          floor: before.floor, turn: before.turn,
          options: opts.map((r: any) => `${r.name}[${r.kind}${(r.keywords ?? []).length ? ":" + r.keywords.join("+") : ""}] need ${ease(r)}`),
          chosen: chosen?.name, chosenKind: chosen?.kind,
          stairOffered: opts.some((r: any) => r.kind === "stairwell"),
          tookStair: chosen?.kind === "stairwell",
          tookEasiest: chosen ? ease(chosen) === Math.min(...opts.map(ease)) : null,
          forced: opts.length === 1 || opts.some((r: any) => (r.keywords ?? []).includes("Ambush")),
        });
      }
      if (cmd.type === "END_PLAY" && cur) {
        const cls = classOf(before);
        cur.actual = cls;
        cur.used = cur.h0 - handCount(before);
        cur.pool = statPool(before);
      }
      for (const e of events) {
        if (e.type === "ROOM_FLIPPED") {
          cur = { floor: before.floor, turn: after.turn, room: e.room?.name, kind: e.room?.kind, fled: false, cleared: false, ascended: false, played: {}, paid: 0, exhausted: 0 };
        }
        if (e.type === "REWARD_REVEALED") lastReveal[e.character] = e.cards;
        if (e.type === "REWARD_TAKEN") {
          const shown = lastReveal[e.character];
          if (shown && e.card) {
            const eff = (c: any) => statSum(c) / (1 + c.cost);
            rewards.push({
              shown: shown.map((c: any) => `${c.name}(${c.cost}:${c.oomph}/${c.scramble}${c.rarity ? " " + c.rarity : ""})`), took: e.card.name,
              tookMaxStat: statSum(e.card) === Math.max(...shown.map(statSum)),
              tookMaxEff: eff(e.card) === Math.max(...shown.map(eff)),
              tookMaxRarity: ["Fine", "Cool", "Woah"].indexOf(e.card.rarity) === Math.max(...shown.map((c: any) => ["Fine", "Cool", "Woah"].indexOf(c.rarity))),
            });
          } else rewards.push({ took: e.card?.name ?? "?" });
        }
        if (e.type === "REWARD_DECLINED") declined++;
        if (e.type === "CARD_SCRAPPED") { scraps++; if (e.card?.starter) starterScraps++; }
        if (!cur) continue;
        if (e.type === "CARD_PLAYED") cur.played[e.character] = (cur.played[e.character] ?? 0) + 1;
        else if (e.type === "COST_PAID") cur.paid += (e.cards ?? []).length;
        else if (e.type === "CARD_EXHAUSTED") cur.exhausted++;
        else if (e.type === "ROOM_FLED") cur.fled = true;
        else if (e.type === "ROOM_CLEARED") cur.cleared = true;
        else if (e.type === "FLOOR_CLEARED") cur.ascended = true;
        else if (e.type === "TURN_ENDED" || e.type === "GAME_OVER") {
          cur.handLeft = handCount(after);
          turns.push(cur);
          cur = null;
        }
      }
      if (cur && cur.h0 === undefined && after.phase === "Play" && !after.pending && after.playZone.length === 0) {
        cur.h0 = handCount(after);
        cur.hands = [after.Red.hand.length, after.Gray.hand.length];
        if (doOracle && cur.h0 <= 14) {
          const o = oracle(after);
          cur.oracle = { maxDepth: o.maxDepth, clearPossible: o.clearPossible, minClearCards: o.minClearCards === Infinity ? null : o.minClearCards, nodes: o.nodes, truncated: o.truncated, classes: Object.fromEntries(o.classes) };
        }
      }
    },
    done(final: any) {
      if (cur) { cur.handLeft = handCount(final); turns.push(cur); }
      for (const t of turns) {
        if (t.oracle && t.actual) {
          const c = t.oracle.classes[t.actual.key];
          t.verdict = t.fled
            ? (t.oracle.clearPossible ? "missed-clear" : "forced-flee")
            : (t.actual.depth >= t.oracle.maxDepth ? "max-line" : "underplayed");
          t.overpay = !t.fled && c ? Math.max(0, t.used - c.minCards) : null;
          delete t.oracle.classes;
        }
      }
      return { outcome: final.outcome ?? null, floor: final.floor, turn: final.turn, turns, rewards, rooms, scraps, starterScraps, declined,
        live: { Red: final.Red.deck.length + final.Red.hand.length + final.Red.discard.length, Gray: final.Gray.deck.length + final.Gray.hand.length + final.Gray.discard.length },
        exhausted: { Red: final.Red.exhaust?.length ?? null, Gray: final.Gray.exhaust?.length ?? null } };
    },
  };
}

const [mode, ...rest] = process.argv.slice(2);

if (mode === "replay") {
  const file = JSON.parse(readFileSync(rest[0], "utf8"));
  const setup = file.run.simplified === undefined ? {} : { simplified: file.run.simplified };
  let [state] = createInitialState(file.run.seed, CARD_CONTENT, setup);
  const tr = track(true);
  let failedAt: any = null;
  file.run.commands.forEach((cmd: any, i: number) => {
    if (failedAt !== null) return;
    let r: any;
    try { r = execute(state, cmd); } catch (err) { failedAt = { index: i, error: String(err) }; return; }
    if (!r.ok) { failedAt = { index: i, error: r.reason.message }; return; }
    tr.step(state, cmd, r.state, r.events);
    state = r.state;
  });
  const out = tr.done(state);
  console.log(JSON.stringify({ file: rest[0], seed: file.run.seed, commands: file.run.commands.length, failedAt,
    matches: { floor: file.floor === state.floor, turn: file.turn === state.turn, outcome: (file.outcome ?? null) === (state.outcome ?? null), phase: file.phase === state.phase },
    recorded: { floor: file.floor, turn: file.turn, outcome: file.outcome }, ...out }));
} else if (mode === "model") {
  const { noviceAt, novicePolicy, LEVELS } = await import("@sim/players/novice/index");
  const [level, fromS, nS, maxTurnsS, oracleRunsS, overridesS] = rest;
  const from = Number(fromS), n = Number(nS), maxTurns = Number(maxTurnsS ?? 0) || Infinity, oracleRuns = Number(oracleRunsS ?? 0);
  const policy = overridesS ? novicePolicy({ ...LEVELS[level], ...JSON.parse(overridesS) }, level) : noviceAt(level);
  for (let i = 0; i < n; i++) {
    const seed = from + i;
    let [state] = createInitialState(seed, CARD_CONTENT);
    let rng = policySeed(seed);
    const tr = track(i < oracleRuns);
    let stopped = "Budget", count = 0;
    const t0 = Date.now();
    while (count < 5000) {
      if (state.phase === "GameOver") { stopped = "GameOver"; break; }
      if (state.turn > maxTurns || (state.turn === maxTurns && state.phase === "Turn Start" && !state.pending && count > 0 && legalCommands(state).some((c: any) => c.type === "FLIP_ROOM"))) { stopped = "TurnLimit"; break; }
      const L = legalCommands(state);
      if (!L.length) { stopped = "NoLegalMove"; break; }
      let cmd: any, next: any;
      try { [cmd, next] = policy.choose(state, L, rng); } catch (err) { stopped = "PolicyThrew:" + String(err); break; }
      rng = next;
      const r = execute(state, cmd);
      if (!r.ok) { stopped = "Rejected:" + r.reason.message; break; }
      tr.step(state, cmd, r.state, r.events);
      state = r.state;
      count++;
    }
    console.log(JSON.stringify({ seed, level, stopped, commands: count, ms: Date.now() - t0, ...tr.done(state) }));
  }
}
