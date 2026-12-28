/* Exporting a run, so a playtest does not have to be copied off the screen by
 * hand.
 *
 * Three files, each for a different reader:
 *
 *   .txt   the transcript, numbered, notes in place. What goes into a
 *          design/playtests record, where a note cites a log line by number.
 *   .csv   one row per turn, derived from the event log. The shape of a run —
 *          which room, how it ended, how much was drawn, paid and taken — for
 *          reading several playtests side by side in a spreadsheet.
 *   .json  the run itself: the seed and the command log, so it replays, plus
 *          the notes with the log positions they were typed at. This is what a
 *          bug report carries.
 *
 * Nothing here reads a clock: the caller passes the moment of export, so the
 * application layer stays as pure as the domain under it.
 */

import { CARD_LIST_ID, RULES_VERSION } from "@content/index";
import { plural } from "@domain/plural";
import type { Character, DomainEvent } from "@domain/types";
import { describeEvent } from "./narrate";
import { saveOf, type Note, type SavedRun, type SessionState } from "./session";

/** A file for the browser to hand the playtester. */
export interface ExportFile {
  readonly filename: string;
  readonly mime: string;
  readonly text: string;
}

const stamp = (at: Date): string => at.toISOString().replace(/[:.]/g, "-").slice(0, 19);

const nameOf = (session: SessionState, at: Date, extension: string): string =>
  `nvu-run-${session.seed === null ? "rigged" : String(session.seed)}-${stamp(at)}.${extension}`;

const outcomeOf = (session: SessionState): string =>
  session.state.outcome ?? `in progress, phase ${session.state.phase}`;

/* --------------------------------------------------------------- the header
   Every export says what run it is and where it came from, because a log
   nobody can place is a log nobody can act on. */

interface Heading {
  readonly seed: string;
  readonly floor: number;
  readonly turn: number;
  readonly phase: string;
  readonly outcome: string;
  readonly commands: number;
  readonly notes: number;
  readonly exportedAt: string;
}

function heading(session: SessionState, at: Date): Heading {
  return {
    seed:
      session.seed === null
        ? "none — this run was rigged into place, not played"
        : String(session.seed),
    floor: session.state.floor,
    turn: session.state.turn,
    phase: session.state.phase,
    outcome: outcomeOf(session),
    commands: session.commands.length,
    notes: session.notes.length,
    exportedAt: at.toISOString(),
  };
}

/* ------------------------------------------------------------ the transcript */

/**
 * The readable log. Lines are numbered from 1 so a note in a playtest record
 * can cite them, and a typed note is a line like any other.
 */
export function runTranscript(session: SessionState, at: Date): ExportFile {
  const head = heading(session, at);
  const lines = [
    "North vs Up — playtest log",
    "",
    `floor ${String(head.floor)} · turn ${String(head.turn)} · ${head.outcome}`,
    `seed ${head.seed}`,
    `${plural(head.commands, "command")}, ${plural(head.notes, "note")}`,
    `exported ${head.exportedAt}`,
    "",
    "The .json export of this run carries the seed and the command log, and replays it exactly.",
    "",
    "--- log ---",
  ];
  const width = String(session.events.length + session.notes.length).length;
  let n = 0;
  const numbered = (text: string) => {
    n += 1;
    return `${String(n).padStart(width, " ")}. ${text}`;
  };
  for (const [index, event] of session.events.entries()) {
    for (const note of session.notes) {
      if (note.at === index) lines.push(numbered(`NOTE — ${note.text}`));
    }
    lines.push(numbered(describeEvent(event)));
  }
  for (const note of session.notes) {
    if (note.at === session.events.length) lines.push(numbered(`NOTE — ${note.text}`));
  }
  return {
    filename: nameOf(session, at, "txt"),
    mime: "text/plain",
    text: lines.join("\n") + "\n",
  };
}

/* --------------------------------------------------------- one row per turn */

