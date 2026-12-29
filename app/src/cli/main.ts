/* The terminal. Everything that reads a clock, a file or the argument list is
 * here and nowhere below it. `bin/nvu help` prints the usage.
 *
 * `play` has no interactive loop: the run file is the only state, and each
 * call loads it, replays the command log from the seed, applies one move, and
 * writes the file back (design/cli-sim/spec.md, play).
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { stdout } from "node:process";

import { mismatchedField, mismatchSentence, runData, type RunFile } from "@application/exportRun";
import { PROPOSED_MARK, ruleSetText } from "@application/rulesText";
import { logLines, tailEvents } from "@application/narrate";
import { createSession, loadSession, type Note, type SavedRun, type Session } from "@application/session";
import { CARD_CONTENT, CARD_LIST_ID, CARDS_VERSION, RULES_VERSION } from "@content/index";
import { resolveCardName } from "@content/names";
import { plural } from "@domain/plural";
import type { CardContent } from "@domain/printed";
import type { RuleOptions } from "@domain/rules";
import {
  costOf,
  enterInShownOrder,
  enterableRooms,
  goToStairwell,
  payOptions,
  playableCards,
  stairwellsOnOffer,
} from "@domain/queries";
import type { Card, CardId, Character, Command, GameState, RoomId, Stat } from "@domain/types";
import type { ResolvedRuleset } from "@lab/ruleset";
import { CHARACTERS, playerOf } from "@domain/verbs";
import { POLICIES, randomPolicy } from "@sim/policy";
import { compareReports } from "@sim/compare";
import { buildReport, type BalanceReport } from "@sim/report";
import { seedsFrom, simulate, type RunResult, type StopReason } from "@sim/run";
import {
  parseRequest,
  USAGE,
  UsageError,
  type CardRequest,
  type CompareRequest,
  type FuzzRequest,
  type PlayAction,
  type PlayRequest,
  type ReplayRequest,
  type RulesRequest,
  type SimRequest,
} from "./args";
import { loadRulesetFile, rulesetPath } from "./lab/loadRuleset";
import { renderCapacity, renderComparison } from "./capacityRender";
import { reportsForRefs } from "./compare";
import { answerDraw } from "./draw";
import { cardLine, moveHint, printedFaceLine, printedRoomLines, renderTable, shortStatusLines } from "./render";

const content = CARD_CONTENT;

/** The kit revision, `R29.C43-v1`, as `bin/nvu` had `tools/kit-revision.sh` print it: v is counted from git, so the launcher passes it in. Unset when main.ts is run some other way. */
const KIT_REVISION = process.env.NVU_KIT_REVISION || undefined;

/** A card or a Room, named the same way (`bin/nvu card NAME`) — matched against both at once, so an ambiguous name across the two is refused like any other. */
const printables = (from: CardContent) => [
  ...from.cards.map((face) => ({ kind: "card" as const, name: face.name, face })),
  ...from.rooms.map((face) => ({ kind: "room" as const, name: face.name, face })),
];

const out = (text: string): void => {
  stdout.write(text.endsWith("\n") ? text : text + "\n");
};

// `bin/nvu replay run.json | head` closes the pipe early; that is not an error.
stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});

/** A move the engine or the CLI's own name resolution refused. Never the help text. */
class MoveRefused extends Error {}

/** A run file that cannot be played or replayed here: printed as one line, exit 2, never the help text. */
class RunRefused extends Error {}

/* ------------------------------------------------------------ rule sets */

/**
 * A rule set read off disk (design/lab/rulesets/<id>.yaml, or a file), or the
 * usage error saying why it cannot be: a missing file, or anything the loader
 * refuses in it.
 */
