/* One run's feel, turn by turn: a fold over `FeelStep`s.
 *
 * Nothing here knows a rule. A turn is the steps that share a turn number; a
 * room ended Cleared, Fled or Held because an event said so; a character acted
 * because a `CARD_PLAYED` event or a Play-phase command named them; a Flee
 * cost what the events after `ROOM_FLED` took. An event type this file has
 * never heard of is counted in `unknownEvents` and otherwise ignored, so a
 * rule switch that adds events cannot break a measure, only fail to feed it.
 */

import type { FeelRequirement, FeelRoomEnd, FeelSlack, FeelSnapshot, FeelStep } from "./steps";

/**
 * How a turn's room ended. `Held` is a room the team did not beat and could
 * not Flee (`FLEE_FORBIDDEN`): it is still there next turn. It is neither a
 * Clear nor a Flee; see `missed` in aggregate.ts for where it counts as one.
 */
export type TurnResult = "Cleared" | "Fled" | "Held" | "None";

export interface FleeCost {
  /** Cards Exhausted after the room was Fled, both characters together. */
  readonly exhausted: number;
  /** Bad Stuff taken after the room was Fled. */
  readonly badStuff: number;
  /** Cards Scrapped from a character after the room was Fled. */
  readonly scrapped: number;
  readonly total: number;
}

export interface TurnFeel {
  readonly turn: number;
  readonly floor: number;
  readonly result: TurnResult;
  /** `CARD_PLAYED` events per character. */
  readonly played: Readonly<Record<string, number>>;
  /** Characters who played a card or issued a Play-phase command of their own. */
  readonly acted: readonly string[];
  /** Characters who did not, including any who were Down. */
  readonly idle: readonly string[];
  /** Characters who were Down when the turn began (a rule that lets a Down character sit out). */
  readonly satOut: readonly string[];
  readonly bothActed: boolean;
  /** What the turn cost after the room was Fled or Held; null on any other turn. */
  readonly fleeCost: FleeCost | null;
  /** The Flee asked for Bad Stuff and the pool had none to give. */
  readonly badPoolEmpty: boolean;
  /**
   * How close the turn was. Cleared: the surplus over the hardest threshold
   * met, summed over the stats it asks for (0 is an exact fit). Fled: minus
   * the shortfall to the nearest clearing threshold. Null when the step that
   * ended the room carried no pool.
   */
  readonly margin: number | null;
  /** Steps with more than one distinct choice, and the choices they offered in total. */
  readonly decisions: number;
  readonly options: number;
  /** Steps with exactly one legal command. */
  readonly forced: number;
  /** Steps whose legal commands were counted. */
  readonly counted: number;
  readonly commands: number;
  /** The turn's slack from a search (`slack.ts`); null when none was asked for or it found nothing to judge. */
  readonly slack: FeelSlack | null;
  /** Cards played plus cards paid as costs, both characters. */
  readonly used: number;
  /** Spendable cards (not Bad Stuff) left in the hands when the room ended; null when unknown. */
  readonly spare: number | null;
  /** Live cards per character at the lowest point of the turn and at its end (after an Ascend's heal, if it Ascended). */
  readonly liveMin: Readonly<Record<string, number>>;
  readonly liveEnd: Readonly<Record<string, number>>;
  readonly wentDown: readonly string[];
  /** Of `wentDown`, those whose Down did not end the run (`WENT_DOWN` with `out`). */
  readonly wentOut: readonly string[];
  /** Characters in last stand at any point of the turn (`LAST_STAND_BEGAN` to `LAST_STAND_ENDED`). */
  readonly lastStand: readonly string[];
  /** Characters who came out of last stand alive on this turn (`LAST_STAND_SURVIVED`). */
  readonly survived: readonly string[];
  /** The team chose to go to the Stairwell (`GO_TO_STAIRWELL`). */
  readonly stairwell: boolean;
  /** A `FLOOR_CLEARED` event: the turn ended the floor. */
  readonly ascended: boolean;
}

export interface FloorFeel {
  readonly floor: number;
  readonly turns: number;
  readonly cleared: number;
  readonly fled: number;
  /** Turns on which the room was Held. */
  readonly held: number;
  readonly ascended: boolean;
  readonly liveMin: Readonly<Record<string, number>>;
  /** Live cards when the floor's last turn ended: after the heal when it Ascended. */
  readonly liveEnd: Readonly<Record<string, number>>;
}

