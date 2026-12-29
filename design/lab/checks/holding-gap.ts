/* The holding gap, measured: what the blind agent playtesters did with Good
 * Stuff that prints a `Holding:` stat line, next to what each bot does.
 *
 *   cd app && node_modules/.bin/tsx --tsconfig tsconfig.json ../design/lab/checks/holding-gap.ts agents
 *   cd app && node_modules/.bin/tsx --tsconfig tsconfig.json ../design/lab/checks/holding-gap.ts bots <ruleset> <player> <from> <count>
 *   cd app && node_modules/.bin/tsx --tsconfig tsconfig.json ../design/lab/checks/holding-gap.ts agree <player>
 *
 * `agents` replays the three run files in blind-playtests/ under their rule
 * sets. `bots` plays a player over seeds. Both print one table per source:
 * a row per floor. `agree` walks the three agent runs and, at each agent
 * decision of a kind, asks the player what it would do in the same state.
 *
 * Everything is read off the engine's states, events and queries.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { execute } from "../../../app/src/domain/engine";
import { allThresholds, metThresholds, statPool } from "../../../app/src/domain/queries";
import type { Card, Character, Command, DomainEvent, GameState } from "../../../app/src/domain/types";
import { CHARACTERS, playerOf } from "../../../app/src/domain/verbs";
import { startGame } from "../../../app/src/lab/engineAdapter";
import { createPlayer, parsePlayerSpec } from "../../../app/src/lab/players";
import type { ResolvedRuleset } from "../../../app/src/lab/ruleset";
import { legalCommands } from "../../../app/src/sim/moves";
import type { Policy } from "../../../app/src/sim/policy";
import { policySeed } from "../../../app/src/sim/rng";
import { loadRulesetFile, REPO } from "../../../app/src/cli/lab/loadRuleset";

/** Good Stuff whose `Holding:` line adds a stat: the cards the agents kept in hand. */
const holds = (card: Card): boolean => card.kind === "good_stuff" && /Holding:\s*\+\d/.test(card.text);

interface FloorRow {
  turns: number;
  clears: number;
  flees: number;
  /** Summed over turns, read as Play begins and nothing is played. */
  heldCards: number;
  heldOomph: number;
  heldScramble: number;
  /** Holding cards the pair owns anywhere (hand, deck, discard), summed over turns. */
  ownedHolding: number;
  /** Turns on which the pool met a Clear line before any card was played. */
  clearBeforePlay: number;
  played: number;
  holdingPlayed: number;
  holdingPaid: number;
  holdingDiscarded: number;
  holdingExhausted: number;
  holdingScrapped: number;
  gsOffered: number;
  gsTaken: number;
  gsHoldingOffered: number;
  gsHoldingTaken: number;
  luOffered: number;
  luTaken: number;
  /** Rooms entered whose best line pays Good Stuff, and rooms revealed that do. */
  gsRoomsEntered: number;
  gsRoomsCleared: number;
  /** Clear turns on which a paying line was left unmet. */
  linesMet: number;
  linesPrinted: number;
}

const blank = (): FloorRow => ({
  turns: 0, clears: 0, flees: 0, heldCards: 0, heldOomph: 0, heldScramble: 0, ownedHolding: 0, clearBeforePlay: 0,
  played: 0, holdingPlayed: 0, holdingPaid: 0, holdingDiscarded: 0, holdingExhausted: 0, holdingScrapped: 0,
  gsOffered: 0, gsTaken: 0, gsHoldingOffered: 0, gsHoldingTaken: 0, luOffered: 0, luTaken: 0,
  gsRoomsEntered: 0, gsRoomsCleared: 0, linesMet: 0, linesPrinted: 0,
});

export interface Trace {
  readonly outcome: string;
  readonly floor: number;
  readonly turns: number;
  readonly floors: Map<number, FloorRow>;
  readonly gsSources: Map<string, number>;
}