export interface TurnRow {
  readonly turn: number;
  readonly floor: number;
  readonly room: string;
  readonly kind: string;
  readonly outcome: string;
  readonly red_drew: number;
  readonly gray_drew: number;
  readonly cards_played: number;
  readonly cards_paid: number;
  readonly stuff_taken: number;
  readonly stuff_missed: number;
  readonly thresholds_met: number;
  readonly went_down: string;
  readonly notes: string;
}

export const TURN_COLUMNS: readonly (keyof TurnRow)[] = [
  "turn",
  "floor",
  "room",
  "kind",
  "outcome",
  "red_drew",
  "gray_drew",
  "cards_played",
  "cards_paid",
  "stuff_taken",
  "stuff_missed",
  "thresholds_met",
  "went_down",
  "notes",
];

interface Draft {
  row: {
    -readonly [K in keyof TurnRow]: TurnRow[K];
  };
  /** The first event index this turn owns, for placing the notes. */
  start: number;
}

const draft = (turn: number, floor: number, start: number): Draft => ({
  start,
  row: {
    turn,
    floor,
    room: "",
    kind: "",
    outcome: "",
    red_drew: 0,
    gray_drew: 0,
    cards_played: 0,
    cards_paid: 0,
    stuff_taken: 0,
    stuff_missed: 0,
    thresholds_met: 0,
    went_down: "",
    notes: "",
  },
});

const drew = (c: Character): "red_drew" | "gray_drew" => (c === "Red" ? "red_drew" : "gray_drew");

/**
 * The run as one row per turn, read off the event log.
 *
 * The domain keeps no per-turn tally — `TurnRecord` is reset every Turn Start — so
 * everything here is counted from the events themselves, and a column only
 * exists where an event says enough to fill it. The turn in progress gets a
 * row too, with an empty outcome.
 */
export function turnRows(
  events: readonly DomainEvent[],
  notes: readonly Note[] = [],
  openTurn = 1,
  openFloor = 1,
): readonly TurnRow[] {
  const drafts: Draft[] = [];
  let floor = openFloor;
  let current = draft(openTurn, floor, 0);

  for (const [index, event] of events.entries()) {
    switch (event.type) {
      case "FLOOR_BUILT":
        floor = event.floor;
        current.row.floor = floor;
        break;
      case "ROOM_FLIPPED":
        current.row.room = event.room.name;
        current.row.kind = event.room.kind;
        break;
      case "CARD_DRAWN":
        current.row[drew(event.character)] += 1;
        break;
      case "CARD_PLAYED":
        current.row.cards_played += 1;
        break;
      case "COST_PAID":
        current.row.cards_paid += event.cards.length;
        break;
      case "STUFF_TAKEN":
        current.row.stuff_taken += 1;
        break;
      case "STUFF_POOL_EMPTY":
        current.row.stuff_missed += 1;
        break;
      case "THRESHOLD_MET":
        current.row.thresholds_met += 1;
        break;
      case "ROOM_CLEARED":
        current.row.outcome = "Cleared";
        break;
      case "ROOM_FLED":
        current.row.outcome = "Fled";
        break;
      case "FLEE_FORBIDDEN":
        // A Stairwell that could not be Fled (rules.stairwellFlee): neither Cleared nor Fled.
        current.row.outcome = "Held";
        break;
      case "WENT_DOWN":
        current.row.went_down = current.row.went_down
          ? `${current.row.went_down}+${event.character}`
          : event.character;
        break;
      case "TURN_ENDED":
        current.row.turn = event.turn;
        drafts.push(current);
        current = draft(event.turn + 1, floor, index + 1);
        break;
      default:
        break;
    }
  }
  drafts.push(current);

  /* A note belongs to the turn whose events come before it, so a thought typed
   * on reading "end of turn 3" is filed under turn 3 rather than turn 4. */
  for (const note of notes) {
    const owner = [...drafts].reverse().find((d) => d.start < note.at) ?? drafts[0];
    if (!owner) continue;
    owner.row.notes = owner.row.notes ? `${owner.row.notes} | ${note.text}` : note.text;
  }

  /* The turn in progress earns a row; a turn that has not begun does not. */
  const began = (d: Draft, index: number) =>
    index < drafts.length - 1 || d.start < events.length || d.row.notes !== "";
  return drafts.filter(began).map((d) => d.row);
}

