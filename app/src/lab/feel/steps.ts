/* The feel meter's input: one slim, serialisable record per accepted command.
 *
 * The meter never reads `GameState` or `DomainEvent` directly. It reads
 * `FeelStep`s, and `toFeelStep` is the one place an engine's state and events
 * are turned into them. That function is duck-typed on purpose and this file
 * imports nothing:
 *
 *   - a rule switch may add commands, events and state fields the meter has
 *     never seen, and they must pass through without a throw;
 *   - a recorded playtest replays only on the commit that recorded it, whose
 *     state and events are older shapes of today's. The dump script
 *     (`cli/lab/feel-dump-steps.ts`) runs on that commit's engine and calls
 *     this same function, so old and new runs are measured by one instrument.
 *
 * What the engine alone can answer (the stat pool, a threshold's requirement,
 * how many commands are legal) is asked of the engine by the caller and passed
 * in as `StepExtras`; nothing here re-implements a rule.
 */

/** One character's piles, as counts. */
export interface FeelPlayer {
  readonly deck: number;
  readonly hand: number;
  readonly discard: number;
  readonly exhaust: number;
  /** Cards that can still come back to hand without an Ascend: deck + hand + discard. */
  readonly live: number;
  readonly down: boolean;
  /** Bad Stuff cards in hand. */
  readonly bad: number;
}

/** The state after a command, as far as the meter reads it. */
export interface FeelSnapshot {
  readonly turn: number;
  readonly floor: number;
  readonly phase: string;
  readonly outcome: string | null;
  readonly players: Readonly<Record<string, FeelPlayer>>;
  /** Cards left in the Bad Stuff and Good Stuff pools; null when the state has none. */
  readonly badPool: number | null;
  readonly goodPool: number | null;
}

/** An event, cut down to what the meter reads. An unknown type keeps its name and its character. */
export interface FeelEvent {
  readonly type: string;
  readonly character?: string;
  /** `STUFF_TAKEN`: which kind of Stuff the card is. */
  readonly stuff?: "good" | "bad";
  /** `STUFF_POOL_EMPTY`: which pool. */
  readonly pool?: "good" | "bad";
  /** `GAME_OVER`. */
  readonly outcome?: string;
  /** `FLOOR_CLEARED`, `FLOOR_BUILT`. */
  readonly floor?: number;
  /** `COST_PAID`: how many cards. */
  readonly n?: number;
  /** `WENT_DOWN` under a rule that lets the run go on: the character is out, not the run over. */
  readonly out?: true;
}

/** One stat requirement, both stats; 0 means the line does not ask for that stat. */
export interface FeelRequirement {
  readonly oomph: number;
  readonly scramble: number;
}

/** The pool and the room's clearing thresholds at the moment a room ended. */
export interface FeelRoomEnd {
  readonly pool: FeelRequirement;
  /** Every threshold that would have Cleared the room, as the engine required it that turn. */
  readonly thresholds: readonly FeelRequirement[];
  /** Cards left in the hands when play ended that could still have been spent: every held card that is not Bad Stuff. */
  readonly spare: number;
}

/** See `slack.ts`. */
export interface FeelSlack {
  readonly best: number;
  readonly exact: boolean;
}

export interface FeelStep {
  readonly command: { readonly type: string; readonly character?: string };
  /** The phase and the pending question the command was issued in. */
  readonly phase: string;
  readonly pending: string | null;
  /** How many commands were legal, and how many once payments and orderings are folded together; null when not counted. */
  readonly legal: number | null;
  readonly distinct: number | null;
  readonly events: readonly FeelEvent[];
  readonly after: FeelSnapshot;
  /** Present on the step whose events end a room. */
  readonly roomEnd?: FeelRoomEnd;
  /** Present on the step that opens a Play phase, when a search was asked for: the turn's slack, or null when the search found no pool to judge. */
  readonly slack?: FeelSlack | null;
}

/** What only the engine can answer, asked by the caller. Every field is optional. */
export interface StepExtras {
  readonly legal?: number | null;
  readonly distinct?: number | null;
  /** The shared stat pool in the state before the command. */
  readonly pool?: FeelRequirement | null;
  /** The active room's clearing thresholds in the state before the command. */
  readonly thresholds?: readonly FeelRequirement[] | null;
  /** The turn's slack, for the step that opens a Play phase. */
  readonly slack?: FeelSlack | null;
}

/* ------------------------------------------------------------ duck typing */

type Bag = Readonly<Record<string, unknown>>;

