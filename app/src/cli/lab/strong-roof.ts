/* Can a given pair of decks beat the Roof? A measuring script, not a player.
 *
 *   node_modules/.bin/tsx --tsconfig tsconfig.json src/cli/lab/strong-roof.ts \
 *     --red "Tag Team,Tag Team,..." --gray "Pivot,Pivot,..." [--hands 200] [--cap 6000] [--from 11000]
 *     [--floor 6] [--play]
 *
 * The two decks are named card by card (any card the list prints, Stuff
 * included). For each of `--hands` shuffles the script sets the team at the
 * start of the floor (default the Roof) with those decks, enters its Stairwell
 * and searches the first turn with `--cap` engine calls for a line that meets
 * the Ascend line. It prints how often one was found. The search sees the
 * deck order of its one shuffle, so this is what a turn could do, an upper
 * bound on what a player who cannot see the deck would do. With `--play` the
 * strong player then plays the floor out honestly, Fleeing and trying again,
 * and the script prints how often that wins.
 */

import { CARD_CONTENT } from "@content/index";
import { execute } from "@domain/engine";
import { statPool } from "@domain/queries";
import { shuffle } from "@domain/rng";
import { createInitialState, mintCard, tierOf } from "@domain/setup";
import type { Card, GameState } from "@domain/types";
import { capacity } from "@sim/capacity";
import { legalCommands } from "@sim/moves";
import { DEFAULT_WEIGHTS, Model } from "@sim/players/strong/model";
import { createStrongPlayer } from "@sim/players/strong/index";
import { searchTurn } from "@sim/players/strong/search";
import { WorthTable } from "@sim/players/strong/values";
import { policySeed } from "@sim/rng";

function flag(name: string): string | undefined {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? process.argv[at + 1] : undefined;
}

function deckOf(list: string, base: number): Card[] {
  return list
    .split(",")
    .map((n) => n.trim())
    .filter((n) => n !== "")
    .map((name, i) => {
      const face = CARD_CONTENT.cards.find((c) => c.name === name);
      if (!face) throw new Error(`no card named ${name}`);
      return mintCard(face, base + i);
    });
}

const red = deckOf(flag("red") ?? "", 500);
const gray = deckOf(flag("gray") ?? "", 700);
const hands = Number(flag("hands") ?? "100");
const cap = Number(flag("cap") ?? "6000");
const from = Number(flag("from") ?? "11000");
const floor = Number(flag("floor") ?? "6");
const play = process.argv.includes("--play");

function startOf(seed: number, red: readonly Card[], gray: readonly Card[]): GameState {
  const [base] = createInitialState(seed, CARD_CONTENT);
  const supply = [...base.roomSupply, ...base.floorDeck];
  const gate = supply.find((r) => r.tier === tierOf(floor) && r.kind === "stairwell");
  if (!gate) throw new Error(`floor ${String(floor)} prints no Stairwell`);
  const [r, s1] = shuffle(red, seed ^ 0x1234);
  const [g, s2] = shuffle(gray, s1);
  const state: GameState = {
    ...base,
    seed: s2,
    floor,
    floorDeck: [gate],
    roomSupply: supply.filter((x) => x.id !== gate.id),
    Red: { ...base.Red, deck: r, hand: [], discard: [], exhaust: [] },
    Gray: { ...base.Gray, deck: g, hand: [], discard: [], exhaust: [] },
  };
  const flipped = execute(state, { type: "FLIP_ROOM" });
  if (!flipped.ok) throw new Error(flipped.reason.message);
  return flipped.state;
}

const model = new Model(new WorthTable(), DEFAULT_WEIGHTS);
const exhaustive = Number(flag("exhaustive") ?? "0");
const climb = Number(flag("climb") ?? "0");

interface Measured {
  readonly firstTurn: number;
  readonly meanPeak: number;
  readonly peaks: readonly number[];
}

/** First-turn search over `hands` shuffles of these decks. */
function measure(r: readonly Card[], g: readonly Card[], n: number): Measured {
  let firstTurn = 0;
  const peaks: number[] = [];
  for (let i = 0; i < n; i++) {
    const found = searchTurn(model, startOf(from + i, r, g), { left: Number.MAX_SAFE_INTEGER }, cap);
    if (found && found.value >= 1e6) firstTurn += 1;
    peaks.push(found ? found.peakBoth : 0);
  }
  return { firstTurn, meanPeak: peaks.reduce((a, b) => a + b, 0) / Math.max(1, n), peaks };
}