function readRuleset(name: string): ResolvedRuleset {
  const path = rulesetPath(name);
  if (!existsSync(path)) {
    throw new UsageError(
      `No rule set at ${path}. --ruleset wants an id in design/lab/rulesets, or a .yaml file.`,
    );
  }
  try {
    return loadRulesetFile(name);
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

/**
 * The rule set a run file is played or replayed under: the one it names, read
 * from `given` (a `--ruleset` on this call) or by its id, and only if it still
 * resolves to what the file recorded. Null for a file with no rule set and no
 * `--ruleset`, which plays on the rulebook and the card list as it always has.
 */
function rulesetOfRun(path: string, file: RunFile, given: string | null): ResolvedRuleset | null {
  if (!file.ruleset && given === null) return null;
  let ruleset: ResolvedRuleset | null = null;
  if (given !== null) {
    ruleset = readRuleset(given);
  } else if (file.ruleset) {
    if (!existsSync(rulesetPath(file.ruleset.id))) {
      throw new RunRefused(
        `${path} was recorded under rule set ${file.ruleset.id} (hash ${file.ruleset.hash}), and there is no ` +
          `design/lab/rulesets/${file.ruleset.id}.yaml here. Pass the rule set's file with --ruleset FILE.`,
      );
    }
    ruleset = readRuleset(file.ruleset.id);
  }
  const mismatch = mismatchedField(file, ruleset);
  if (mismatch !== null) throw new RunRefused(`${mismatchSentence(path, file, mismatch, ruleset)} Not replaying.`);
  return ruleset;
}

const rulesOf = (ruleset: ResolvedRuleset | null): Partial<RuleOptions> | undefined =>
  ruleset ? (ruleset.rules as Partial<RuleOptions>) : undefined;

/** The line a run under a rule set opens with, so nobody reads a proposal's run as the game's. */
const rulesetLine = (ruleset: ResolvedRuleset): string =>
  `Rule set ${ruleset.id} (hash ${ruleset.hash}): ${ruleset.title}. ${PROPOSED_MARK}. ` +
  `What differs from the rulebook: bin/nvu rules --ruleset ${ruleset.id}`;

/* ------------------------------------------------------------ run files */

function readRunFile(path: string): RunFile {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    (parsed as { format?: unknown }).format !== "nvu-run/1"
  ) {
    throw new UsageError(`${path} is not an nvu-run/1 run file.`);
  }
  return parsed as RunFile;
}

function writeRunFile(path: string, session: Session, ruleset: ResolvedRuleset | null = null): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, runData(session.getState(), new Date(), KIT_REVISION, ruleset).text);
}