const cell = (value: string | number): string => {
  const s = String(value);
  return /["\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** One row per turn, with the run's identity in a comment line above it. */
export function runTurns(session: SessionState, at: Date): ExportFile {
  const head = heading(session, at);
  const rows = turnRows(session.events, session.notes, session.state.turn, session.state.floor);
  const lines = [
    `# North vs Up — seed ${head.seed}, exported ${head.exportedAt}, ${head.outcome}`,
    TURN_COLUMNS.join(","),
    ...rows.map((row) => TURN_COLUMNS.map((c) => cell(row[c])).join(",")),
  ];
  return {
    filename: nameOf(session, at, "csv"),
    mime: "text/csv",
    text: lines.join("\n") + "\n",
  };
}

/* ------------------------------------------------------------ the run itself */

/** What a `.json` export holds. `loadSession` takes `run` and `notes` back. */
export interface RunFile {
  readonly format: "nvu-run/1";
  readonly exportedAt: string;
  /** `CARD_LIST_ID` at export time, so a later card-list change shows itself on replay instead of silently misplaying. Missing on a run recorded before this field existed. */
  readonly cards?: string;
  /** `RULES_VERSION` at export time, so a later rules change shows itself on replay instead of silently misplaying. Missing on a run recorded before this field existed. */
  readonly rules?: string;
  /** The full kit revision at export time, `R29.C43-v1`: the rules and card list above plus the engine count, which only git knows (design/loop/spec.md). Tells two runs of the same rules and cards on different engine builds apart. Missing when the exporter was not told it. */
  readonly kit?: string;
  readonly floor: number;
  readonly turn: number;
  readonly phase: string;
  readonly outcome: string | null;
  /**
   * The rule set the run was played under (design/lab/rulesets/<id>.yaml):
   * its id, the hash of exactly what it resolved to, and the rule options it
   * names. Missing on a run played by the rulebook and the card list alone.
   * `cards` is then the id of the rule set's card list, and `rules` carries
   * the hash when any rule option is set (`rulesFieldOf`), so a reader that
   * knows nothing of rule sets refuses the file instead of misplaying it.
   */
  readonly ruleset?: RunRulesetStamp;
  /** The seed and the command log: a fold of `execute` over this is the run. */
  readonly run: SavedRun | null;
  /** `at` indexes into `log`, so a note reads back between the same two lines. */
  readonly notes: readonly Note[];
  readonly log: readonly string[];
}

/** What a run file says about its rule set. */
export interface RunRulesetStamp {
  readonly id: string;
  readonly hash: string;
  readonly options: Readonly<Record<string, unknown>>;
}

/** A rule set as a reader of run files has it in hand: resolved from its file, or bundled with the table. */
export interface RunRuleset {
  readonly id: string;
  readonly hash: string;
  readonly cardListId: string;
  readonly base: { readonly rules: string };
  readonly rules: Readonly<Record<string, unknown>>;
}

/**
 * The `rules` field of a run under a rule set: the base rules version, or with
 * any rule option set, that version plus the rule set's hash. A rule set that
 * changes only rule options has today's card list, so without this a reader
 * that knows nothing of rule sets would open the file under the default rules.
 */
export const rulesFieldOf = (ruleset: Pick<RunRuleset, "hash" | "base" | "rules">): string =>
  Object.keys(ruleset.rules).length === 0 ? ruleset.base.rules : `${ruleset.base.rules}+${ruleset.hash}`;

/**
 * Why a run file cannot be replayed here, or null if it can.
 *
 * With no rule set on either side: `"cards"` or `"rules"`, whichever the
 * recording is missing or does not match on this build, checked in that
 * order. Neither the cards a run names nor the rules that ran it can be
 * replayed once either has moved on.
 *
 * `current` is the rule set the reader would replay under. `"ruleset"` when
 * the file names a rule set and `current` is another one (or the same id
 * resolved to something else: the hash is what is compared), and when only one
 * side has a rule set and the two are not the same game. A rule set that
 * changes nothing, the baseline, is the same game as none.
 */
export function mismatchedField(
  file: Pick<RunFile, "cards" | "rules" | "ruleset">,
  current: RunRuleset | null = null,
): "cards" | "rules" | "ruleset" | null {
  if (file.ruleset && current) return file.ruleset.hash === current.hash ? null : "ruleset";
  const cards = current?.cardListId ?? CARD_LIST_ID;
  const rules = current ? rulesFieldOf(current) : RULES_VERSION;
  if (file.ruleset || current) return file.cards === cards && file.rules === rules ? null : "ruleset";
  if (file.cards !== cards) return "cards";
  if (file.rules !== rules) return "rules";
  return null;
}

/** The sentence for a refused run file: `subject` is "That run" or the file's name. */
export function mismatchSentence(
  subject: string,
  file: Pick<RunFile, "cards" | "rules" | "ruleset">,
  mismatch: "cards" | "rules" | "ruleset",
  current: RunRuleset | null = null,
): string {
  if (mismatch === "ruleset") {
    const recorded = file.ruleset
      ? `under rule set ${file.ruleset.id} (hash ${file.ruleset.hash})`
      : "with no rule set, on the rulebook and the card list alone";
    const here = current ? `rule set ${current.id} (hash ${current.hash})` : "no rule set";
    return `${subject} was recorded ${recorded}; this is ${here}. A run replays only under the rule set it was played under.`;
  }
  const label = mismatch === "cards" ? "card list" : "rules";
  const recorded = (mismatch === "cards" ? file.cards : file.rules) ?? "none recorded";
  return `${subject} was recorded on a different ${label} (${recorded}).`;
}

/** The run as a run file holds it: what the `.json` export writes, and what the browser keeps. `ruleset` is the rule set the run is under, if any. */
export function runFile(session: SessionState, at: Date, kit?: string, ruleset?: RunRuleset | null): RunFile {
  return {
    format: "nvu-run/1",
    exportedAt: at.toISOString(),
    cards: ruleset ? ruleset.cardListId : CARD_LIST_ID,
    rules: ruleset ? rulesFieldOf(ruleset) : RULES_VERSION,
    ...(kit === undefined ? {} : { kit }),
    ...(ruleset ? { ruleset: { id: ruleset.id, hash: ruleset.hash, options: ruleset.rules } } : {}),
    floor: session.state.floor,
    turn: session.state.turn,
    phase: session.state.phase,
    outcome: session.state.outcome,
    run: saveOf(session),
    notes: session.notes,
    log: session.events.map(describeEvent),
  };
}

export function runData(session: SessionState, at: Date, kit?: string, ruleset?: RunRuleset | null): ExportFile {
  return {
    filename: nameOf(session, at, "json"),
    mime: "application/json",
    text: JSON.stringify(runFile(session, at, kit, ruleset), null, 2) + "\n",
  };
}

/** The three exports, in the order the buttons offer them. `kit` is the kit revision the caller knows, if any, and `ruleset` the rule set the run is under; only the `.json` run file records them. */
export const EXPORTS: readonly {
  readonly extension: "txt" | "csv" | "json";
  readonly what: string;
  readonly build: (session: SessionState, at: Date, kit?: string, ruleset?: RunRuleset | null) => ExportFile;
}[] = [
  { extension: "txt", what: "the log as you read it, notes in place", build: runTranscript },
  { extension: "csv", what: "one row per turn, for a spreadsheet", build: runTurns },
  { extension: "json", what: "the seed and the command log — this run replays", build: runData },
];