const ownedHolding = (state: GameState): number =>
  CHARACTERS.reduce((n, c) => {
    const p = playerOf(state, c);
    return n + [...p.hand, ...p.deck, ...p.discard].filter(holds).length;
  }, 0);

const paysGoodStuff = (state: GameState): boolean =>
  state.activeRoom !== null && allThresholds(state.activeRoom).some((t) => t.effects.some((e) => e.type === "TakeGoodStuff"));

/** Folds a run, asking `next` for each command, and counts as it goes. */
export function trace(initial: GameState, next: (state: GameState) => Command | null, max = 6000): Trace {
  const floors = new Map<number, FloorRow>();
  const gsSources = new Map<string, number>();
  const rowOf = (floor: number): FloorRow => {
    let row = floors.get(floor);
    if (!row) floors.set(floor, (row = blank()));
    return row;
  };
  let state = initial;
  let playSeenTurn = -1;
  let turnFloor = state.floor;
  for (let i = 0; i < max && state.phase !== "GameOver"; i++) {
    if (state.phase === "Play" && state.pending === null && playSeenTurn !== state.turn && state.playZone.length === 0) {
      playSeenTurn = state.turn;
      turnFloor = state.floor;
      const row = rowOf(turnFloor);
      const pool = statPool(state);
      row.turns += 1;
      row.heldCards += CHARACTERS.reduce((n, c) => n + playerOf(state, c).hand.filter(holds).length, 0);
      row.heldOomph += pool.oomph;
      row.heldScramble += pool.scramble;
      row.ownedHolding += ownedHolding(state);
      if (metThresholds(state).some((t) => t.clears)) row.clearBeforePlay += 1;
      if (paysGoodStuff(state)) row.gsRoomsEntered += 1;
    }
    const command = next(state);
    if (command === null) break;
    const before = state;
    const result = execute(state, command);
    if (!result.ok) throw new Error(`refused at ${String(i)}: ${command.type}: ${result.reason.message}`);
    const row = rowOf(turnFloor);
    const pending = before.pending;
    if (pending?.kind === "ChooseGoodStuff" && command.type === "CHOOSE_CARDS") {
      row.gsOffered += 1;
      if (pending.options.some(holds)) row.gsHoldingOffered += 1;
      if (command.cardIds.length > 0) {
        row.gsTaken += 1;
        if (pending.options.some((c) => holds(c) && command.cardIds.includes(c.id))) row.gsHoldingTaken += 1;
      }
    }
    if (pending?.kind === "TakeReward" && command.type === "TAKE_REWARD") {
      row.luOffered += 1;
      if (command.cardId !== null) row.luTaken += 1;
    }
    if (command.type === "END_PLAY" && before.activeRoom) {
      const lines = allThresholds(before.activeRoom);
      const met = metThresholds(before);
      if (met.some((t) => t.clears)) {
        row.linesPrinted += lines.length;
        row.linesMet += met.length;
        if (paysGoodStuff(before)) row.gsRoomsCleared += 1;
      }
    }
    for (const event of result.events as readonly DomainEvent[]) {
      switch (event.type) {
        case "CARD_PLAYED":
          row.played += 1;
          if (holds(event.card)) row.holdingPlayed += 1;
          break;
        case "COST_PAID":
          row.holdingPaid += event.cards.filter(holds).length;
          break;
        case "CARD_DISCARDED":
          if (event.from === "hand" && holds(event.card)) row.holdingDiscarded += 1;
          break;
        case "CARD_EXHAUSTED":
          if (holds(event.card)) row.holdingExhausted += 1;
          break;
        case "CARD_SCRAPPED":
          if (holds(event.card)) row.holdingScrapped += 1;
          break;
        case "ROOM_CLEARED":
          row.clears += 1;
          break;
        case "ROOM_FLED":
          row.flees += 1;
          break;
        case "GOOD_STUFF_REVEALED": {
          const key = `F${String(before.floor)} ${before.activeRoom?.name ?? before.resolution?.room.name ?? "?"}`;
          gsSources.set(key, (gsSources.get(key) ?? 0) + 1);
          break;
        }
        default:
          break;
      }
    }
    state = result.state;
  }
  return { outcome: state.outcome ?? "Unfinished", floor: state.floor, turns: state.turn, floors, gsSources };
}