const isBag = (v: unknown): v is Bag => typeof v === "object" && v !== null && !Array.isArray(v);
const bagOf = (v: unknown): Bag => (isBag(v) ? v : {});
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const num = (v: unknown, fallback = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const lengthOf = (v: unknown): number => (Array.isArray(v) ? v.length : 0);

/** The character keys of a state: every top-level value that has a `deck` and a `hand`. */
export function characterKeys(state: unknown): readonly string[] {
  const s = bagOf(state);
  const direct = Object.keys(s).filter((k) => {
    const p = s[k];
    return isBag(p) && Array.isArray(p.deck) && Array.isArray(p.hand);
  });
  return direct;
}

const isBadStuff = (card: unknown): boolean => /bad/i.test(str(bagOf(card).kind) ?? "");
const isGoodStuff = (card: unknown): boolean => /good/i.test(str(bagOf(card).kind) ?? "");

function playerOf(player: unknown): FeelPlayer {
  const p = bagOf(player);
  const deck = lengthOf(p.deck);
  const hand = lengthOf(p.hand);
  const discard = lengthOf(p.discard);
  // Rules 0.1 had no Exhaust pile: its discard pile was where lost cards went
  // and nothing came back from it before an Ascend. There, live is deck + hand.
  const hasExhaust = Array.isArray(p.exhaust);
  const exhaust = hasExhaust ? lengthOf(p.exhaust) : discard;
  return {
    deck,
    hand,
    discard: hasExhaust ? discard : 0,
    exhaust,
    live: deck + hand + (hasExhaust ? discard : 0),
    down: p.down === true,
    bad: Array.isArray(p.hand) ? p.hand.filter(isBadStuff).length : 0,
  };
}

export function snapshotOf(state: unknown): FeelSnapshot {
  const s = bagOf(state);
  const pools = bagOf(s.pools);
  const players: Record<string, FeelPlayer> = {};
  for (const key of characterKeys(s)) players[key] = playerOf(s[key]);
  return {
    turn: num(s.turn),
    floor: num(s.floor),
    phase: str(s.phase) ?? "",
    outcome: str(s.outcome) ?? null,
    players,
    badPool: Array.isArray(pools.badStuff) ? pools.badStuff.length : null,
    goodPool: Array.isArray(pools.goodStuff) ? pools.goodStuff.length : null,
  };
}

/** Events the meter has no use for and that are too many to keep. Anything not listed is kept. */
const DROPPED: ReadonlySet<string> = new Set([
  "CARD_DRAWN",
  "CARD_DISCARDED",
  "CARD_MOVED",
  "CARD_TO_HAND",
  "CARDS_PEEKED",
  "CARDS_TO_BOTTOM",
  "CARDS_SHUFFLED_IN",
  "ROOMS_PEEKED",
  "ROOMS_REVEALED",
  "ROOMS_TO_BOTTOM",
  "REWARD_REVEALED",
  "GOOD_STUFF_REVEALED",
  "THRESHOLD_MET",
  "PHASE_STARTED",
  "PHASE_ENDED",
  "CLEANUP_BEGAN",
  "DISCARD_RESHUFFLED",
]);

export function eventOf(event: unknown): FeelEvent | null {
  const e = bagOf(event);
  const type = str(e.type);
  if (type === undefined || DROPPED.has(type)) return null;
  const character = str(e.character);
  const base: { type: string; character?: string } = character === undefined ? { type } : { type, character };
  switch (type) {
    case "STUFF_TAKEN":
      return isBadStuff(e.card) ? { ...base, stuff: "bad" } : isGoodStuff(e.card) ? { ...base, stuff: "good" } : base;
    case "STUFF_POOL_EMPTY":
      return { ...base, pool: /bad/i.test(str(e.pool) ?? "") ? "bad" : "good" };
    case "GAME_OVER": {
      const outcome = str(e.outcome);
      return outcome === undefined ? base : { ...base, outcome };
    }
    case "FLOOR_CLEARED":
    case "FLOOR_BUILT":
      return { ...base, floor: num(e.floor) };
    case "COST_PAID":
      return { ...base, n: lengthOf(e.cards) };
    case "WENT_DOWN":
      return e.out === true ? { ...base, out: true } : base;
    default:
      return base;
  }
}

/** `FLEE_FORBIDDEN` ends the fight for the turn as a Flee does, though the room stays. */
export const ROOM_END_TYPES: ReadonlySet<string> = new Set(["ROOM_CLEARED", "ROOM_FLED", "FLEE_FORBIDDEN"]);

/** One accepted command as the meter reads it. Never throws on a shape it does not know. */
export function toFeelStep(
  before: unknown,
  command: unknown,
  after: unknown,
  events: readonly unknown[],
  extras: StepExtras = {},
): FeelStep {
  const b = bagOf(before);
  const c = bagOf(command);
  const type = str(c.type) ?? "UNKNOWN";
  const character = str(c.character);
  const slim = events.map(eventOf).filter((e): e is FeelEvent => e !== null);
  const endsRoom = slim.some((e) => ROOM_END_TYPES.has(e.type));
  const step: {
    -readonly [K in keyof FeelStep]: FeelStep[K];
  } = {
    command: character === undefined ? { type } : { type, character },
    phase: str(b.phase) ?? "",
    pending: str(bagOf(b.pending).kind) ?? null,
    legal: extras.legal ?? null,
    distinct: extras.distinct ?? null,
    events: slim,
    after: snapshotOf(after),
  };
  if (endsRoom && extras.pool && extras.thresholds) {
    const spare = characterKeys(b)
      .map((key) => playerOf(b[key]))
      .reduce((n, p) => n + p.hand - p.bad, 0);
    step.roomEnd = { pool: extras.pool, thresholds: extras.thresholds, spare };
  }
  if (extras.slack !== undefined) step.slack = extras.slack;
  return step;
}

/**
 * How many genuinely different things a list of legal commands offers: two
 * `PLAY_CARD`s of the same card that differ only in which cards pay, or two
 * answers that differ only in the order of the cards they name, count once.
 * "Which card do I play" is the decision at the table; "which two cards pay"
 * is bookkeeping most of the time.
 */
export function distinctChoices(legal: readonly unknown[]): number {
  const keys = new Set<string>();
  for (const raw of legal) {
    const c = bagOf(raw);
    const parts: string[] = [str(c.type) ?? "UNKNOWN"];
    for (const field of Object.keys(c).sort()) {
      if (field === "type" || field === "payWith" || field === "bottom") continue;
      const v = c[field];
      parts.push(`${field}=${Array.isArray(v) ? [...v].map(String).sort().join(",") : JSON.stringify(v)}`);
    }
    keys.add(parts.join("|"));
  }
  return keys.size;
}

/** Reads a step back from JSON, filling what an older dump did not write. */
export function reviveStep(raw: unknown): FeelStep {
  const r = bagOf(raw);
  const command = bagOf(r.command);
  const after = bagOf(r.after);
  const players: Record<string, FeelPlayer> = {};
  for (const [key, value] of Object.entries(bagOf(after.players))) {
    const p = bagOf(value);
    players[key] = {
      deck: num(p.deck),
      hand: num(p.hand),
      discard: num(p.discard),
      exhaust: num(p.exhaust),
      live: num(p.live, num(p.deck) + num(p.hand) + num(p.discard)),
      down: p.down === true,
      bad: num(p.bad),
    };
  }
  const character = str(command.character);
  const type = str(command.type) ?? "UNKNOWN";
  const step: { -readonly [K in keyof FeelStep]: FeelStep[K] } = {
    command: character === undefined ? { type } : { type, character },
    phase: str(r.phase) ?? "",
    pending: str(r.pending) ?? null,
    legal: typeof r.legal === "number" ? r.legal : null,
    distinct: typeof r.distinct === "number" ? r.distinct : null,
    events: (Array.isArray(r.events) ? r.events : [])
      .filter(isBag)
      .filter((e) => typeof e.type === "string") as unknown as FeelEvent[],
    after: {
      turn: num(after.turn),
      floor: num(after.floor),
      phase: str(after.phase) ?? "",
      outcome: str(after.outcome) ?? null,
      players,
      badPool: typeof after.badPool === "number" ? after.badPool : null,
      goodPool: typeof after.goodPool === "number" ? after.goodPool : null,
    },
  };
  if (isBag(r.roomEnd) && isBag(r.roomEnd.pool) && Array.isArray(r.roomEnd.thresholds)) {
    const req = (v: unknown): FeelRequirement => ({ oomph: num(bagOf(v).oomph), scramble: num(bagOf(v).scramble) });
    step.roomEnd = { pool: req(r.roomEnd.pool), thresholds: r.roomEnd.thresholds.map(req), spare: num(r.roomEnd.spare) };
  }
  if (r.slack === null) step.slack = null;
  else if (isBag(r.slack) && typeof r.slack.best === "number") step.slack = { best: r.slack.best, exact: r.slack.exact === true };
  return step;
}