/** `loadSession`, with any load failure recast as the CLI's usage-error idiom. */
function loadRun(saved: SavedRun, notes: readonly Note[], ruleset: ResolvedRuleset | null = null): Session {
  try {
    return loadSession(saved, ruleset?.content ?? content, notes, rulesOf(ruleset));
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

/* -------------------------------------------------------- the run pointer */

/** `play new` records the run it started here; later calls default to it. */
const CURRENT = join("runs", "current");

function runPathFor(action: string, run: string | null, seed: number | null): string {
  if (run !== null) return run;
  if (seed !== null) return join("runs", `${String(seed)}.json`);
  if (existsSync(CURRENT)) {
    const current = readFileSync(CURRENT, "utf8").trim();
    if (current !== "") return current;
  }
  throw new UsageError(
    `play ${action} has no run to act on: start one with play new, or pass --run FILE.`,
  );
}

function rememberRun(path: string): void {
  mkdirSync(dirname(path), { recursive: true });
  mkdirSync(dirname(CURRENT), { recursive: true });
  writeFileSync(CURRENT, `${path}\n`);
}

/**
 * Resolve, remember and load the run a command acts on: the preamble every
 * continuing `play` move shares (`show`, `pile`, and every move but `new`).
 */
function openRun(
  action: string,
  run: string | null,
  seed: number | null = null,
  givenRuleset: string | null = null,
): { path: string; session: Session; ruleset: ResolvedRuleset | null } {
  const path = runPathFor(action, run, seed);
  rememberRun(path);
  if (!existsSync(path)) throw new UsageError(`${path} does not exist. Start it with play new.`);
  const file = readRunFile(path);
  if (!file.run) throw new UsageError(`${path} was not played from a seed and cannot continue.`);
  const ruleset = rulesetOfRun(path, file, givenRuleset);
  return { path, session: loadRun(file.run, file.notes, ruleset), ruleset };
}

/* ------------------------------------------------------ naming a character */

function matchCharacter(raw: string): Character {
  const found = CHARACTERS.find((c) => c.toLowerCase() === raw.toLowerCase());
  if (!found) throw new MoveRefused(`"${raw}" is not a character — choose Red or Gray.`);
  return found;
}

const STATS: readonly Stat[] = ["Oomph", "Scramble"];

function matchStat(raw: string): Stat {
  const found = STATS.find((s) => s.toLowerCase() === raw.toLowerCase());
  if (!found) throw new MoveRefused(`"${raw}" is not a stat — choose Oomph or Scramble.`);
  return found;
}

/* ------------------------------------------------------- building commands */

/**
 * Resolve each name against `candidates` in turn, narrowing to what is left
 * unconsumed after every match — the shape a payer list, a `choose` answer
 * and an `order` answer all share.
 */
function resolveEach<T extends { readonly id: CardId | RoomId; readonly name: string }>(
  names: readonly string[],
  candidates: readonly T[],
): T[] {
  const consumed = new Set<CardId | RoomId>();
  const resolved: T[] = [];
  for (const name of names) {
    const pool = candidates.filter((c) => !consumed.has(c.id));
    const named = resolveCardName(name, pool);
    if (!named.ok) throw new MoveRefused(named.reason);
    consumed.add(named.card.id);
    resolved.push(named.card);
  }
  return resolved;
}

function buildPlayCard(
  state: GameState,
  action: Extract<PlayAction, { kind: "card" }>,
): Command {
  if (state.phase !== "Play") {
    throw new MoveRefused(`Cannot play a card during the ${state.phase} phase.`);
  }
  const character = matchCharacter(action.character);
  const named = resolveCardName(action.name, playableCards(state, character));
  if (!named.ok) {
    if (state.pending === null && !playerOf(state, character).down) {
      const inHand = resolveCardName(action.name, playerOf(state, character).hand);
      if (inHand.ok) {
        const cost = costOf(state, character, inHand.card);
        const held = payOptions(state, character, inHand.card.id).length;
        throw new MoveRefused(
          `${inHand.card.name} costs ${String(cost)}; you hold ${String(held)} other card${held === 1 ? "" : "s"}.`,
        );
      }
    }
    throw new MoveRefused(named.reason);
  }
  const card = named.card;

  const payWith = resolveEach(action.pay, payOptions(state, character, card.id)).map((c) => c.id);
  const cost = costOf(state, character, card);
  if (payWith.length !== cost) {
    throw new MoveRefused(`${card.name} costs ${String(cost)}; ${String(payWith.length)} named.`);
  }
  return { type: "PLAY_CARD", character, cardId: card.id, payWith };
}

function buildChoose(state: GameState, action: Extract<PlayAction, { kind: "choose" }>): Command {
  const pending = state.pending;
  if (!pending) throw new MoveRefused("Nothing is waiting to be answered.");

  if (pending.kind === "ChooseCharacter") {
    const [only, ...extra] = action.names;
    if (only === undefined || extra.length > 0) {
      throw new MoveRefused(`Choose one of: ${pending.options.join(", ")}.`);
    }
    const character = pending.options.find((c) => c.toLowerCase() === only.toLowerCase());
    if (!character) {
      throw new MoveRefused(`"${only}" is not one of: ${pending.options.join(", ")}.`);
    }
    return { type: "CHOOSE_CHARACTER", character };
  }

  if (pending.kind === "ChoosePile") {
    const typed = action.names.join(" ").toLowerCase();
    const exact = pending.options.filter((p) => p.toLowerCase() === typed);
    const matches = exact.length > 0 ? exact : pending.options.filter((p) => p.toLowerCase().startsWith(typed));
    const [only, ...extra] = matches;
    if (!only || extra.length > 0) {
      throw new MoveRefused(`Choose one of: ${pending.options.join(", ")}.`);
    }
    return { type: "CHOOSE_PILE", pile: only };
  }

  if (pending.kind === "ChooseOutcome") {
    const typed = action.names.join(" ").trim();
    const listed = pending.options.map((o, i) => `${String(i + 1)}) ${o}`).join(" ");
    const refuse = () => new MoveRefused(`Choose one of: ${listed}`);
    if (/^\d+$/.test(typed)) {
      const index = Number(typed) - 1;
      if (index < 0 || index >= pending.options.length) throw refuse();
      return { type: "CHOOSE_OUTCOME", index };
    }
    const index = pending.options.findIndex((o) => o.toLowerCase() === typed.toLowerCase());
    if (index < 0) throw refuse();
    return { type: "CHOOSE_OUTCOME", index };
  }

  if (pending.kind === "ChooseStat") {
    const [only, ...extra] = action.names;
    if (only === undefined || extra.length > 0) {
      throw new MoveRefused(`Choose one of: ${pending.options.join(", ")}.`);
    }
    const stat = matchStat(only);
    if (!pending.options.includes(stat)) {
      throw new MoveRefused(`"${only}" is not one of: ${pending.options.join(", ")}.`);
    }
    return { type: "CHOOSE_STAT", stat };
  }

  if (pending.kind === "ChooseBottom") {
    const cardIds = resolveEach(action.names, pending.cards).map((c) => c.id);
    return { type: "CHOOSE_CARDS", cardIds };
  }

  if (pending.kind === "ChooseCards") {
    const cardIds = resolveEach(action.names, pending.options).map((c) => c.id);
    return { type: "CHOOSE_CARDS", cardIds };
  }

  if (pending.kind === "ChooseExhaust") {
    // "deck" for the top of the deck; "hand <Card>" or "discard <Card>" where both hold one,
    // quoted whole or not.
    const [first, ...rest] = action.names.flatMap((n) => {
      const zoned = /^(hand|discard)\s+(.+)$/i.exec(n);
      return zoned?.[1] && zoned[2] ? [zoned[1], zoned[2]] : [n];
    });
    if (first === undefined) throw new MoveRefused("Name a card, or choose deck.");
    if (first.toLowerCase() === "deck" && rest.length === 0) {
      if (pending.deck === 0) throw new MoveRefused("The deck is empty.");
      return { type: "EXHAUST_CARD", cardId: null };
    }
    const p = playerOf(state, pending.character);
    const zone = first.toLowerCase();
    const from =
      zone === "hand" ? p.hand : zone === "discard" ? p.discard : null;
    const words = from ? rest : action.names;
    const pool = from ? pending.options.filter((c) => from.some((x) => x.id === c.id)) : pending.options;
    const [card] = resolveEach([words.join(" ")], pool);
    if (!card) throw new MoveRefused("Name a card, or choose deck.");
    return { type: "EXHAUST_CARD", cardId: card.id };
  }

  if (pending.kind === "ChooseDraw") {
    const answer = answerDraw(pending.options, action.names);
    if (!answer.ok) throw new MoveRefused(answer.reason);
    return answer.command;
  }

  if (pending.kind === "ChooseRoom") {
    const [entered, ...bottom] = resolveEach(action.names, pending.options);
    if (!entered) {
      throw new MoveRefused(`Enter one of: ${enterableRooms(pending).map((r) => r.name).join(", ")}.`);
    }
    if (bottom.length > 0 && !pending.ordersRest) {
      throw new MoveRefused("The other rooms go to the bottom in a random order: name only the room to enter.");
    }
    if (bottom.length === 0) return enterInShownOrder(pending, entered.id);
    return { type: "CHOOSE_ROOM", roomId: entered.id, bottom: bottom.map((r) => r.id) };
  }

  if (pending.kind === "ChooseGoodStuff") {
    if (action.names.length > 1) {
      throw new MoveRefused(`Keep 1 of: ${pending.options.map((c) => c.name).join(", ")}, or none.`);
    }
    const cardIds = resolveEach(action.names, pending.options).map((c) => c.id);
    return { type: "CHOOSE_CARDS", cardIds };
  }

  throw new MoveRefused(`Waiting on: ${pending.prompt}`);
}

/**
 * `play stairwell [Name] [Room...]`: go to a set-aside Stairwell (a rule set
 * with `stairwell: chosen`). With no name it is the one on offer. With rooms
 * revealed in a run that asks for orders, the names after the Stairwell are
 * the revealed rooms in the order they go to the bottom (default: as shown).
 */
function buildStairwell(state: GameState, action: Extract<PlayAction, { kind: "stairwell" }>): Command {
  const offered = stairwellsOnOffer(state);
  if (offered.length === 0) {
    if (state.rules.stairwell !== "chosen") {
      throw new MoveRefused("The Stairwell is in the Floor deck under these rules: you meet it when it is revealed.");
    }
    if (state.heldRoom) throw new MoveRefused(`You are still facing ${state.heldRoom.name}: flip to face it again.`);
    if (state.stairwells.length === 0) throw new MoveRefused("No Stairwell is set aside right now.");
    throw new MoveRefused(`You cannot go to ${state.stairwells.map((r) => r.name).join(", ")} right now.`);
  }
  const [named, ...bottomNames] = action.names;
  let stairwell = offered[0];
  if (named !== undefined) {
    [stairwell] = resolveEach([named], offered);
  } else if (offered.length > 1) {
    throw new MoveRefused(`Name one: stairwell <Name> — one of: ${offered.map((r) => r.name).join(", ")}.`);
  }
  if (!stairwell) throw new MoveRefused("No Stairwell is on offer.");
  const pending = state.pending;
  if (bottomNames.length === 0) return goToStairwell(state, stairwell);
  if (pending?.kind !== "ChooseRoom" || !pending.ordersRest) {
    throw new MoveRefused(
      pending?.kind === "ChooseRoom"
        ? "The revealed rooms go to the bottom in a random order: name only the Stairwell."
        : "No rooms are revealed: name only the Stairwell.",
    );
  }
  const bottom = resolveEach(bottomNames, pending.options);
  if (bottom.length !== pending.options.length) {
    throw new MoveRefused(
      `Name every revealed room in the order they go to the bottom: ${pending.options.map((r) => r.name).join(", ")}.`,
    );
  }
  return { type: "GO_TO_STAIRWELL", roomId: stairwell.id, bottom: bottom.map((r) => r.id) };
}

/**
 * A Level Up (rulebook, Leveling Up): `take
 * <Name>` names one of the revealed cards, `take none` or `skip` takes none,
 * and a bare `take` works only when a single card was revealed.
 */
function buildTakeReward(state: GameState, name: string | null, bare: boolean): Command {
  const pending = state.pending;
  if (pending?.kind !== "TakeReward") {
    throw new MoveRefused(pending ? `Waiting on: ${pending.prompt}` : "No Level Up is revealed.");
  }
  if (bare) {
    const [only, ...more] = pending.cards;
    if (!only || more.length > 0) {
      throw new MoveRefused(`Name one: take <Name> — one of: ${pending.cards.map((c) => c.name).join(", ")}.`);
    }
    return { type: "TAKE_REWARD", cardId: only.id };
  }
  if (name === null) return { type: "TAKE_REWARD", cardId: null };
  const named = resolveCardName(name, pending.cards);
  if (!named.ok) throw new MoveRefused(named.reason);
  return { type: "TAKE_REWARD", cardId: named.card.id };
}

function buildOrder(state: GameState, action: Extract<PlayAction, { kind: "order" }>): Command {
  const pending = state.pending;
  if (!pending || pending.kind !== "OrderCards") {
    throw new MoveRefused(pending ? `Waiting on: ${pending.prompt}` : "Nothing is waiting to be answered.");
  }
  const cardIds = resolveEach(action.names, pending.cards).map((c) => c.id);
  return { type: "ORDER_CARDS", cardIds };
}

/** A one-line account of a dispatched action that produced no narrated event. */
function describeAction(action: PlayAction): string {
  switch (action.kind) {
    case "flip":
      return "Revealed the top rooms.";
    case "stairwell":
      return "Went to the Stairwell.";
    case "end":
      return "Ended the Play phase.";
    case "card":
      return action.pay.length > 0
        ? `Played ${action.name}, paying ${action.pay.join(", ")}.`
        : `Played ${action.name}.`;
    case "choose":
      return action.names.length === 0 ? "Chose none." : `Chose ${action.names.join(", ")}.`;
    case "order":
      return `Ordered ${action.names.map((n) => `"${n}"`).join(", ")}.`;
    case "take":
      return "Took the Level Up card.";
    case "skip":
      return "Took no Level Up card.";
    default:
      return "Nothing to report.";
  }
}

function dispatchOrThrow(session: Session, command: Command): void {
  const result = session.getState().dispatch(command);
  if (!result.ok) throw new MoveRefused(result.reason.message);
}

/* ----------------------------------------------------------------- play */

function showPlay(run: string | null, action: Extract<PlayAction, { kind: "show" }>, givenRuleset: string | null): number {
  const { session } = openRun("show", run, null, givenRuleset);
  const { state, events, notes } = session.getState();

  const wantsPart = action.events !== null || action.table || action.moves;
  if (!wantsPart) {
    out(renderTable(state));
    out("");
    out(moveHint(state));
    return 0;
  }
  if (action.events !== null) {
    const lines = tailEvents(logLines(events, notes), action.events);
    for (const line of lines) out(line.kind === "note" ? `NOTE — ${line.text}` : line.text);
  }
  if (action.table) out(renderTable(state));
  if (action.moves) out(moveHint(state));
  return 0;
}

function showPile(run: string | null, action: Extract<PlayAction, { kind: "pile" }>, givenRuleset: string | null): number {
  const { session } = openRun("pile", run, null, givenRuleset);
  const state = session.getState().state;
  const character = matchCharacter(action.character);
  const p = playerOf(state, character);

  const pileName = action.pile.toLowerCase();
  const cards: readonly Card[] =
    pileName === "hand"
      ? p.hand
      : pileName === "discard"
        ? p.discard
        : pileName === "play"
          ? state.playZone.filter((x) => x.owner === character).map((x) => x.card)
          : (() => {
              throw new UsageError(`Unknown pile "${action.pile}" — choose hand, discard or play.`);
            })();

  if (cards.length === 0) {
    out(`${character}'s ${pileName} is empty.`);
  } else {
    for (const card of cards) out(cardLine(state, character, card));
  }
  return 0;
}

/**
 * Flip, end and a fresh run change the room, the phase or the whole board, so
 * they print the full table; undo can land anywhere, so it does too. Every
 * other move — playing a card, Scrapping, answering a prompt — only changes
 * a few numbers, so it prints just what changed (issue #213).
 */
const FULL_TABLE_MOVES: ReadonlySet<PlayAction["kind"]> = new Set(["flip", "end", "new", "undo"]);

function play(request: PlayRequest): number {
  const action = request.action;
  if (action.kind === "show") return showPlay(request.run, action, request.ruleset);
  if (action.kind === "pile") return showPile(request.run, action, request.ruleset);

  let path: string;
  let session: Session;
  let ruleset: ResolvedRuleset | null;
  let before: number;
  if (action.kind === "new") {
    ruleset = request.ruleset === null ? null : readRuleset(request.ruleset);
    path = runPathFor("new", request.run, action.seed);
    rememberRun(path);
    const rules = rulesOf(ruleset);
    try {
      session = createSession(action.seed, ruleset?.content ?? content, {
        simplified: action.simplified,
        ...(rules ? { rules } : {}),
      });
    } catch (error) {
      // A rule option this engine does not have (domain/rules.ts refuses it).
      throw new UsageError(error instanceof Error ? error.message : String(error));
    }
    before = 0;
  } else {
    ({ path, session, ruleset } = openRun(action.kind, request.run, null, request.ruleset));
    before = logLines(session.getState().events, session.getState().notes).length;
  }

  if (action.kind === "note") {
    session.getState().note(action.text);
    writeRunFile(path, session, ruleset);
    out(`Noted: "${action.text}"`);
    return 0;
  }

  let manualNote: string | null = null;

  try {
    switch (action.kind) {
      case "new":
        break;
      case "undo":
        manualNote = session.getState().undo()
          ? "Undid the last move."
          : "Nothing to undo: the last move revealed a card.";
        break;
      case "flip":
        dispatchOrThrow(session, { type: "FLIP_ROOM" });
        break;
      case "stairwell":
        dispatchOrThrow(session, buildStairwell(session.getState().state, action));
        break;
      case "end":
        dispatchOrThrow(session, { type: "END_PLAY" });
        break;
      case "card":
        dispatchOrThrow(session, buildPlayCard(session.getState().state, action));
        break;
      case "choose":
        dispatchOrThrow(session, buildChoose(session.getState().state, action));
        break;
      case "order":
        dispatchOrThrow(session, buildOrder(session.getState().state, action));
        break;
      case "take":
        dispatchOrThrow(session, buildTakeReward(session.getState().state, null, true));
        break;
      case "skip":
        dispatchOrThrow(session, { type: "TAKE_REWARD", cardId: null });
        break;
      case "takeNamed":
        dispatchOrThrow(session, buildTakeReward(session.getState().state, action.name, false));
        break;
    }
  } catch (error) {
    if (error instanceof MoveRefused) {
      out(`Refused: ${error.message}`);
      out("");
      out(moveHint(session.getState().state));
      return 1;
    }
    throw error;
  }

  const { state, events, notes } = session.getState();
  if (action.kind === "new") {
    out(`North vs Up ${KIT_REVISION ?? `${RULES_VERSION}.${CARDS_VERSION}`}, seed ${String(action.seed)}, run file ${path}`);
    if (ruleset) out(rulesetLine(ruleset));
  }
  const lines = logLines(events, notes).slice(before);
  if (lines.length > 0) {
    for (const line of lines) out(line.kind === "note" ? `NOTE — ${line.text}` : line.text);
  } else {
    out(manualNote ?? describeAction(action));
  }
  out("");
  const enteredRoom =
    session.getState().commands.at(-1)?.type === "CHOOSE_ROOM" && action.kind === "choose";
  if (FULL_TABLE_MOVES.has(action.kind) || enteredRoom || action.kind === "stairwell") {
    out(renderTable(state));
  } else {
    for (const line of shortStatusLines(state)) out(line);
  }
  out("");
  out(moveHint(state));

  writeRunFile(path, session, ruleset);
  return 0;
}

/* ------------------------------------------------------------------ card */

function cardFace(request: CardRequest): number {
  const ruleset = request.ruleset === null ? null : readRuleset(request.ruleset);
  const named = resolveCardName(request.name, printables(ruleset?.content ?? content));
  if (!named.ok) {
    out(`Refused: ${named.reason}${ruleset ? ` (rule set ${ruleset.id})` : ""}`);
    return 1;
  }
  if (ruleset) out(`As rule set ${ruleset.id} has it. ${PROPOSED_MARK}.`);
  if (named.card.kind === "room") {
    for (const line of printedRoomLines(named.card.face)) out(line);
  } else {
    out(printedFaceLine(named.card.face));
  }
  return 0;
}

/* ----------------------------------------------------------------- rules */

function rulesOfRuleset(request: RulesRequest): number {
  const ruleset = readRuleset(request.ruleset);
  let lines: readonly string[];
  try {
    lines = ruleSetText(ruleset);
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
  for (const line of lines) out(line);
  return 0;
}

/* --------------------------------------------------------------- replay */

function replayRun(request: ReplayRequest): number {
  const file = readRunFile(request.file);
  if (!file.run) throw new UsageError(`${request.file} was not played from a seed and cannot replay.`);
  const ruleset = rulesetOfRun(request.file, file, request.ruleset);
  const mismatch = mismatchedField(file, ruleset);
  if (mismatch !== null) {
    const label = mismatch === "cards" ? "card list" : "rules";
    const recorded = (mismatch === "cards" ? file.cards : file.rules) ?? "none recorded";
    const current = mismatch === "cards" ? CARD_LIST_ID : RULES_VERSION;
    out(`${request.file} was recorded on a different ${label} (${recorded}); this build is ${current}. Not replaying.`);
    return 2;
  }
  const session = loadRun(file.run, file.notes ?? [], ruleset);
  const s = session.getState();

  const recorded = `floor ${String(file.floor)}, turn ${String(file.turn)}, ${file.outcome ?? `in progress (${file.phase})`}`;
  const now = `floor ${String(s.state.floor)}, turn ${String(s.state.turn)}, ${s.state.outcome ?? `in progress (${s.state.phase})`}`;

  if (!request.quiet) {
    const lines = logLines(s.events, s.notes);
    const width = String(lines.length).length;
    lines.forEach((line, i) => {
      const text = line.kind === "note" ? `NOTE — ${line.text}` : line.text;
      out(`${String(i + 1).padStart(width)}. ${text}`);
    });
    out("");
    out(renderTable(s.state));
    out("");
  }
  const kit =
    (file.kit === undefined ? "" : `, recorded on ${file.kit}`) +
    (ruleset ? `, under rule set ${ruleset.id} (hash ${ruleset.hash}; proposed, not a ruling)` : "");
  out(`seed ${String(file.run.seed)}, ${plural(file.run.commands.length, "command")} replayed${kit}, ${now}.`);
  if (recorded !== now) {
    out(`The file recorded ${recorded}; the rules now reach ${now}. The rules have changed since it was played.`);
    return 2;
  }
  return 0;
}

/* ----------------------------------------------------------------- fuzz */

const FUZZ_DIR = join("runs", "fuzz");

function fuzzMessage(run: RunResult): string {
  const kind: Record<StopReason, string> = {
    GameOver: "reached game over",
    Budget: "the budget ran out before the run ended",
    NoLegalMove: "the generator returned no moves in a state that is not game over",
    Rejected: `the engine refused a command the generator offered (${run.rejection ?? ""})`,
    Threw: `the engine threw (${run.rejection ?? ""})`,
  };
  return kind[run.stopped];
}

function fuzz(request: FuzzRequest): number {
  const failures: string[] = [];
  for (const seed of seedsFrom(request.from, request.seeds)) {
    const run = simulate(seed, randomPolicy, content);
    if (run.stopped === "GameOver") continue;

    const path = join(FUZZ_DIR, `${String(seed)}.json`);
    const session = createSession(seed, content);
    for (const command of run.commands) session.getState().dispatch(command);
    writeRunFile(path, session);
    failures.push(`seed ${String(seed)}: ${fuzzMessage(run)} — ${path}`);
  }

  if (failures.length === 0) {
    out(`${plural(request.seeds, "seed")} from ${String(request.from)}: no failures.`);
    return 0;
  }
  for (const line of failures) out(line);
  return 1;
}

/* ------------------------------------------------------------------ sim */

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

function renderReport(report: BalanceReport): string {
  const lines: string[] = [];
  lines.push(`Policy: ${report.policy}. Seeds ${String(report.from)}-${String(report.from + report.seeds - 1)}, ${plural(report.runs, "run")}.`);
  lines.push(`Win rate: ${pct(report.winRate)} (${String(report.wins)}/${String(report.runs)}).`);
  lines.push("");
  lines.push("Floor reached:");
  for (const f of report.floors) lines.push(`  ${String(f.floor)}: ${String(f.runs)}`);
  lines.push("");
  lines.push("Why runs ended:");
  for (const e of report.endReasons) lines.push(`  ${e.reason}: ${String(e.runs)}`);
  lines.push("");
  lines.push("After each Ascend, mean pile sizes:");
  for (const c of CHARACTERS) {
    const s = report.characters[c];
    lines.push(
      `  ${c}: ${plural(s.ascends, "Ascend")}, deck ${s.meanDeckSize.toFixed(1)}, live ${s.meanLiveSize.toFixed(1)}, exhaust ${s.meanExhaustSize.toFixed(1)}`,
    );
  }
  lines.push("");
  lines.push("Per card — played / taken / paid as cost:");
  for (const card of report.cards) {
    lines.push(`  ${card.name}: ${String(card.played)} / ${String(card.taken)} / ${String(card.paid)}`);
  }
  lines.push("");
  lines.push("Where cards went, by floor — Exhausted / Scrapped / paid as cost (discarded, or Scrapped under Corrosive):");
  for (const c of CHARACTERS) {
    lines.push(`  ${c}:`);
    for (const row of report.floorLosses.filter((r) => r.character === c)) {
      lines.push(
        `    Floor ${String(row.floor)}: ${String(row.exhausted)} / ${String(row.scrapped)} / ${String(row.paidAsCost)}`,
      );
    }
  }
  if (report.capacity) {
    lines.push("");
    lines.push(renderCapacity(report.capacity));
  }
  return lines.join("\n");
}

function sim(request: SimRequest): number {
  const policy = POLICIES[request.policy];
  const report = buildReport(policy, content, request.from, request.seeds, {
    limit: request.limit,
    turns: request.turns,
  });
  out(request.json ? JSON.stringify(report, null, 2) : renderReport(report));
  return 0;
}

async function compare(request: CompareRequest): Promise<number> {
  const { source } = request;
  let before: BalanceReport;
  let after: BalanceReport;
  if (source.kind === "files") {
    const read = (file: string): BalanceReport => {
      if (!existsSync(file)) throw new UsageError(`No report file at ${file}.`);
      return JSON.parse(readFileSync(file, "utf8")) as BalanceReport;
    };
    before = read(source.before);
    after = read(source.after);
  } else {
    const root = process.env.NVU_ROOT;
    if (!root) throw new UsageError("compare --before/--after runs through bin/nvu, which sets NVU_ROOT.");
    [before, after] = await reportsForRefs(root, source);
  }
  let comparison;
  try {
    comparison = compareReports(before, after);
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
  out(request.json ? JSON.stringify(comparison, null, 2) : renderComparison(comparison));
  return 0;
}

/* ----------------------------------------------------------------- main */

async function main(argv: readonly string[]): Promise<number> {
  const request = parseRequest(argv);
  switch (request.command) {
    case "help":
      out(USAGE);
      return 0;
    case "play":
      return play(request);
    case "card":
      return cardFace(request);
    case "rules":
      return rulesOfRuleset(request);
    case "replay":
      return replayRun(request);
    case "fuzz":
      return fuzz(request);
    case "sim":
      return sim(request);
    case "compare":
      return compare(request);
  }
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  if (error instanceof RunRefused) {
    out(error.message);
    process.exitCode = 2;
  } else if (error instanceof UsageError) {
    out(`${error.message}\n`);
    out(USAGE);
    process.exitCode = 64;
  } else {
    const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
    out(message);
    process.exitCode = 1;
  }
}