export interface RunMeta {
  readonly label?: string;
  readonly seed?: number;
  readonly policy?: string;
  /** Why the loop stopped, when a sim ran it (`RunResult.stopped`). */
  readonly stopped?: string;
}

export interface RunFeel {
  readonly meta: RunMeta;
  readonly characters: readonly string[];
  /** The engine's own word for how the run ended, or "Unfinished". */
  readonly outcome: string;
  readonly floor: number;
  readonly commands: number;
  readonly turns: readonly TurnFeel[];
  readonly floors: readonly FloorFeel[];
  /** Event types seen that this meter does not read, with counts. */
  readonly unknownEvents: Readonly<Record<string, number>>;
}

/** Event types the measures read, or know they can ignore. Anything else is reported as unknown. */
const KNOWN_EVENTS: ReadonlySet<string> = new Set([
  "CARD_PLAYED",
  "COST_PAID",
  "CARD_EXHAUSTED",
  "CARD_SCRAPPED",
  "CARD_SCRAPPED_FOR_STATS",
  "EXHAUST_PREVENTED",
  "STUFF_TAKEN",
  "STUFF_POOL_EMPTY",
  "ROOM_FLIPPED",
  "ROOM_CLEARED",
  "ROOM_FLED",
  "FLED_TO_BOTTOM",
  "FLED_TO_TOP",
  "FLED_RESHUFFLED",
  "WENT_DOWN",
  "REWARD_TAKEN",
  "REWARD_DECLINED",
  "REWARD_POOL_EMPTY",
  "TURN_ENDED",
  "FLOOR_CLEARED",
  "FLOOR_BUILT",
  "GAME_OVER",
  "RUN_ABORTED",
  "DRAW_CAME_UP_SHORT",
  "DRAW_BURNED",
  "LAST_STAND",
  "LAST_STAND_ESCAPED",
  // Rule switches (domain/rules.ts).
  "FLEE_FORBIDDEN",
  "ROOM_HELD",
  "LAST_STAND_BEGAN",
  "LAST_STAND_ENDED",
  "LAST_STAND_SURVIVED",
  "STAIRWELL_SET_ASIDE",
  "FLED_TO_SET_ASIDE",
  "BAD_STUFF_RESHUFFLED",
  "FLED_OUT_OF_FLOOR",
]);

/* ------------------------------------------------------------- closeness */

const meets = (pool: FeelRequirement, t: FeelRequirement): boolean => pool.oomph >= t.oomph && pool.scramble >= t.scramble;

const surplus = (pool: FeelRequirement, t: FeelRequirement): number =>
  (t.oomph > 0 ? pool.oomph - t.oomph : 0) + (t.scramble > 0 ? pool.scramble - t.scramble : 0);

const shortfall = (pool: FeelRequirement, t: FeelRequirement): number =>
  Math.max(0, t.oomph - pool.oomph) + Math.max(0, t.scramble - pool.scramble);

/** See `TurnFeel.margin`. */
export function marginOf(result: TurnResult, end: FeelRoomEnd | undefined): number | null {
  if (!end || result === "None") return null;
  const asked = end.thresholds.filter((t) => t.oomph > 0 || t.scramble > 0);
  if (asked.length === 0) return null;
  if (result === "Cleared") {
    const met = asked.filter((t) => meets(end.pool, t));
    if (met.length === 0) return null;
    return Math.min(...met.map((t) => surplus(end.pool, t)));
  }
  const gap = Math.min(...asked.map((t) => shortfall(end.pool, t)));
  // A room Fled with a clearing line met was Fled by a line that says so; it has no shortfall to report.
  return gap === 0 ? null : -gap;
}

/* --------------------------------------------------------------- the fold */