const pct = (sorted: readonly number[], p: number): number => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
const started = performance.now();

const runs = Number(flag("runs") ?? "0");
if (runs > 0) {
  // The decks real runs bring: play the strong player from `--from`, and at the first
  // Play phase on `--floor` search that turn the same way (the engine's own deal of that run).
  const budgetName = flag("budget") ?? "default";
  const weights = JSON.parse(flag("weights") ?? "{}") as Record<string, number>;
  const rows: { seed: number; red: number; gray: number; starters: number; bad: number; peak: number; found: boolean }[] = [];
  let arrived = 0;
  for (let i = 0; i < runs; i++) {
    const seed = from + i;
    const player = createStrongPlayer({ budget: budgetName as "default", weights });
    let [s] = createInitialState(seed, CARD_CONTENT);
    let rng = policySeed(seed);
    for (let n = 0; n < 20000 && s.phase !== "GameOver"; n++) {
      if (s.floor === floor && s.phase === "Play") break;
      const legal = legalCommands(s);
      if (legal.length === 0) break;
      const [command, next] = player.choose(s, legal, rng);
      rng = next;
      const r = execute(s, command);
      if (!r.ok) break;
      s = r.state;
    }
    if (s.floor !== floor || s.phase !== "Play") continue;
    arrived += 1;
    const own = (c: "Red" | "Gray"): Card[] => [...s[c].deck, ...s[c].hand, ...s[c].discard, ...s[c].exhaust];
    const all = [...own("Red"), ...own("Gray")];
    const found = searchTurn(model, s, { left: Number.MAX_SAFE_INTEGER }, cap);
    rows.push({
      seed,
      red: own("Red").length,
      gray: own("Gray").length,
      starters: all.filter((c) => c.starter).length,
      bad: all.filter((c) => c.kind === "bad_stuff").length,
      peak: found ? found.peakBoth : 0,
      found: found !== null && found.value >= 1e6,
    });
    if (process.argv.includes("--decks")) console.log(JSON.stringify({ seed, red: own("Red").map((c) => c.name).sort().join(","), gray: own("Gray").map((c) => c.name).sort().join(",") }));
  }
  const peaks = rows.map((r) => r.peak).sort((a, b) => a - b);
  const mean = (f: (r: (typeof rows)[number]) => number): number => Math.round((rows.reduce((n, r) => n + f(r), 0) / Math.max(1, rows.length)) * 10) / 10;
  console.log(
    JSON.stringify({
      floor,
      runs,
      arrived,
      cap,
      lineFound: rows.filter((r) => r.found).length,
      // One number to tune by while wins are rare: an arrival counts for more the nearer its best turn came.
      score: Math.round(rows.reduce((n, r) => n + Math.exp((Math.min(r.peak, 30) - 30) / 4), 0) * 100) / 100,
      bothStatsReached: { mean: mean((r) => r.peak), p10: pct(peaks, 0.1), p50: pct(peaks, 0.5), p90: pct(peaks, 0.9), max: peaks[peaks.length - 1] ?? 0 },
      meanRedCards: mean((r) => r.red),
      meanGrayCards: mean((r) => r.gray),
      meanStarters: mean((r) => r.starters),
      meanBadStuff: mean((r) => r.bad),
      seconds: Math.round((performance.now() - started) / 100) / 10,
    }),
  );
} else if (climb > 0) {
  // Hill-climb the two decks over what the card list prints: add, drop or swap one card at a time.
  const printed = (owner: "Red" | "Gray"): string[] =>
    CARD_CONTENT.cards
      .filter((c) => (c.kind === "player" && c.owner === owner) || c.kind === "good_stuff")
      .flatMap((c) => Array.from({ length: c.count }, () => c.name));
  const minSize = Number(flag("min") ?? "8");
  let decks = { Red: red.map((c) => c.name), Gray: gray.map((c) => c.name) };
  const score = (d: typeof decks): number => {
    const m = measure(deckOf(d.Red.join(","), 500), deckOf(d.Gray.join(","), 700), hands);
    return m.firstTurn * 100 + m.meanPeak;
  };
  let best = score(decks);
  let seed = 12345;
  const rand = (n: number): number => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed % n;
  };
  for (let i = 0; i < climb; i++) {
    const who = rand(2) === 0 ? "Red" : "Gray";
    const deck = [...decks[who]];
    const used = [...decks.Red, ...decks.Gray];
    const free = printed(who).filter((name) => {
      const face = CARD_CONTENT.cards.find((c) => c.name === name);
      return face !== undefined && used.filter((u) => u === name).length < face.count;
    });
    const move = rand(3);
    if (move !== 0 && deck.length > minSize) deck.splice(rand(deck.length), 1);
    if (move !== 1 && free.length > 0) deck.push(free[rand(free.length)] as string);
    if (deck.length < minSize) continue;
    const next = { ...decks, [who]: deck };
    const value = score(next);
    if (value >= best) {
      decks = next;
      best = value;
      console.log(JSON.stringify({ step: i, score: Math.round(value * 10) / 10, red: decks.Red.join(","), gray: decks.Gray.join(",") }));
    }
  }
} else {
  const m = measure(red, gray, hands);
  const sorted = [...m.peaks].sort((a, b) => a - b);
  let exact = 0;
  let hitLimit = 0;
  const boths: number[] = [];
  let played = 0;
  let turnsToWin = 0;
  for (let i = 0; i < hands && (exhaustive > 0 || play); i++) {
    const seed = from + i;
    const start = startOf(seed, red, gray);
    if (exhaustive > 0) {
      // The sim's own exhaustive search: a lower bound when it stops at its limit.
      const c = capacity(start, exhaustive);
      boths.push(c.both);
      if (c.clearable) exact += 1;
      if (c.hitLimit) hitLimit += 1;
    }
    if (play) {
      const player = createStrongPlayer({ budget: { turn: Number(flag("turn") ?? "3000"), ahead: 150, worlds: Number(flag("worlds") ?? "1"), aheadWorlds: 2, gateWorlds: 4 } });
      let s = start;
      let rng = policySeed(seed);
      for (let n = 0; n < 3000 && s.phase !== "GameOver" && s.floor === floor; n++) {
        const legal = legalCommands(s);
        if (legal.length === 0) break;
        const [command, next] = player.choose(s, legal, rng);
        rng = next;
        const r = execute(s, command);
        if (!r.ok) break;
        if (process.env["DBG"]) {
          const name = (id: string): string => [...s.Red.hand, ...s.Gray.hand].find((c) => c.id === id)?.name ?? id;
          const pool = statPool(r.state);
          const c = command as unknown as Record<string, unknown>;
          console.log(
            `t${String(s.turn)} ${command.type} ${typeof c["cardId"] === "string" ? name(c["cardId"]) : ""} pay[${Array.isArray(c["payWith"]) ? (c["payWith"] as string[]).map(name).join(",") : ""}] -> ${String(pool.oomph)}/${String(pool.scramble)} hands ${String(r.state.Red.hand.length)}+${String(r.state.Gray.hand.length)} decks ${String(r.state.Red.deck.length)}+${String(r.state.Gray.deck.length)}`,
          );
        }
        s = r.state;
      }
      if (s.outcome === "Victory" || s.floor > floor) {
        played += 1;
        turnsToWin += s.turn;
      }
    }
  }
  console.log(
    JSON.stringify({
      floor,
      redCards: red.length,
      grayCards: gray.length,
      hands,
      cap,
      firstTurnLineFound: m.firstTurn,
      firstTurnRate: m.firstTurn / hands,
      bothStatsReached: { mean: Math.round(m.meanPeak * 10) / 10, p10: pct(sorted, 0.1), p50: pct(sorted, 0.5), p90: pct(sorted, 0.9), max: sorted[sorted.length - 1] },
      ...(exhaustive > 0
        ? { exhaustiveLimit: exhaustive, exhaustiveClearable: exact, exhaustiveHitLimit: hitLimit, exhaustiveBothMax: Math.max(...boths) }
        : {}),
      ...(play ? { playedOutWins: played, playedOutRate: played / hands, meanTurnsWhenWon: played > 0 ? turnsToWin / played : null } : {}),
      seconds: Math.round((performance.now() - started) / 100) / 10,
    }),
  );
}
