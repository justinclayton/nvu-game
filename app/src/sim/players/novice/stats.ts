/* What a run looked like, counted off the event stream: the behavioural
 * statistics the novice is calibrated on, and the ones a batch reports.
 *
 * Pure: a recorder is fed each accepted command with the events it produced,
 * and hands back one flat record per run.
 */

export interface LooseEvent {
  readonly type: string;
  readonly character?: string | null;
  readonly card?: { readonly kind?: string; readonly starter?: boolean };
}

export interface TurnRow {
  readonly floor: number;
  readonly fled: boolean;
  readonly cleared: boolean;
  readonly ascended: boolean;
  /** Cards put into the play zone this turn, by character. */
  readonly played: Readonly<Record<string, number>>;
  /** Cards discarded to pay, both hands. */
  readonly paid: number;
  /** Cards still in hand when the turn ended, both hands. */
  readonly handLeft: number;
}

export interface RunStats {
  readonly outcome: string;
  readonly floor: number;
  readonly turns: number;
  readonly flees: number;
  /** Turns that followed a Flee, and how many of those were Flees too. */
  readonly afterFlee: number;
  readonly fleeAfterFlee: number;
  /** Flees on a turn where cards had been played. */
  readonly fleesWithPlays: number;
  /** Turns on which both characters played at least one card. */
  readonly bothActed: number;
  readonly turnsByFloor: Readonly<Record<number, number>>;
  readonly fleesByFloor: Readonly<Record<number, number>>;
  readonly cardsPlayed: number;
  readonly cardsPaid: number;
  readonly handLeft: number;
  readonly rewardsTaken: number;
  readonly rewardsDeclined: number;
  readonly startersScrapped: number;
  readonly rows: readonly TurnRow[];
}

interface Sides {
  readonly Red: { readonly hand: readonly unknown[] };
  readonly Gray: { readonly hand: readonly unknown[] };
  readonly floor: number;
  readonly outcome: string | null;
}

export class RunRecorder {
  private rows: TurnRow[] = [];
  private open: { floor: number; fled: boolean; cleared: boolean; ascended: boolean; played: Record<string, number>; paid: number } | null = null;
  private rewardsTaken = 0;
  private rewardsDeclined = 0;
  private startersScrapped = 0;

  /** Feed one accepted command: the state before it, the state after, and its events. */
  step(before: Sides, after: Sides, events: readonly LooseEvent[]): void {
    for (const e of events) {
      if (e.type === "ROOM_FLIPPED") this.begin(before.floor);
      const turn = this.open;
      if (e.type === "REWARD_TAKEN") this.rewardsTaken += 1;
      else if (e.type === "REWARD_DECLINED") this.rewardsDeclined += 1;
      else if (e.type === "CARD_SCRAPPED" && e.card?.starter) this.startersScrapped += 1;
      if (!turn) continue;
      if (e.type === "CARD_PLAYED" && e.character) turn.played[e.character] = (turn.played[e.character] ?? 0) + 1;
      else if (e.type === "COST_PAID") turn.paid += ((e as { cards?: readonly unknown[] }).cards ?? []).length;
      else if (e.type === "ROOM_FLED") turn.fled = true;
      else if (e.type === "ROOM_CLEARED") turn.cleared = true;
      else if (e.type === "FLOOR_CLEARED") turn.ascended = true;
      else if (e.type === "TURN_ENDED" || e.type === "GAME_OVER") this.close(after);
    }
  }

  private begin(floor: number): void {
    this.open = { floor, fled: false, cleared: false, ascended: false, played: {}, paid: 0 };
  }

  private close(after: Sides): void {
    if (!this.open) return;
    this.rows.push({ ...this.open, handLeft: after.Red.hand.length + after.Gray.hand.length });
    this.open = null;
  }

  finish(final: Sides): RunStats {
    this.close(final);
    const rows = this.rows;
    const turnsByFloor: Record<number, number> = {};
    const fleesByFloor: Record<number, number> = {};
    let afterFlee = 0;
    let fleeAfterFlee = 0;
    rows.forEach((row, i) => {
      turnsByFloor[row.floor] = (turnsByFloor[row.floor] ?? 0) + 1;
      if (row.fled) fleesByFloor[row.floor] = (fleesByFloor[row.floor] ?? 0) + 1;
      const prev = rows[i - 1];
      if (prev?.fled) {
        afterFlee += 1;
        if (row.fled) fleeAfterFlee += 1;
      }
    });
    const count = (f: (r: TurnRow) => number) => rows.reduce((sum, r) => sum + f(r), 0);
    const playedIn = (r: TurnRow) => Object.values(r.played).reduce((a, b) => a + b, 0);
    return {
      outcome: final.outcome ?? "Unfinished",
      floor: final.floor,
      turns: rows.length,
      flees: count((r) => Number(r.fled)),
      afterFlee,
      fleeAfterFlee,
      fleesWithPlays: count((r) => Number(r.fled && playedIn(r) > 0)),
      bothActed: count((r) => Number(Object.values(r.played).filter((n) => n > 0).length >= 2)),
      turnsByFloor,
      fleesByFloor,
      cardsPlayed: count(playedIn),
      cardsPaid: count((r) => r.paid),
      handLeft: count((r) => r.handLeft),
      rewardsTaken: this.rewardsTaken,
      rewardsDeclined: this.rewardsDeclined,
      startersScrapped: this.startersScrapped,
      rows,
    };
  }
}

