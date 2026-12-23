/* Turn capacity: what a turn could have done, not what the bot did.
 *
 * A turn-start is the state when a Play phase begins, hands drawn and the room
 * entered. From it `capacity` searches every legal line of play, with the decks
 * in the order they lie, and records the best Oomph, best Scramble, best "both"
 * (the highest value both stats reach on one line), whether any line Clears the
 * room, and the pools no other pool beats on both stats.
 *
 * The recorder folds turn-starts into a per-floor summary off
 * `RunOptions.onStep`. Nothing here reads a file or a clock.
 */

import { execute } from "@domain/engine";
import type { CardContent } from "@domain/printed";
import { metThresholds, statPool, thresholdLines } from "@domain/queries";
import { tierOf } from "@domain/setup";
import type { Command, DomainEvent, GameState, PlayerState } from "@domain/types";
import { legalCommands } from "./moves";

/** Engine calls one search may spend. About a fifth of searches hit it; those are lower bounds. */
export const DEFAULT_SEARCH_LIMIT = 60_000;
/** Turn-starts measured per floor, per run, counting from the floor's first. */
export const DEFAULT_TURNS_PER_FLOOR = 8;

export interface CapacityOptions {
  readonly limit: number;
  readonly turns: number;
}

export const DEFAULT_CAPACITY: CapacityOptions = {
  limit: DEFAULT_SEARCH_LIMIT,
  turns: DEFAULT_TURNS_PER_FLOOR,
};

export interface PoolPoint {
  readonly oomph: number;
  readonly scramble: number;
}

export interface TurnCapacity {
  readonly oomph: number;
  readonly scramble: number;
  readonly both: number;
  readonly clearable: boolean;
  /** The search stopped at its limit, so every number here is a lower bound. */
  readonly hitLimit: boolean;
  /** The pools no other pool beats on both stats. */
  readonly front: readonly PoolPoint[];
}

/* ------------------------------------------------------------ the search */

const idsOf = (cards: readonly { readonly id: string }[]): string => cards.map((c) => c.id).join(",");

const playerKey = (p: PlayerState): string =>
  `${idsOf(p.hand)}|${idsOf(p.deck)}|${idsOf(p.discard)}|${idsOf(p.exhaust)}|${String(p.down)}|${String(p.drewThisTurn)}`;

/** Everything a Play-phase line can change: hands, deck order, discards, play zone, pool, pending, this turn. */
function keyOf(s: GameState): string {
  return [
    playerKey(s.Red),
    playerKey(s.Gray),
    s.playZone.map((p) => `${p.owner}:${p.card.id}`).join(","),
    idsOf(s.scrapyard),
    s.activeRoom?.id ?? "",
    JSON.stringify([s.pending, s.unfinishedPlay, s.resolution, s.thisTurn]),
  ].join("#");
}

const dominates = (a: PoolPoint, b: PoolPoint): boolean => a.oomph >= b.oomph && a.scramble >= b.scramble;

function addToFront(front: PoolPoint[], point: PoolPoint): void {
  if (front.some((f) => dominates(f, point))) return;
  for (let i = front.length - 1; i >= 0; i--) {
    if (dominates(point, front[i]!)) front.splice(i, 1);
  }
  front.push(point);
}

/**
 * Depth-first over `legalCommands` and `execute`, leaving out `END_PLAY`,
 * skipping states seen before. `limit` is the number of engine calls.
 */
export function capacity(start: GameState, limit: number): TurnCapacity {
  const seen = new Set<string>();
  const front: PoolPoint[] = [];
  let oomph = 0;
  let scramble = 0;
  let both = 0;
  let clearable = false;
  let hitLimit = false;
  const stack = [start];
  let calls = 0;
  while (stack.length > 0) {
    const s = stack.pop()!;
    if (s.phase !== "Play") continue;
    const key = keyOf(s);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!s.pending) {
      const pool = statPool(s);
      addToFront(front, { oomph: pool.oomph, scramble: pool.scramble });
      oomph = Math.max(oomph, pool.oomph);
      scramble = Math.max(scramble, pool.scramble);
      both = Math.max(both, Math.min(pool.oomph, pool.scramble));
      if (metThresholds(s).some((t) => t.clears)) clearable = true;
    }
    if (calls >= limit) {
      hitLimit = true;
      break;
    }
    for (const command of legalCommands(s)) {
      if (command.type === "END_PLAY") continue;
      const r = execute(s, command);
      calls++;
      if (r.ok) stack.push(r.state);
    }
  }
  return { oomph, scramble, both, clearable, hitLimit, front };
}

/* ------------------------------------------------------------ the summary */

export interface Spread {
  readonly p50: number;
  readonly p90: number;
}

export interface ReachRow {
  /** The line as printed, e.g. "Scramble 8" or "Oomph 4 + Scramble 3". */
  readonly label: string;
  readonly requires: PoolPoint;
  /** Turn-starts with a pool that meets the line. */
  readonly reached: number;
  readonly rate: number;
}

/** One run's turn-starts on a floor, kept so two reports can be compared seed by seed. */
export interface SeedTally {
  readonly seed: number;
  readonly turnStarts: number;
  readonly clearable: number;
}