const f1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : "-");
const pct = (a: number, b: number): string => (b === 0 ? "-" : `${String(Math.round((100 * a) / b))}%`);

export function table(traces: readonly Trace[]): string {
  const sum = new Map<number, FloorRow>();
  const runsOn = new Map<number, number>();
  for (const t of traces) {
    for (const [floor, row] of t.floors) {
      runsOn.set(floor, (runsOn.get(floor) ?? 0) + 1);
      const s = sum.get(floor) ?? blank();
      for (const key of Object.keys(row) as (keyof FloorRow)[]) s[key] += row[key];
      sum.set(floor, s);
    }
  }
  const head =
    "| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |";
  const lines = [head, head.replace(/[^|]+/g, " --- ")];
  for (const floor of [...sum.keys()].sort((a, b) => a - b)) {
    const r = sum.get(floor) as FloorRow;
    const n = runsOn.get(floor) ?? 1;
    lines.push(
      `| ${String(floor)} | ${String(n)} | ${f1(r.turns / n)} | ${pct(r.flees, r.clears + r.flees)} | ${f1(r.ownedHolding / r.turns)} | ${f1(r.heldCards / r.turns)} | ${f1(r.heldOomph / r.turns)} / ${f1(r.heldScramble / r.turns)} | ${pct(r.clearBeforePlay, r.turns)} | ${f1(r.played / r.turns)} | ${f1(r.holdingPlayed / n)} | ${f1(r.holdingPaid / n)} | ${f1(r.holdingDiscarded / n)} | ${f1(r.holdingExhausted / n)} | ${f1(r.gsTaken / n)}/${f1(r.gsOffered / n)} | ${f1(r.gsHoldingTaken / n)}/${f1(r.gsHoldingOffered / n)} | ${f1(r.luTaken / n)}/${f1(r.luOffered / n)} | ${pct(r.linesMet, r.linesPrinted)} |`,
    );
  }
  return lines.join("\n");
}

interface AgentRun {
  readonly ruleset: { readonly id: string };
  readonly run: { readonly seed: number; readonly commands: readonly Command[] };
}

export const AGENT_RUNS = ["p-roof-half-770004", "d-chain-770001", "a-numbers-770002"] as const;

export function loadAgentRun(name: string): { run: AgentRun; ruleset: ResolvedRuleset } {
  const run = JSON.parse(readFileSync(join(REPO, "design/lab/checks/blind-playtests", `${name}.json`), "utf8")) as AgentRun;
  return { run, ruleset: loadRulesetFile(run.ruleset.id) };
}

function botTrace(seed: number, policy: Policy, ruleset: ResolvedRuleset): Trace {
  const [initial] = startGame(seed, ruleset.content, ruleset.rules);
  let rng = policySeed(seed);
  return trace(initial, (state) => {
    const legal = legalCommands(state);
    if (legal.length === 0) return null;
    const [command, next] = policy.choose(state, legal, rng);
    rng = next;
    return command;
  });
}

/* What kind of move a command is, for the agreement count. */
type Kind = "play-holding" | "play" | "end-clear" | "end-flee" | "lu-take" | "lu-skip" | "gs-take" | "gs-skip" | "room" | "other";

function kindOf(state: GameState, command: Command): Kind {
  switch (command.type) {
    case "PLAY_CARD": {
      const card = playerOf(state, command.character).hand.find((c) => c.id === command.cardId);
      return card && holds(card) ? "play-holding" : "play";
    }
    case "END_PLAY":
      return metThresholds(state).some((t) => t.clears) ? "end-clear" : "end-flee";
    case "TAKE_REWARD":
      return command.cardId === null ? "lu-skip" : "lu-take";
    case "CHOOSE_CARDS":
      if (state.pending?.kind === "ChooseGoodStuff") return command.cardIds.length > 0 ? "gs-take" : "gs-skip";
      return "other";
    case "CHOOSE_ROOM":
    case "GO_TO_STAIRWELL":
      return "room";
    default:
      return "other";
  }
}