export interface BatchSummary {
  readonly runs: number;
  readonly wins: number;
  readonly winRate: number;
  readonly floorReached: Readonly<Record<number, number>>;
  readonly turnsPerRun: { readonly mean: number; readonly sd: number };
  readonly fleeShare: number;
  readonly fleeShareByFloor: Readonly<Record<number, number>>;
  readonly turnsPerFloor: Readonly<Record<number, number>>;
  readonly fleeAfterFlee: number | null;
  readonly fleeAfterNoFlee: number | null;
  readonly fleesWithPlaysShare: number | null;
  readonly bothActedShare: number;
  readonly cardsPlayedPerTurn: number;
  readonly cardsPaidPerTurn: number;
  readonly handLeftPerTurn: number;
  readonly rewardTakeRate: number | null;
  readonly startersScrappedPerRun: number;
}

const ratio = (a: number, b: number): number | null => (b === 0 ? null : a / b);

export function summarize(runs: readonly RunStats[]): BatchSummary {
  const n = runs.length;
  const sum = (f: (r: RunStats) => number) => runs.reduce((s, r) => s + f(r), 0);
  const turns = sum((r) => r.turns);
  const flees = sum((r) => r.flees);
  const floorReached: Record<number, number> = {};
  const turnsBy: Record<number, number> = {};
  const fleesBy: Record<number, number> = {};
  const visits: Record<number, number> = {};
  for (const r of runs) {
    const key = r.outcome === "Victory" ? 99 : r.floor;
    floorReached[key] = (floorReached[key] ?? 0) + 1;
    for (const [f, t] of Object.entries(r.turnsByFloor)) {
      turnsBy[Number(f)] = (turnsBy[Number(f)] ?? 0) + t;
      visits[Number(f)] = (visits[Number(f)] ?? 0) + 1;
    }
    for (const [f, t] of Object.entries(r.fleesByFloor)) fleesBy[Number(f)] = (fleesBy[Number(f)] ?? 0) + t;
  }
  const fleeShareByFloor: Record<number, number> = {};
  const turnsPerFloor: Record<number, number> = {};
  for (const f of Object.keys(turnsBy).map(Number)) {
    fleeShareByFloor[f] = (fleesBy[f] ?? 0) / (turnsBy[f] as number);
    turnsPerFloor[f] = (turnsBy[f] as number) / (visits[f] as number);
  }
  const mean = n === 0 ? 0 : turns / n;
  const sd = n < 2 ? 0 : Math.sqrt(sum((r) => (r.turns - mean) ** 2) / (n - 1));
  const afterFlee = sum((r) => r.afterFlee);
  const fleeAfterFlee = sum((r) => r.fleeAfterFlee);
  const afterNoFlee = turns - n - afterFlee;
  const wins = runs.filter((r) => r.outcome === "Victory").length;
  return {
    runs: n,
    wins,
    winRate: n === 0 ? 0 : wins / n,
    floorReached,
    turnsPerRun: { mean, sd },
    fleeShare: turns === 0 ? 0 : flees / turns,
    fleeShareByFloor,
    turnsPerFloor,
    fleeAfterFlee: ratio(fleeAfterFlee, afterFlee),
    fleeAfterNoFlee: ratio(flees - fleeAfterFlee - sum((r) => Number(r.rows[0]?.fled ?? false)), afterNoFlee),
    fleesWithPlaysShare: ratio(sum((r) => r.fleesWithPlays), flees),
    bothActedShare: turns === 0 ? 0 : sum((r) => r.bothActed) / turns,
    cardsPlayedPerTurn: turns === 0 ? 0 : sum((r) => r.cardsPlayed) / turns,
    cardsPaidPerTurn: turns === 0 ? 0 : sum((r) => r.cardsPaid) / turns,
    handLeftPerTurn: turns === 0 ? 0 : sum((r) => r.handLeft) / turns,
    rewardTakeRate: ratio(sum((r) => r.rewardsTaken), sum((r) => r.rewardsTaken + r.rewardsDeclined)),
    startersScrappedPerRun: n === 0 ? 0 : sum((r) => r.startersScrapped) / n,
  };
}