export interface FloorCapacity {
  readonly floor: number;
  readonly turnStarts: number;
  readonly clearable: number;
  readonly clearableShare: number;
  readonly botCleared: number;
  readonly botClearedShare: number;
  readonly oomph: Spread;
  readonly scramble: Spread;
  readonly both: Spread;
  readonly reach: readonly ReachRow[];
  /** Searches that stopped at the limit: their numbers are lower bounds. */
  readonly hitLimit: number;
  readonly seeds: readonly SeedTally[];
}

export interface CapacityReport {
  readonly limit: number;
  readonly turns: number;
  readonly floors: readonly FloorCapacity[];
}

/** Nearest-rank percentile; 0 for no values. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)]!;
}

const spreadOf = (values: readonly number[]): Spread => ({
  p50: percentile(values, 0.5),
  p90: percentile(values, 0.9),
});

interface TurnRecord {
  readonly floor: number;
  readonly result: TurnCapacity;
  botCleared: boolean;
}

/** The distinct stat lines printed on a floor's rooms, labelled as printed. */
export function linesOnFloor(
  content: CardContent,
  floor: number,
): readonly { readonly label: string; readonly requires: PoolPoint }[] {
  const tier = tierOf(floor);
  const lines = new Map<string, PoolPoint>();
  for (const room of content.rooms) {
    if (room.tier !== tier) continue;
    for (const challenge of room.challenges) {
      for (const threshold of challenge.thresholds) {
        const parts = thresholdLines(threshold);
        if (parts.length === 0) continue;
        lines.set(parts.map((p) => `${p.stat} ${String(p.required)}`).join(" + "), {
          oomph: threshold.requires.oomph,
          scramble: threshold.requires.scramble,
        });
      }
    }
  }
  return [...lines.entries()]
    .map(([label, requires]) => ({ label, requires }))
    .sort(
      (a, b) =>
        a.requires.oomph + a.requires.scramble - (b.requires.oomph + b.requires.scramble) ||
        a.label.localeCompare(b.label),
    );
}

export class CapacityRecorder {
  private readonly records: TurnRecord[] = [];
  private readonly seedTallies = new Map<number, Map<number, { turnStarts: number; clearable: number }>>();
  private runTurns = new Map<number, number>();
  private current: TurnRecord | null = null;
  private seed = 0;

  constructor(private readonly options: CapacityOptions) {}

  startRun(seed: number): void {
    this.seed = seed;
    this.runTurns = new Map();
    this.current = null;
  }

  onStep(before: GameState, _command: Command, after: GameState, events: readonly DomainEvent[]): void {
    if (this.current && events.some((e) => e.type === "ROOM_CLEARED")) this.current.botCleared = true;
    if (before.phase === "Play" || after.phase !== "Play") return;
    const measured = this.runTurns.get(after.floor) ?? 0;
    if (measured >= this.options.turns) {
      this.current = null;
      return;
    }
    this.runTurns.set(after.floor, measured + 1);
    const result = capacity(after, this.options.limit);
    this.current = { floor: after.floor, result, botCleared: false };
    this.records.push(this.current);
    const byFloor = this.seedTallies.get(this.seed) ?? new Map<number, { turnStarts: number; clearable: number }>();
    const tally = byFloor.get(after.floor) ?? { turnStarts: 0, clearable: 0 };
    tally.turnStarts += 1;
    if (result.clearable) tally.clearable += 1;
    byFloor.set(after.floor, tally);
    this.seedTallies.set(this.seed, byFloor);
  }

  finish(content: CardContent): CapacityReport {
    const floorNumbers = [...new Set(this.records.map((r) => r.floor))].sort((a, b) => a - b);
    const floors = floorNumbers.map((floor): FloorCapacity => {
      const rows = this.records.filter((r) => r.floor === floor);
      const n = rows.length;
      const clearable = rows.filter((r) => r.result.clearable).length;
      const botCleared = rows.filter((r) => r.botCleared).length;
      const reach = linesOnFloor(content, floor).map((line): ReachRow => {
        const reached = rows.filter((r) => r.result.front.some((p) => dominates(p, line.requires))).length;
        return { label: line.label, requires: line.requires, reached, rate: n > 0 ? reached / n : 0 };
      });
      const seeds = [...this.seedTallies.entries()]
        .filter(([, byFloor]) => byFloor.has(floor))
        .map(([seed, byFloor]) => ({ seed, ...byFloor.get(floor)! }))
        .sort((a, b) => a.seed - b.seed);
      return {
        floor,
        turnStarts: n,
        clearable,
        clearableShare: n > 0 ? clearable / n : 0,
        botCleared,
        botClearedShare: n > 0 ? botCleared / n : 0,
        oomph: spreadOf(rows.map((r) => r.result.oomph)),
        scramble: spreadOf(rows.map((r) => r.result.scramble)),
        both: spreadOf(rows.map((r) => r.result.both)),
        reach,
        hitLimit: rows.filter((r) => r.result.hitLimit).length,
        seeds,
      };
    });
    return { limit: this.options.limit, turns: this.options.turns, floors };
  }
}