/** Does this command take a held-stat card out of a hand, by playing it or paying with it? */
function spendsHolding(state: GameState, command: Command): boolean {
  if (command.type !== "PLAY_CARD") return false;
  const hand = [...state.Red.hand, ...state.Gray.hand];
  return [command.cardId, ...command.payWith].some((id) => {
    const card = hand.find((c) => c.id === id);
    return card !== undefined && holds(card);
  });
}

/**
 * The player's own Play phase from the table the agent stood at: how it ends,
 * how many cards it plays, and whether it spends a held-stat card.
 */
function ownTurn(policy: Policy, start: GameState, rng: number): { end: Kind; plays: number; spent: boolean } {
  let s = start;
  let r = rng;
  let plays = 0;
  let spent = false;
  for (let i = 0; i < 300 && s.phase === "Play"; i++) {
    const [c, next] = policy.choose(s, legalCommands(s), r);
    r = next;
    if (c.type === "END_PLAY") return { end: kindOf(s, c), plays, spent };
    if (c.type === "PLAY_CARD") plays += 1;
    if (spendsHolding(s, c)) spent = true;
    const res = execute(s, c);
    if (!res.ok) throw new Error(res.reason.message);
    s = res.state;
  }
  return { end: "other", plays, spent };
}

function agree(playerText: string): void {
  const total = new Map<string, [number, number]>();
  const add = (into: Map<string, [number, number]>, key: string, same: boolean): void => {
    const e = into.get(key) ?? [0, 0];
    e[1] += 1;
    if (same) e[0] += 1;
    into.set(key, e);
  };
  for (const name of AGENT_RUNS) {
    const { run, ruleset } = loadAgentRun(name);
    const policy = createPlayer(parsePlayerSpec(playerText), ruleset.content, ruleset.rules);
    let [state] = startGame(run.run.seed, ruleset.content, ruleset.rules);
    const rng = policySeed(run.run.seed);
    const here = new Map<string, [number, number]>();
    const both = (key: string, same: boolean): void => {
      add(here, key, same);
      add(total, key, same);
    };
    let turnSeen = -1;
    let own: { end: Kind; plays: number; spent: boolean } | null = null;
    let agentPlays = 0;
    let agentSpent = false;
    let ownPlays = 0;
    let turns = 0;
    for (const command of run.run.commands) {
      if (state.phase === "Play" && state.pending === null && state.playZone.length === 0 && turnSeen !== state.turn) {
        turnSeen = state.turn;
        own = ownTurn(policy, state, rng);
        ownPlays += own.plays;
        agentSpent = false;
        turns += 1;
      }
      const kind = kindOf(state, command);
      if (command.type === "PLAY_CARD") agentPlays += 1;
      if (spendsHolding(state, command)) agentSpent = true;
      if ((kind === "end-clear" || kind === "end-flee") && own) {
        both("turn ends the same way (Clear or Flee)", own.end === kind);
        both("held-stat cards: kept all turn, or spent, the same", own.spent === agentSpent);
        own = null;
      } else if (kind === "lu-take" || kind === "lu-skip" || kind === "gs-take" || kind === "gs-skip" || kind === "room") {
        const [mine] = policy.choose(state, legalCommands(state), rng);
        if (kind === "room") {
          const id = (c: Command): unknown => (c as { roomId?: unknown }).roomId;
          both("same room entered", mine.type === command.type && id(mine) === id(command));
          const pending = state.pending;
          if (pending?.kind === "ChooseRoom" && pending.options.some((r) => r.kind === "stairwell") && pending.options.length > 1) {
            const up = (c: Command): boolean => pending.options.find((r) => r.id === id(c))?.kind === "stairwell";
            both("Stairwell on the table: go up or not, the same", up(mine) === up(command));
          }
        } else if (kind === "lu-take" || kind === "lu-skip") {
          both(`Level Up the agent ${kind === "lu-take" ? "took" : "skipped"}: same`, kindOf(state, mine) === kind);
          both("Level Up: take or skip, the same", kindOf(state, mine) === kind);
          if (kind === "lu-take" && kindOf(state, mine) === "lu-take") {
            both("Level Up both took: the same card", (mine as { cardId?: unknown }).cardId === (command as { cardId?: unknown }).cardId);
          }
        } else {
          both("Good Stuff: take or skip, the same", kindOf(state, mine) === kind);
          if (kind === "gs-take" && kindOf(state, mine) === "gs-take") {
            const pick = (c: Command): unknown => (c as { cardIds?: readonly unknown[] }).cardIds?.[0];
            const nameOf = (c: Command): string | undefined =>
              state.pending?.kind === "ChooseGoodStuff" ? state.pending.options.find((o) => o.id === pick(c))?.name : undefined;
            both("Good Stuff both took: the same card", nameOf(mine) === nameOf(command));
          }
        }
      }
      const result = execute(state, command);
      if (!result.ok) throw new Error(`replay refused: ${result.reason.message}`);
      state = result.state;
    }
    console.log(`\n### ${name}: ${playerText} at the agent's decisions\n`);
    console.log(`cards played over ${String(turns)} turns: agent ${String(agentPlays)}, ${playerText} from the same turn starts ${String(ownPlays)}\n`);
    console.log("| Decision | same | of |\n| --- | --- | --- |");
    for (const [k, [same, n]] of [...here].sort()) console.log(`| ${k} | ${String(same)} | ${String(n)} |`);
  }
  console.log(`\n### all three runs\n`);
  console.log("| Decision | same | of | share |\n| --- | --- | --- | --- |");
  for (const [k, [same, n]] of [...total].sort()) console.log(`| ${k} | ${String(same)} | ${String(n)} | ${pct(same, n)} |`);
}

