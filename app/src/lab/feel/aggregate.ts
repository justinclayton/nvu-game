/* Many runs' feel as one report: for each feel line, the raw measures, the
 * band each is held to, and a score in 0..1 with its formula written out.
 *
 * Every rate is pooled: it is counted over all turns of all runs, not averaged
 * over per-run rates, so a long run weighs what it should. `aggregate([run])`
 * is a single run's report, which is how the playtests are ranked.
 */

import { BANDS, FEEL_LINES, FEEL_SETTINGS, type Band } from "./lines";
import type { RunFeel, TurnFeel } from "./measure";
import { ENOUGH_SLACK } from "./slack";
import { bestWindow, floorWeighted, lateFloors, LATE_FLOORS, meanOverRuns, peakEnd, WINDOW } from "./stretch";

export interface Measure {
  readonly key: string;
  readonly label: string;
  /** Null when nothing was counted (no Flee to follow, no legal counts recorded). */
  readonly value: number | null;
  /** What the value was counted over. */
  readonly n: number;
  readonly formula: string;
  readonly band: Band | null;
  readonly inBand: boolean | null;
  /** How to print the value: a share of something, a difference of two shares, or a plain number. */
  readonly unit: Unit;
}

export type Unit = "share" | "points" | "number";

export interface LineReport {
  readonly id: string;
  readonly title: string;
  /** The designer's words and where they are written; null for a section nobody wrote a target for. */
  readonly quote: string | null;
  readonly source: string | null;
  readonly score: number | null;
  readonly scoreFormula: string | null;
  readonly measures: readonly Measure[];
}

export interface FloorShape {
  readonly floor: number;
  /** Runs that played at least one turn on the floor, and those that Ascended from it. */
  readonly runs: number;
  readonly ascended: number;
  readonly meanTurns: number;
  readonly meanCleared: number;
  readonly meanFled: number;
  /** Fled over Cleared plus Fled, pooled. */
  readonly fleeShare: number | null;
  /** Mean over runs of each character's lowest live count on the floor, and of the count when the floor ended. */
  readonly liveMin: Readonly<Record<string, number>>;
  readonly liveEnd: Readonly<Record<string, number>>;
}

export interface FeelReport {
  readonly runs: number;
  readonly outcomes: Readonly<Record<string, number>>;
  /** Share of runs whose outcome is "Victory". */
  readonly winRate: number | null;
  readonly turns: number;
  readonly lines: readonly LineReport[];
  readonly shape: readonly FloorShape[];
  /** Mean over runs still going of the lower character's live cards at the end of turn 1, 2, 3, ... */
  readonly staminaByTurn: readonly number[];
  readonly unknownEvents: Readonly<Record<string, number>>;
}

/* ---------------------------------------------------------------- helpers */