interface OpenTurn {
  turn: number;
  floor: number;
  result: TurnResult;
  fledAt: boolean;
  ended: boolean;
  played: Record<string, number>;
  commanded: Set<string>;
  satOut: string[];
  cost: { exhausted: number; badStuff: number; scrapped: number };
  badPoolEmpty: boolean;
  roomEnd: FeelRoomEnd | undefined;
  decisions: number;
  options: number;
  forced: number;
  counted: number;
  commands: number;
  slack: FeelSlack | null;
  used: number;
  liveMin: Record<string, number>;
  liveEnd: Record<string, number>;
  wentDown: string[];
  wentOut: string[];
  lastStand: string[];
  survived: string[];
  stairwell: boolean;
  ascended: boolean;
}

const liveOf = (snapshot: FeelSnapshot): Record<string, number> =>
  Object.fromEntries(Object.entries(snapshot.players).map(([c, p]) => [c, p.live]));

export function measureRun(steps: readonly FeelStep[], meta: RunMeta = {}): RunFeel {
  const characters: string[] = [];
  const unknown: Record<string, number> = {};
  const turns: OpenTurn[] = [];
  let open: OpenTurn | null = null;
  let previous: FeelSnapshot | null = null;
  // Last stand lasts from its BEGAN to its ENDED, across turns.
  const standing = new Set<string>();

  for (const step of steps) {
    for (const c of Object.keys(step.after.players)) if (!characters.includes(c)) characters.push(c);

    // A turn is the steps that share a turn number. The command that turns the
    // counter over (today, FLIP_ROOM) is the new turn's first step.
    if (!open || step.after.turn !== open.turn) {
      const standingBefore: FeelSnapshot = previous ?? step.after;
      open = {
        turn: step.after.turn,
        floor: step.after.floor,
        result: "None",
        fledAt: false,
        ended: false,
        played: {},
        commanded: new Set(),
        satOut: Object.entries(standingBefore.players)
          .filter(([, p]) => p.down)
          .map(([c]) => c),
        cost: { exhausted: 0, badStuff: 0, scrapped: 0 },
        badPoolEmpty: false,
        roomEnd: undefined,
        decisions: 0,
        options: 0,
        forced: 0,
        counted: 0,
        commands: 0,
        slack: null,
        used: 0,
        liveMin: liveOf(step.after),
        liveEnd: liveOf(step.after),
        wentDown: [],
        wentOut: [],
        lastStand: [...standing],
        survived: [],
        stairwell: false,
        ascended: false,
      };
      turns.push(open);
    }
    const turn: OpenTurn = open;

    turn.commands += 1;
    if (step.legal !== null) {
      turn.counted += 1;
      if (step.legal === 1) turn.forced += 1;
      const distinct = step.distinct ?? step.legal;
      if (distinct > 1) {
        turn.decisions += 1;
        turn.options += distinct;
      }
    }
    if (step.command.character !== undefined && step.phase === "Play" && step.pending === null) {
      turn.commanded.add(step.command.character);
    }
    if (step.command.type === "GO_TO_STAIRWELL") turn.stairwell = true;
    if (step.slack && turn.slack === null) turn.slack = step.slack;
    if (step.roomEnd && !turn.roomEnd) turn.roomEnd = step.roomEnd;

    for (const event of step.events) {
      if (!KNOWN_EVENTS.has(event.type)) unknown[event.type] = (unknown[event.type] ?? 0) + 1;
      switch (event.type) {
        case "CARD_PLAYED":
          if (event.character !== undefined) turn.played[event.character] = (turn.played[event.character] ?? 0) + 1;
          turn.used += 1;
          break;
        case "COST_PAID":
          turn.used += event.n ?? 0;
          break;
        case "ROOM_CLEARED":
          if (turn.result === "None") turn.result = "Cleared";
          break;
        case "ROOM_FLED":
          if (turn.result === "None") turn.result = "Fled";
          turn.fledAt = true;
          break;
        case "FLEE_FORBIDDEN":
          // The room stays. Whatever the rule charges for it is counted as a Flee's cost is.
          if (turn.result === "None") turn.result = "Held";
          turn.fledAt = true;
          break;
        case "LAST_STAND_BEGAN":
          if (event.character !== undefined) {
            standing.add(event.character);
            if (!turn.lastStand.includes(event.character)) turn.lastStand.push(event.character);
          }
          break;
        case "LAST_STAND_ENDED":
          if (event.character !== undefined) standing.delete(event.character);
          break;
        case "LAST_STAND_SURVIVED":
          if (event.character !== undefined) turn.survived.push(event.character);
          break;
        case "TURN_ENDED":
          turn.ended = true;
          break;
        case "CARD_EXHAUSTED":
          if (turn.fledAt && !turn.ended) turn.cost.exhausted += 1;
          break;
        case "CARD_SCRAPPED":
          if (turn.fledAt && !turn.ended && event.character !== undefined) turn.cost.scrapped += 1;
          break;
        case "STUFF_TAKEN":
          if (turn.fledAt && !turn.ended && event.stuff === "bad") turn.cost.badStuff += 1;
          break;
        case "STUFF_POOL_EMPTY":
          if (turn.fledAt && !turn.ended && event.pool === "bad") turn.badPoolEmpty = true;
          break;
        case "WENT_DOWN":
          if (event.character !== undefined) {
            turn.wentDown.push(event.character);
            if (event.out === true) turn.wentOut.push(event.character);
          }
          break;
        case "FLOOR_CLEARED":
          turn.ascended = true;
          break;
        default:
          break;
      }
    }

    for (const [c, live] of Object.entries(liveOf(step.after))) {
      // The heal on an Ascend is not a low point; only steps before it count.
      if (!turn.ascended) turn.liveMin[c] = Math.min(turn.liveMin[c] ?? live, live);
      turn.liveEnd[c] = live;
    }
    previous = step.after;
  }

  const closed: TurnFeel[] = turns
    // Setup choices made before the first room is turned belong to no turn.
    .filter((t) => t.turn > 0)
    .map((t) => {
      const acted = characters.filter((c) => (t.played[c] ?? 0) > 0 || t.commanded.has(c));
      const idle = characters.filter((c) => !acted.includes(c));
      const total = t.cost.exhausted + t.cost.badStuff + t.cost.scrapped;
      return {
        turn: t.turn,
        floor: t.floor,
        result: t.result,
        played: Object.fromEntries(characters.map((c) => [c, t.played[c] ?? 0])),
        acted,
        idle,
        satOut: t.satOut,
        bothActed: characters.length > 0 && idle.length === 0,
        fleeCost: t.result === "Fled" || t.result === "Held" ? { ...t.cost, total } : null,
        badPoolEmpty: (t.result === "Fled" || t.result === "Held") && t.badPoolEmpty,
        margin: marginOf(t.result, t.roomEnd),
        decisions: t.decisions,
        options: t.options,
        forced: t.forced,
        counted: t.counted,
        commands: t.commands,
        slack: t.slack,
        used: t.used,
        spare: t.roomEnd ? t.roomEnd.spare : null,
        liveMin: t.liveMin,
        liveEnd: t.liveEnd,
        wentDown: t.wentDown,
        wentOut: t.wentOut,
        lastStand: t.lastStand,
        survived: t.survived,
        stairwell: t.stairwell,
        ascended: t.ascended,
      };
    });

  const floors: FloorFeel[] = [];
  for (const t of closed) {
    let f = floors.find((x) => x.floor === t.floor);
    if (!f) {
      f = { floor: t.floor, turns: 0, cleared: 0, fled: 0, held: 0, ascended: false, liveMin: { ...t.liveMin }, liveEnd: { ...t.liveEnd } };
      floors.push(f);
    }
    const liveMin: Record<string, number> = { ...f.liveMin };
    for (const [c, live] of Object.entries(t.liveMin)) liveMin[c] = Math.min(liveMin[c] ?? live, live);
    floors[floors.indexOf(f)] = {
      floor: f.floor,
      turns: f.turns + 1,
      cleared: f.cleared + (t.result === "Cleared" ? 1 : 0),
      fled: f.fled + (t.result === "Fled" ? 1 : 0),
      held: f.held + (t.result === "Held" ? 1 : 0),
      ascended: f.ascended || t.ascended,
      liveMin,
      liveEnd: { ...t.liveEnd },
    };
  }

  const last = steps[steps.length - 1]?.after;
  return {
    meta,
    characters,
    outcome: last?.outcome ?? "Unfinished",
    floor: last?.floor ?? 0,
    commands: steps.length,
    turns: closed,
    floors,
    unknownEvents: unknown,
  };
}