function main(): void {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "agents") {
    for (const name of AGENT_RUNS) {
      const { run, ruleset } = loadAgentRun(name);
      const [initial] = startGame(run.run.seed, ruleset.content, ruleset.rules);
      let i = 0;
      const t = trace(initial, () => run.run.commands[i++] ?? null);
      console.log(`\n### agent ${name}: ${t.outcome}, turn ${String(t.turns)}\n`);
      console.log(table([t]));
      console.log(`\nGood Stuff spreads by room: ${[...t.gsSources].map(([k, v]) => `${k} x${String(v)}`).join("; ")}`);
    }
  } else if (mode === "bots") {
    const [rulesetId = "p-roof-half", playerText = "novice:careful", from = "21000", count = "50"] = rest;
    const ruleset = loadRulesetFile(rulesetId);
    const spec = parsePlayerSpec(playerText);
    const traces: Trace[] = [];
    const started = Date.now();
    for (let seed = Number(from); seed < Number(from) + Number(count); seed++) {
      traces.push(botTrace(seed, createPlayer(spec, ruleset.content, ruleset.rules), ruleset));
    }
    const wins = traces.filter((t) => t.outcome === "Victory").length;
    console.log(`\n### ${playerText} on ${rulesetId}, seeds ${from}+${count}: ${String(wins)}/${String(traces.length)} won, ${f1((Date.now() - started) / 1000 / traces.length)} s/run\n`);
    console.log(table(traces));
    const sources = new Map<string, number>();
    for (const t of traces) for (const [k, v] of t.gsSources) sources.set(k.replace(/^F\d+ /, ""), (sources.get(k.replace(/^F\d+ /, "")) ?? 0) + v);
    console.log(`\nGood Stuff spreads per run, top rooms: ${[...sources].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${f1(v / traces.length)}`).join("; ")}`);
  } else if (mode === "agree") {
    agree(rest[0] ?? "holder");
  } else {
    console.error("usage: holding-gap.ts agents | bots <ruleset> <player> <from> <count> | agree <player>");
    process.exit(2);
  }
}

main();