const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const mean = (xs: readonly number[]): number | null => (xs.length > 0 ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** 1 inside [min, max], falling in a straight line to 0 at `soft` outside it. */
export function bandScore(value: number, min: number, max: number, soft: number): number {
  if (value < min) return clamp01(1 - (min - value) / soft);
  if (value > max) return clamp01(1 - (value - max) / soft);
  return 1;
}

function inBand(value: number | null, band: Band | null): boolean | null {
  if (value === null || band === null) return null;
  if (band.min === undefined && band.max === undefined) return null;
  if (band.min !== undefined && value < band.min) return false;
  if (band.max !== undefined && value > band.max) return false;
  return true;
}

const measure = (
  key: string,
  label: string,
  value: number | null,
  n: number,
  formula: string,
  band: Band | null = null,
  unit: Unit = "share",
): Measure => ({ key, label, value, n, formula, band, inBand: inBand(value, band), unit });

/* ------------------------------------------------------- turn predicates */

const isRoomTurn = (t: TurnFeel): boolean => t.result !== "None";

/**
 * A turn the room won: Fled, or Held (a room that could not be Fled and was
 * not beaten). Every measure with "Flee" in its name counts both.
 *
 * Why a Held turn counts as a Flee, in the chain measure above all: the line
 * asks whether one lost turn brings on the next. A Held turn is a lost turn,
 * and the room it leaves in front of the team is the very one that just beat
 * them. Left out, a rule that forbids Fleeing a Stairwell would raise the
 * chain score by renaming its worst Flees, with not one turn played
 * differently. The Held turns are also reported on their own (`heldShare`,
 * `pMissAfterHeld`, `longestHeldStreak`), and `pFleeAfterFleeNoHeld` is the
 * chain with every Held turn left out, so the choice can be undone by eye.
 */
export const missed = (t: TurnFeel): boolean => t.result === "Fled" || t.result === "Held";
const cardsPlayed = (t: TurnFeel): number => Object.values(t.played).reduce((a, b) => a + b, 0);

/** Cleared with almost nothing to spare, or Fled within reach after playing a card. */
export const isClose = (t: TurnFeel): boolean =>
  t.margin !== null &&
  ((t.result === "Cleared" && t.margin <= FEEL_SETTINGS.closeClear) ||
    (missed(t) && -t.margin <= FEEL_SETTINGS.closeFlee && cardsPlayed(t) > 0));

/** Of the cards the team could have spent on a turn, the share it did; null when the hands were not recorded. */
export const effortOf = (t: TurnFeel): number | null =>
  t.spare === null || t.used + t.spare === 0 ? null : t.used / (t.used + t.spare);

/** A close turn needs at least this share of the spendable cards spent to count as stretched. */
export const STRETCHED_EFFORT = 2 / 3;

/**
 * The played-pool stand-in for a scramble, for batches too big to search: a
 * close turn (`isClose`) on which the team also spent most of what it held.
 * The second half is what keeps "stopped at the threshold with a hand to
 * spare" from reading as a tight turn.
 */
export const isStretched = (t: TurnFeel): boolean => isClose(t) && (effortOf(t) ?? 1) >= STRETCHED_EFFORT;

/**
 * What a search says about a turn, whatever was played on it:
 *
 *   dead         no line of play Clears, and the best misses by more than a near miss
 *   nearMiss     no line Clears, but the best is within a near miss
 *   tight        a line Clears with at most `closeClear` to spare on its tightest stat
 *   comfortable  a line Clears with more to spare than that
 *
 * Null when the turn was not searched. A search that stopped at its call limit
 * is classed on the best line it had found, which is a lower bound: the turn
 * may have been easier than its class says, never harder. `searchCutShare`
 * says how many turns that is.
 */
export type SlackClass = "dead" | "nearMiss" | "tight" | "comfortable";

export function slackClass(t: TurnFeel): SlackClass | null {
  if (!t.slack) return null;
  if (t.slack.best >= ENOUGH_SLACK) return "comfortable";
  if (t.slack.best < -FEEL_SETTINGS.closeFlee) return "dead";
  if (t.slack.best < 0) return "nearMiss";
  return t.slack.best <= FEEL_SETTINGS.closeClear ? "tight" : "comfortable";
}

/**
 * A scramble: a turn a point or two either way decided, that the players
 * fought. The search says it was tight or a near miss; the log says they
 * Cleared it or at least played a card at it. A tight turn Fled without a
 * card played is not a scramble, it is a line nobody saw (`isMissedClear`).
 */
export const isScramble = (t: TurnFeel): boolean => {
  const c = slackClass(t);
  return (c === "tight" || c === "nearMiss") && (t.result === "Cleared" || cardsPlayed(t) > 0);
};

/** A Flee on a turn where the search found a line of play that Clears. */
export const isMissedClear = (t: TurnFeel): boolean => missed(t) && t.slack !== null && t.slack.best >= 0;

/**
 * A Flee nothing at the table could change. With a search: no line of play
 * came within a near miss of Clearing. Without one, a proxy: no card was
 * played, or the pool ended further from every clearing line than a near miss.
 */
export const isHopelessFlee = (t: TurnFeel): boolean => {
  if (!missed(t)) return false;
  const known = slackClass(t);
  if (known !== null) return known === "dead";
  return cardsPlayed(t) === 0 || (t.margin !== null && -t.margin > FEEL_SETTINGS.closeFlee);
};

export const isFreeFlee = (t: TurnFeel): boolean => missed(t) && t.fleeCost !== null && t.fleeCost.total === 0;

const isDegenerate = (t: TurnFeel): boolean =>
  isRoomTurn(t) && (t.acted.length === 0 || isHopelessFlee(t) || isFreeFlee(t));

const lowestLive = (live: Readonly<Record<string, number>>): number | null => {
  const values = Object.values(live);
  return values.length > 0 ? Math.min(...values) : null;
};

/** Lengths of every unbroken run of turns for which `test` holds. */
export function streaks(turns: readonly TurnFeel[], test: (t: TurnFeel) => boolean): readonly number[] {
  const out: number[] = [];
  let n = 0;
  for (const t of turns) {
    if (test(t)) n += 1;
    else {
      if (n > 0) out.push(n);
      n = 0;
    }
  }
  if (n > 0) out.push(n);
  return out;
}

export interface Transitions {
  readonly fleeFlee: number;
  readonly fleeClear: number;
  readonly clearFlee: number;
  readonly clearClear: number;
}

/**
 * Room-ending turn to the next room-ending turn of the same run. A turn that
 * ended no room breaks the chain. A Held turn counts as a Flee (see `missed`)
 * unless `leaveOutHeld`, which drops every pair with a Held turn in it.
 */
export function transitions(runs: readonly RunFeel[], sameFloorOnly = false, leaveOutHeld = false): Transitions {
  const t = { fleeFlee: 0, fleeClear: 0, clearFlee: 0, clearClear: 0 };
  for (const run of runs) {
    for (let i = 1; i < run.turns.length; i += 1) {
      const a = run.turns[i - 1];
      const b = run.turns[i];
      if (!a || !b || !isRoomTurn(a) || !isRoomTurn(b)) continue;
      if (sameFloorOnly && a.floor !== b.floor) continue;
      if (leaveOutHeld && (a.result === "Held" || b.result === "Held")) continue;
      if (missed(a)) {
        if (missed(b)) t.fleeFlee += 1;
        else t.fleeClear += 1;
      } else if (missed(b)) t.clearFlee += 1;
      else t.clearClear += 1;
    }
  }
  return t;
}

/* -------------------------------------------------------------- the lines */

const pct = (x: number): string => `${String(Math.round(x * 100))}%`;

function overYourHead(turns: readonly TurnFeel[], runs: readonly RunFeel[]): LineReport {
  const rooms = turns.filter(isRoomTurn);
  const measured = rooms.filter((t) => t.margin !== null);
  const clears = measured.filter((t) => t.result === "Cleared");
  const flees = rooms.filter(missed);
  const closeShare = ratio(measured.filter(isClose).length, measured.length);
  const searched = rooms.filter((t) => slackClass(t) !== null);
  const scrambleShare = ratio(searched.filter(isScramble).length, searched.length);
  const efforts = rooms.filter((t) => t.spare !== null && t.used + (t.spare ?? 0) > 0).map((t) => t.used / (t.used + (t.spare ?? 0)));
  const fleeShare = ratio(flees.length, rooms.length);
  const decisions = turns.reduce((a, t) => a + t.decisions, 0);
  const options = turns.reduce((a, t) => a + t.options, 0);
  const counted = turns.reduce((a, t) => a + t.counted, 0);
  const forced = turns.reduce((a, t) => a + t.forced, 0);
  const countedTurns = turns.filter((t) => t.counted > 0).length;
  const optionsPerDecision = ratio(options, decisions);

  const parts: number[] = [];
  const stretchedWindow = meanOverRuns(runs, (r) => bestWindow(r, isStretched));
  const anySearched = (r: RunFeel): boolean => r.turns.some((t) => t.slack !== null);
  const searchedRun = (f: (r: RunFeel) => number | null) => meanOverRuns(runs.filter(anySearched), f);
  // The first score's scramble part: the searched share when there is one, the played-pool share otherwise.
  const closeV1 = scrambleShare ?? closeShare;
  const rest: number[] = [];
  if (fleeShare !== null) rest.push(bandScore(fleeShare, BANDS.fleeShare.min, BANDS.fleeShare.max, 0.25));
  if (optionsPerDecision !== null) {
    rest.push(bandScore(optionsPerDecision, 0, BANDS.optionsPerDecision.max, BANDS.optionsPerDecision.max));
  }
  if (stretchedWindow.value !== null) parts.push(clamp01(stretchedWindow.value / BANDS.stretchedWindow.min));
  parts.push(...rest);
  const scoreV1 = mean([...(closeV1 === null ? [] : [clamp01(closeV1 / BANDS.closeShare.min)]), ...rest]);
  const stretchedRooms = rooms.filter((t) => t.margin !== null);
  const perRun = (key: string, label: string, got: { value: number | null; n: number }, formula: string, band: Band | null = null): Measure =>
    measure(key, label, got.value, got.n, `mean over runs of: ${formula}`, band);
  const line = FEEL_LINES[0];
  return {
    id: "overYourHead",
    title: line?.title ?? "",
    quote: line?.quote ?? null,
    source: line?.source ?? null,
    score: mean(parts),
    scoreFormula:
      "mean of the parts that could be measured: min(1, stretchedWindow / 0.6); fleeShare inside 10%..35% scores 1, falling to 0 at 25 points outside; optionsPerDecision up to 7 scores 1, falling to 0 at 14",
    measures: [
      perRun(
        "stretchedWindow",
        `scramble in the tightest ${String(WINDOW)} turns`,
        stretchedWindow,
        `the highest share of stretched turns in any ${String(WINDOW)} room-ending turns in a row. A stretched turn is a close turn (see closeShare) on which the team spent at least two-thirds of the cards it could have spent. Needs no search`,
        BANDS.stretchedWindow,
      ),
      measure("stretchedShare", "stretched turns", ratio(stretchedRooms.filter(isStretched).length, stretchedRooms.length), stretchedRooms.length, "room-ending turns with a known margin that were close and on which the team spent at least two-thirds of the cards it could have spent"),
      perRun("stretchedLateFloors", `stretched turns, last ${String(LATE_FLOORS)} floors`, meanOverRuns(runs, (r) => lateFloors(r, isStretched)), `the share of stretched turns on the last ${String(LATE_FLOORS)} floors the run played`),
      perRun("stretchedFloorWeighted", "stretched turns, weighted by floor", meanOverRuns(runs, (r) => floorWeighted(r, isStretched)), "the share of stretched turns, each turn weighted by its floor number"),
      perRun("stretchedPeakEnd", "stretched turns, peak and end", meanOverRuns(runs, (r) => peakEnd(r, isStretched)), `the mean of the best ${String(WINDOW)}-turn window and the run's last ${String(WINDOW)} room-ending turns`),
      perRun("scrambleWindow", `scramble turns in the tightest ${String(WINDOW)} (searched)`, searchedRun((r) => bestWindow(r, isScramble)), `the highest share of searched scramble turns (see scrambleShare) in any ${String(WINDOW)} room-ending turns in a row`),
      perRun("scrambleLateFloors", `scramble turns, last ${String(LATE_FLOORS)} floors (searched)`, searchedRun((r) => lateFloors(r, isScramble)), `the share of searched scramble turns on the last ${String(LATE_FLOORS)} floors the run played`),
      perRun("scrambleFloorWeighted", "scramble turns, weighted by floor (searched)", searchedRun((r) => floorWeighted(r, isScramble)), "the share of searched scramble turns, each turn weighted by its floor number"),
      perRun("scramblePeakEnd", "scramble turns, peak and end (searched)", searchedRun((r) => peakEnd(r, isScramble)), `the mean of the best ${String(WINDOW)}-turn window and the run's last ${String(WINDOW)} room-ending turns, on searched scramble turns`),
      measure("scoreV1", "this line's first score", scoreV1, parts.length, "the line's score as first built: min(1, scrambleShare / (1/3)), or closeShare in its place when no turn was searched, averaged with the same two other parts"),
      measure(
        "scrambleShare",
        "scramble turns (searched)",
        scrambleShare,
        searched.length,
        `searched turns whose best line of play Clears with at most ${String(FEEL_SETTINGS.closeClear)} to spare, or misses by at most ${String(FEEL_SETTINGS.closeFlee)}, and which the players Cleared or played a card at; needs the recorder's slack search`,
        BANDS.closeShare,
      ),
      measure("missedClearShare", "Flees with a clearing line on offer (searched)", ratio(searched.filter(isMissedClear).length, searched.length), searched.length, "searched turns that were Fled although the search found a line of play that Clears: a line nobody at the table saw, which is what \"deep strategy\" costs"),
      measure("tightShare", "tight Clears on offer (searched)", ratio(searched.filter((t) => slackClass(t) === "tight").length, searched.length), searched.length, `searched turns whose best line Clears with at most ${String(FEEL_SETTINGS.closeClear)} to spare`),
      measure("comfortableShare", "comfortable turns (searched)", ratio(searched.filter((t) => slackClass(t) === "comfortable").length, searched.length), searched.length, `searched turns with a line that Clears with ${String(ENOUGH_SLACK)} or more to spare`),
      measure(
        "closeShare",
        "close turns",
        closeShare,
        measured.length,
        `room-ending turns with a known margin that were Cleared with at most ${String(FEEL_SETTINGS.closeClear)} to spare, or Fled within ${String(FEEL_SETTINGS.closeFlee)} after playing a card. A proxy read off the pool that was played: a player who stops at the threshold makes an easy turn look close, and one who Flees without playing makes a near miss look hopeless`,
        scrambleShare === null ? BANDS.closeShare : null,
      ),
      measure("effort", "share of spendable cards spent", mean(efforts), efforts.length, "mean over room-ending turns of cards played or paid, over those plus the cards left in hand that are not Bad Stuff"),
      measure(
        "exactFitShare",
        "exact-fit Clears",
        ratio(clears.filter((t) => t.margin === 0).length, clears.length),
        clears.length,
        "Clears whose pool met the hardest threshold it met with nothing to spare, over Clears with a known margin",
      ),
      measure(
        "nearMissShare",
        "near-miss Flees",
        ratio(flees.filter(isClose).length, flees.length),
        flees.length,
        `Flees within ${String(FEEL_SETTINGS.closeFlee)} of a clearing threshold after playing a card, over all Flees`,
      ),
      measure("fleeShare", "turns that Flee", fleeShare, rooms.length, "room-ending turns the team did not win (Fled, or Held where a room cannot be Fled) over all room-ending turns", BANDS.fleeShare),
      measure(
        "optionsPerDecision",
        "options per decision",
        optionsPerDecision,
        decisions,
        "distinct legal choices (payments and orderings folded together) per step that offered more than one",
        BANDS.optionsPerDecision,
        "number",
      ),
      measure("decisionsPerTurn", "decisions per turn", ratio(decisions, countedTurns), countedTurns, "steps with more than one distinct choice, per turn", null, "number"),
      measure("forcedShare", "forced steps", ratio(forced, counted), counted, "steps with exactly one legal command, over steps counted"),
    ],
  };
}

function bothAct(turns: readonly TurnFeel[], characters: readonly string[]): LineReport {
  const rooms = turns.filter(isRoomTurn);
  const bothShare = ratio(rooms.filter((t) => t.bothActed).length, rooms.length);
  const idleRuns = (c: string): number =>
    streaks(rooms, (t) => t.idle.includes(c)).filter((n) => n >= 2).reduce((a, b) => a + b, 0);
  const line = FEEL_LINES[1];
  return {
    id: "bothAct",
    title: line?.title ?? "",
    quote: line?.quote ?? null,
    source: line?.source ?? null,
    score: bothShare,
    scoreFormula: "bothActShare itself",
    measures: [
      measure(
        "bothActShare",
        "turns both act",
        bothShare,
        rooms.length,
        "room-ending turns on which every character played at least one card (or issued a Play-phase command of their own), over room-ending turns; a Down character counts as not acting",
        BANDS.bothActShare,
      ),
      ...characters.map((c) =>
        measure(`idleShare.${c}`, `${c} idle`, ratio(rooms.filter((t) => t.idle.includes(c)).length, rooms.length), rooms.length, `room-ending turns on which ${c} played nothing`),
      ),
      ...characters.map((c) =>
        measure(`idleTwoRunning.${c}`, `${c} idle 2+ running`, ratio(idleRuns(c), rooms.length), rooms.length, `room-ending turns inside a run of two or more turns on which ${c} played nothing`),
      ),
      measure("noPlayShare", "nobody acts", ratio(rooms.filter((t) => t.acted.length === 0).length, rooms.length), rooms.length, "room-ending turns on which no character played a card"),
      measure("satOutShare", "a character sat out", ratio(rooms.filter((t) => t.satOut.length > 0).length, rooms.length), rooms.length, "room-ending turns that began with a character Down"),
    ],
  };
}

function fleeChain(runs: readonly RunFeel[]): LineReport {
  const t = transitions(runs);
  const same = transitions(runs, true);
  const pFF = ratio(t.fleeFlee, t.fleeFlee + t.fleeClear);
  const pFC = ratio(t.clearFlee, t.clearFlee + t.clearClear);
  // With no Flee that had a next turn there is no chain to measure: lift 0.
  const lift = pFF === null ? 0 : pFF - (pFC ?? 0);
  const ended = transitions(runs.filter((r) => r.outcome !== "Unfinished"));
  const fleeStreaks = runs.flatMap((r) => streaks(r.turns, missed));
  const noHeld = transitions(runs, false, true);
  const rooms = runs.flatMap((r) => r.turns).filter(isRoomTurn);
  const heldTurns = rooms.filter((x) => x.result === "Held");
  const heldStreaks = runs.flatMap((r) => streaks(r.turns, (x) => x.result === "Held"));
  let afterHeld = 0;
  let missedAfterHeld = 0;
  for (const r of runs) {
    for (let i = 1; i < r.turns.length; i += 1) {
      const a = r.turns[i - 1];
      const b = r.turns[i];
      if (a?.result !== "Held" || !b || !isRoomTurn(b)) continue;
      afterHeld += 1;
      if (missed(b)) missedAfterHeld += 1;
    }
  }
  const flees = fleeStreaks.reduce((a, b) => a + b, 0);
  const line = FEEL_LINES[2];
  return {
    id: "fleeChain",
    title: line?.title ?? "",
    quote: line?.quote ?? null,
    source: line?.source ?? null,
    score: pFF === null ? 1 : 1 - pFF,
    scoreFormula: "P(Clear | previous turn Fled) = 1 - P(Flee | previous turn Fled): how often the turn after a Flee recovers; 1 when no Flee had a next turn",
    measures: [
      measure("pFleeAfterFlee", "P(Flee | prev Flee)", pFF, t.fleeFlee + t.fleeClear, "of room-ending turns that follow a Fled turn in the same run, the share that Fled; a Held turn counts as Fled on both sides", BANDS.pFleeAfterFlee),
      measure("pFleeAfterClear", "P(Flee | prev Clear)", pFC, t.clearFlee + t.clearClear, "of room-ending turns that follow a Cleared turn in the same run, the share that Fled"),
      measure("fleeLift", "lift", lift, t.fleeFlee + t.fleeClear, "P(Flee | prev Flee) - P(Flee | prev Clear); 0 when no Flee had a next turn", BANDS.fleeLift, "points"),
      measure(
        "pFleeAfterFleeEnded",
        "P(Flee | prev Flee), runs that ended",
        ratio(ended.fleeFlee, ended.fleeFlee + ended.fleeClear),
        ended.fleeFlee + ended.fleeClear,
        "as P(Flee | prev Flee), over runs the rules ended (a run cut off by the command budget is one long chain and swamps the pooled rate)",
      ),
      measure(
        "pFleeAfterFleeSameFloor",
        "P(Flee | prev Flee), same floor",
        ratio(same.fleeFlee, same.fleeFlee + same.fleeClear),
        same.fleeFlee + same.fleeClear,
        "as P(Flee | prev Flee), leaving out a turn that follows an Ascend",
      ),
      measure("heldShare", "turns Held", ratio(heldTurns.length, rooms.length), rooms.length, "room-ending turns on which the room could not be Fled and was not beaten (FLEE_FORBIDDEN), so it is faced again; counted as Flees in every measure of this line"),
      measure("pMissAfterHeld", "P(Flee or Held | prev Held)", ratio(missedAfterHeld, afterHeld), afterHeld, "of room-ending turns that follow a Held turn, the share the team did not win: how often a second stab at the same room fails"),
      measure("pFleeAfterFleeNoHeld", "P(Flee | prev Flee), Held turns left out", ratio(noHeld.fleeFlee, noHeld.fleeFlee + noHeld.fleeClear), noHeld.fleeFlee + noHeld.fleeClear, "as P(Flee | prev Flee), dropping every pair of turns with a Held turn in it"),
      measure("longestHeldStreak", "longest Held streak", heldStreaks.length > 0 ? Math.max(...heldStreaks) : 0, heldStreaks.length, "the most turns in a row any run spent failing at a room it could not Flee", null, "number"),
      measure("chainedFleeShare", "Flees inside a chain", ratio(fleeStreaks.filter((n) => n >= 2).reduce((a, b) => a + b, 0), flees), flees, "Flees that sit in a run of two or more Flees in a row, over all Flees"),
      measure("meanFleeStreak", "mean Flee streak", mean(fleeStreaks), fleeStreaks.length, "mean length of an unbroken run of Fled turns", null, "number"),
      measure("longestFleeStreak", "longest Flee streak", fleeStreaks.length > 0 ? Math.max(...fleeStreaks) : 0, fleeStreaks.length, "the longest unbroken run of Fled turns in any run", null, "number"),
    ],
  };
}

/** One floor of one run against the proposed band: half its Flee share, half its lowest live count. */
export function floorScore(cleared: number, fled: number, liveMin: number | null): number | null {
  if (cleared + fled === 0) return null;
  const flee = bandScore(fled / (cleared + fled), BANDS.fleeShare.min, BANDS.fleeShare.max, 0.25);
  const live = liveMin === null ? 1 : clamp01(liveMin / (FEEL_SETTINGS.lowLive + 1));
  return 0.5 * flee + 0.5 * live;
}

/**
 * Did the run push back at all? 1 when it had a Flee, or a turn with a
 * character at `lowLive` live cards or fewer; 0 when it had neither. Over many
 * runs the mean is the share of runs with any pressure.
 */
export function pressureOf(run: RunFeel): number | null {
  const all = run.turns.filter(isRoomTurn);
  if (all.length === 0) return null;
  const fled = all.some(missed);
  const low = all.some((t) => (lowestLive(t.liveMin) ?? Infinity) <= FEEL_SETTINGS.lowLive);
  return fled || low ? 1 : 0;
}

/**
 * The graded pressure tried first and kept for comparison: the larger of
 * min(1, Flee share / 10%) and min(1, share of turns near zero / 5%).
 */
export function gradedPressureOf(run: RunFeel): number | null {
  const all = run.turns.filter(isRoomTurn);
  if (all.length === 0) return null;
  const flee = all.filter(missed).length / all.length;
  const low = all.filter((t) => (lowestLive(t.liveMin) ?? Infinity) <= FEEL_SETTINGS.lowLive).length / all.length;
  return Math.max(clamp01(flee / BANDS.fleeShare.min), clamp01(low / 0.05));
}

/** One run's floor scores (`floorScore`) averaged, each floor counting once or once per turn spent on it. */
export function floorsScoreOf(run: RunFeel, byTurns = false): number | null {
  let sum = 0;
  let weight = 0;
  for (const f of run.floors) {
    const score = floorScore(f.cleared, f.fled + f.held, lowestLive(f.liveMin));
    if (score === null) continue;
    const w = byTurns ? f.cleared + f.fled + f.held : 1;
    sum += score * w;
    weight += w;
  }
  return weight > 0 ? sum / weight : null;
}

/** One run's shape: its floor scores, weighted by the turns spent on each floor, times whether it pushed back at all. */
export function shapeOf(run: RunFeel): number | null {
  const floors = floorsScoreOf(run, true);
  const pressure = pressureOf(run);
  return floors === null || pressure === null ? null : floors * pressure;
}

/** The first revision, kept for comparison: floors counted once each, times the graded pressure. */
export function shapeR1Of(run: RunFeel): number | null {
  const floors = floorsScoreOf(run);
  const pressure = gradedPressureOf(run);
  return floors === null || pressure === null ? null : floors * pressure;
}

function shapeLine(runs: readonly RunFeel[]): LineReport {
  const scores = runs.flatMap((r) => r.floors.map((f) => floorScore(f.cleared, f.fled + f.held, lowestLive(f.liveMin)))).filter((s): s is number => s !== null);
  const shaped = meanOverRuns(runs, shapeOf);
  const pressure = meanOverRuns(runs, pressureOf);
  const floorsReached = runs.map((r) => r.floors.length);
  const line = FEEL_LINES[3];
  return {
    id: "shape",
    title: line?.title ?? "",
    quote: line?.quote ?? null,
    source: line?.source ?? null,
    score: shaped.value,
    scoreFormula: `mean over runs of: the run's floor scores, each floor weighted by the turns spent on it, times its pressure. Floor score: half (that floor's Flee share inside 10%..35% scores 1, falling to 0 at 25 points outside) plus half (min(1, lowest live count on the floor / ${String(FEEL_SETTINGS.lowLive + 1)})). Pressure: 1 for a run with a Flee or a turn with a character at ${String(FEEL_SETTINGS.lowLive)} live cards or fewer, 0 for a run with neither`,
    measures: [
      measure("pressure", "pressure", pressure.value, pressure.n, `runs with a Flee, or a turn with a character at ${String(FEEL_SETTINGS.lowLive)} live cards or fewer, over runs; a run with neither was under no pressure at all and scores 0 on shape`, { source: "proposed", question: "D" }),
      measure("shapeR1", "shape, first revision", meanOverRuns(runs, shapeR1Of).value, runs.length, "mean over runs of: floors counted once each, times a graded pressure (the larger of min(1, Flee share / 10%) and min(1, share of turns near zero / 5%)); kept for comparison"),
      measure("shapeFloorsScore", "floor score before pressure (the first shape score)", mean(scores), scores.length, "the shape score as first built: the mean over every floor of every run of the floor score, with nothing taken off for a run under no pressure"),
      measure("floorsPlayed", "floors played per run", mean(floorsReached), runs.length, "mean number of floors a run played at least one turn on (the per-floor table is `shape` in the report)", null, "number"),
      measure(
        "floorsInBand",
        "floors inside the proposed band",
        ratio(scores.filter((s) => s === 1).length, scores.length),
        scores.length,
        `floors (of every run) with a Flee share inside 10%..35% and nobody at ${String(FEEL_SETTINGS.lowLive)} live cards or fewer`,
        { source: "proposed", question: "D" },
      ),
    ],
  };
}

function paceSection(runs: readonly RunFeel[]): LineReport {
  const turnsPerRun = runs.map((r) => r.turns.length);
  const sorted = [...turnsPerRun].sort((a, b) => a - b);
  const median = sorted.length > 0 ? (sorted[Math.floor((sorted.length - 1) / 2)] ?? 0) : null;
  const floorTurns = runs.flatMap((r) => r.floors.filter((f) => f.ascended).map((f) => f.turns));
  return {
    id: "pace",
    title: "Pace (for play time)",
    quote: null,
    source: null,
    score: null,
    scoreFormula: null,
    measures: [
      measure("turnsPerRun", "turns per run", mean(turnsPerRun), runs.length, "mean turns in a run, however it ended", { source: "proposed", question: "F" }, "number"),
      measure("medianTurnsPerRun", "median turns per run", median, runs.length, "the middle run's turn count", null, "number"),
      measure("turnsPerFloor", "turns per finished floor", mean(floorTurns), floorTurns.length, "mean turns on a floor that was Ascended from", null, "number"),
      measure("commandsPerTurn", "commands per turn", ratio(runs.reduce((a, r) => a + r.commands, 0), turnsPerRun.reduce((a, b) => a + b, 0)), runs.length, "accepted commands over turns", null, "number"),
      measure("stairwellTurnShare", "turns the team chose the Stairwell", ratio(runs.flatMap((r) => r.turns).filter((t) => t.stairwell).length, runs.flatMap((r) => r.turns).length), runs.flatMap((r) => r.turns).length, "turns with a GO_TO_STAIRWELL command; 0 where the Stairwell is shuffled into the Floor deck"),
      measure("budgetStopShare", "runs stopped by the command budget", ratio(runs.filter((r) => r.meta.stopped === "Budget").length, runs.length), runs.length, "runs the sim stopped because the policy never finished (a stall the rules allow)"),
    ],
  };
}

function stallsSection(runs: readonly RunFeel[]): LineReport {
  const turns = runs.flatMap((r) => r.turns);
  const rooms = turns.filter(isRoomTurn);
  const flees = rooms.filter(missed);
  const freeStreaks = runs.flatMap((r) => streaks(r.turns, isFreeFlee));
  const stallTurns = freeStreaks.filter((n) => n >= FEEL_SETTINGS.stallStreak).reduce((a, b) => a + b, 0);
  const searched = rooms.filter((t) => t.slack !== null);
  const cut = searched.filter((t) => t.slack !== null && !t.slack.exact && t.slack.best < ENOUGH_SLACK);
  const degenerateShare = ratio(rooms.filter(isDegenerate).length, rooms.length);
  return {
    id: "stalls",
    title: "Stalls and degenerate turns",
    quote: null,
    source: null,
    score: degenerateShare === null ? null : 1 - degenerateShare,
    scoreFormula: "1 - degenerateShare",
    measures: [
      measure("degenerateShare", "degenerate turns", degenerateShare, rooms.length, "room-ending turns on which nobody played a card, or that were a hopeless Flee, or a free Flee", BANDS.degenerateShare),
      measure("hopelessFleeShare", "hopeless Flees", ratio(rooms.filter(isHopelessFlee).length, rooms.length), rooms.length, `Flees no line of play came within ${String(FEEL_SETTINGS.closeFlee)} of Clearing, over room-ending turns; on a turn that was not searched, a proxy: no card played, or the pool missed by more than ${String(FEEL_SETTINGS.closeFlee)}`),
      measure("noClearFoundShare", "turns with no clearing line found", ratio(searched.filter((t) => t.slack !== null && t.slack.best < 0).length, searched.length), searched.length, "searched turns on which the search of the Play phase found no line that Clears; needs the recorder's slack search"),
      measure("unclearableShare", "turns proven unclearable", ratio(searched.filter((t) => t.slack !== null && t.slack.exact && t.slack.best < 0).length, searched.length), searched.length, "searched turns on which the search saw every line of play and none Clears"),
      measure("searchCutShare", "searches cut short", ratio(cut.length, searched.length), searched.length, "searched turns whose search hit its call limit before finding a comfortable line, so its answer is a lower bound"),
      measure("freeFleeShare", "free Flees", ratio(flees.filter(isFreeFlee).length, flees.length), flees.length, "Flees after which nothing was Exhausted or Scrapped and no Bad Stuff was taken, over Flees"),
      measure("emptyPoolFleeShare", "Flees the empty Bad Stuff pool let off", ratio(flees.filter((t) => t.badPoolEmpty).length, flees.length), flees.length, "Flees that asked for Bad Stuff when the pool had none, over Flees"),
      measure("stallTurns", "turns inside a free-Flee stall", stallTurns, rooms.length, `turns inside a run of ${String(FEEL_SETTINGS.stallStreak)} or more free Flees in a row (a count)`, BANDS.stallTurns, "number"),
      measure("longestFreeFleeStreak", "longest free-Flee streak", freeStreaks.length > 0 ? Math.max(...freeStreaks) : 0, freeStreaks.length, "the longest unbroken run of free Flees in any run", null, "number"),
    ],
  };
}

function staminaSection(runs: readonly RunFeel[]): LineReport {
  const turns = runs.flatMap((r) => r.turns);
  const lows = turns.map((t) => lowestLive(t.liveMin)).filter((x): x is number => x !== null);
  const runLows = runs.map((r) => Math.min(...r.turns.map((t) => lowestLive(t.liveMin) ?? Infinity))).filter((x) => Number.isFinite(x));
  const downs = runs.filter((r) => r.turns.some((t) => t.wentDown.length > 0)).length;
  return {
    id: "stamina",
    title: "Stamina",
    quote: null,
    source: null,
    score: null,
    scoreFormula: null,
    measures: [
      measure("lowLiveShare", "turns near zero", ratio(lows.filter((x) => x <= FEEL_SETTINGS.lowLive).length, lows.length), lows.length, `turns during which some character was at ${String(FEEL_SETTINGS.lowLive)} live cards (deck + hand + discard) or fewer`, { source: "proposed", question: "H" }),
      measure("meanLowestLive", "lowest live count in a run", mean(runLows), runLows.length, "mean over runs of the fewest live cards any character held at any point", null, "number"),
      measure("downShare", "runs with a character Down", ratio(downs, runs.length), runs.length, "runs in which a WENT_DOWN event happened"),
      measure("downsPerRun", "Downs in a run", mean(runs.map((r) => r.turns.reduce((a, t) => a + t.wentDown.length, 0))), runs.length, "mean WENT_DOWN events per run; above 1 only under a rule that lets a run go on after a Down", null, "number"),
      measure("outShare", "runs that went on after a Down", ratio(runs.filter((r) => r.turns.some((t) => t.wentOut.length > 0)).length, runs.length), runs.length, "runs with a Down that put the character out and did not end the run (WENT_DOWN with `out`)"),
      measure("outTurnShare", "turns with a character out", ratio(turns.filter((t) => t.satOut.length > 0).length, turns.length), turns.length, "turns that began with a character Down; that character cannot act, so the turn also counts against both-act"),
      measure("lastStandTurnShare", "turns with a character in last stand", ratio(turns.filter((t) => t.lastStand.length > 0).length, turns.length), turns.length, "turns during which some character was in last stand (LAST_STAND_BEGAN to LAST_STAND_ENDED)"),
      measure("lastStandSurvivals", "last stands survived in a run", mean(runs.map((r) => r.turns.reduce((a, t) => a + t.survived.length, 0))), runs.length, "mean LAST_STAND_SURVIVED events per run", null, "number"),
    ],
  };
}

function shapeTable(runs: readonly RunFeel[], characters: readonly string[]): readonly FloorShape[] {
  const floors = [...new Set(runs.flatMap((r) => r.floors.map((f) => f.floor)))].sort((a, b) => a - b);
  return floors.map((floor) => {
    const rows = runs.flatMap((r) => r.floors.filter((f) => f.floor === floor));
    const cleared = rows.reduce((a, f) => a + f.cleared, 0);
    const fled = rows.reduce((a, f) => a + f.fled + f.held, 0);
    const per = (pick: (f: (typeof rows)[number]) => Readonly<Record<string, number>>): Record<string, number> =>
      Object.fromEntries(characters.map((c) => [c, mean(rows.map((f) => pick(f)[c]).filter((x): x is number => x !== undefined)) ?? 0]));
    return {
      floor,
      runs: rows.length,
      ascended: rows.filter((f) => f.ascended).length,
      meanTurns: mean(rows.map((f) => f.turns)) ?? 0,
      meanCleared: rows.length > 0 ? cleared / rows.length : 0,
      meanFled: rows.length > 0 ? fled / rows.length : 0,
      fleeShare: ratio(fled, cleared + fled),
      liveMin: per((f) => f.liveMin),
      liveEnd: per((f) => f.liveEnd),
    };
  });
}

function staminaByTurn(runs: readonly RunFeel[]): readonly number[] {
  const longest = Math.max(0, ...runs.map((r) => r.turns.length));
  const out: number[] = [];
  for (let i = 0; i < longest; i += 1) {
    const values = runs.map((r) => r.turns[i]).map((t) => (t ? lowestLive(t.liveEnd) : null)).filter((x): x is number => x !== null);
    const m = mean(values);
    if (m === null) break;
    out.push(m);
  }
  return out;
}

export function aggregate(runs: readonly RunFeel[]): FeelReport {
  const characters = [...new Set(runs.flatMap((r) => r.characters))];
  const turns = runs.flatMap((r) => r.turns);
  const outcomes: Record<string, number> = {};
  const unknown: Record<string, number> = {};
  for (const r of runs) {
    outcomes[r.outcome] = (outcomes[r.outcome] ?? 0) + 1;
    for (const [type, n] of Object.entries(r.unknownEvents)) unknown[type] = (unknown[type] ?? 0) + n;
  }
  return {
    runs: runs.length,
    outcomes,
    winRate: ratio(outcomes.Victory ?? 0, runs.length),
    turns: turns.length,
    lines: [overYourHead(turns, runs), bothAct(turns, characters), fleeChain(runs), shapeLine(runs), paceSection(runs), stallsSection(runs), staminaSection(runs)],
    shape: shapeTable(runs, characters),
    staminaByTurn: staminaByTurn(runs),
    unknownEvents: unknown,
  };
}

/** One measure's value by its key, from any section of a report. */
export function valueOf(report: FeelReport, key: string): number | null {
  for (const line of report.lines) {
    const m = line.measures.find((x) => x.key === key);
    if (m) return m.value;
  }
  return null;
}

export const scoreOf = (report: FeelReport, lineId: string): number | null =>
  report.lines.find((l) => l.id === lineId)?.score ?? null;

/* ----------------------------------------------------------------- render */

function show(m: Measure): string {
  if (m.value === null) return "n/a";
  if (m.unit === "share") return `${(m.value * 100).toFixed(1)}%`;
  if (m.unit === "points") return `${(m.value * 100).toFixed(1)} pts`;
  return Number.isInteger(m.value) ? String(m.value) : m.value.toFixed(2);
}

function showBand(m: Measure): string {
  const b = m.band;
  if (!b) return "";
  const f = (x: number): string => (m.unit === "number" ? String(x) : pct(x));
  const range =
    b.min !== undefined && b.max !== undefined ? `${f(b.min)}..${f(b.max)}` : b.min !== undefined ? `>= ${f(b.min)}` : b.max !== undefined ? `<= ${f(b.max)}` : "no number";
  const verdict = m.inBand === null ? "" : m.inBand ? " ok" : " OUT";
  return `${range} (${b.source}${b.question ? `, question ${b.question}` : ""})${verdict}`;
}

/** The report as a short text table. */
export function renderReport(report: FeelReport, title = "Feel report"): string {
  const lines: string[] = [];
  const outcomes = Object.entries(report.outcomes).map(([k, n]) => `${k} ${String(n)}`).join(", ");
  lines.push(`${title}: ${String(report.runs)} runs, ${String(report.turns)} turns; ${outcomes}`);
  for (const line of report.lines) {
    lines.push("");
    lines.push(`${line.title}${line.score === null ? "" : `   score ${line.score.toFixed(2)}`}`);
    if (line.quote) lines.push(`  "${line.quote}" (${line.source ?? ""})`);
    for (const m of line.measures) {
      lines.push(`  ${m.label.padEnd(48)} ${show(m).padStart(9)}  n=${String(m.n).padEnd(6)} ${showBand(m)}`.trimEnd());
    }
  }
  lines.push("");
  lines.push("Shape by floor (means per run that reached the floor; live = lowest point / at floor end)");
  const chars = [...new Set(report.shape.flatMap((f) => Object.keys(f.liveMin)))];
  lines.push(`  floor  runs  ascended  turns  cleared  fled  flee%   ${chars.map((c) => `${c} live`.padEnd(14)).join("")}`);
  for (const f of report.shape) {
    lines.push(
      `  ${String(f.floor).padEnd(5)}  ${String(f.runs).padEnd(4)}  ${String(f.ascended).padEnd(8)}  ${f.meanTurns.toFixed(1).padEnd(5)}  ${f.meanCleared.toFixed(1).padEnd(7)}  ${f.meanFled.toFixed(1).padEnd(4)}  ${(f.fleeShare === null ? "n/a" : pct(f.fleeShare)).padEnd(6)}  ${chars.map((c) => `${(f.liveMin[c] ?? 0).toFixed(1)} / ${(f.liveEnd[c] ?? 0).toFixed(1)}`.padEnd(14)).join("")}`.trimEnd(),
    );
  }
  const unknown = Object.entries(report.unknownEvents);
  if (unknown.length > 0) {
    lines.push("");
    lines.push(`Events this meter does not read: ${unknown.map(([k, n]) => `${k} x${String(n)}`).join(", ")}`);
  }
  return lines.join("\n");
}
