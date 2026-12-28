/* The command line, parsed into a typed request.
 *
 * design/cli-sim/spec.md, "Moves are named, not numbered": every name here —
 * a card, a character, a pile — is one shell argument. A name with a space in
 * it is shell-quoted, exactly as a human playtester would quote it, so this
 * parser never has to guess where one name ends and the next begins.
 * Resolving a name against the cards eligible for it is main.ts's job, once
 * it has the run's state; this file only shapes the tokens.
 */

import { parseArgs } from "node:util";

import { DEFAULT_SEARCH_LIMIT, DEFAULT_TURNS_PER_FLOOR } from "@sim/capacity";

export type PlayAction =
  | { readonly kind: "new"; readonly seed: number; readonly simplified: boolean }
  | { readonly kind: "flip" }
  /** GO_TO_STAIRWELL: `names` is empty for the one Stairwell on offer; otherwise the Stairwell, then (an --ask-order run) the revealed rooms in the order they go to the bottom. */
  | { readonly kind: "stairwell"; readonly names: readonly string[] }
  | { readonly kind: "end" }
  | { readonly kind: "card"; readonly character: string; readonly name: string; readonly pay: readonly string[] }
  | { readonly kind: "choose"; readonly names: readonly string[] }
  | { readonly kind: "order"; readonly names: readonly string[] }
  | { readonly kind: "take" }
  | { readonly kind: "skip" }
  | { readonly kind: "takeNamed"; readonly name: string | null }
  | { readonly kind: "undo" }
  | { readonly kind: "note"; readonly text: string }
  | {
      readonly kind: "show";
      readonly events: number | null;
      readonly table: boolean;
      readonly moves: boolean;
    }
  | { readonly kind: "pile"; readonly character: string; readonly pile: string };

export interface PlayRequest {
  readonly command: "play";
  readonly action: PlayAction;
  /** Null means the default, `runs/<seed>.json` — only resolvable for `new`. */
  readonly run: string | null;
  /** `--ruleset`: an id in design/lab/rulesets, or a .yaml file. For `new`, the rule set the run starts under (null: none). For any other move, where to find the rule set the run file names (null: by its id). */
  readonly ruleset: string | null;
}

export interface CardRequest {
  readonly command: "card";
  readonly name: string;
  /** Print the card as this rule set has it. */
  readonly ruleset: string | null;
}

/** Print what a rule set changes from the rulebook and the card list. */
export interface RulesRequest {
  readonly command: "rules";
  readonly ruleset: string;
}

export interface ReplayRequest {
  readonly command: "replay";
  readonly file: string;
  /** Where to find the rule set the run file names, when it is not design/lab/rulesets/<id>.yaml. */
  readonly ruleset: string | null;
  /** Only the verdict, not the transcript. */
  readonly quiet: boolean;
}

export interface FuzzRequest {
  readonly command: "fuzz";
  readonly seeds: number;
  readonly from: number;
}

export type PolicyName = "random" | "greedy";

export interface SimRequest {
  readonly command: "sim";
  readonly seeds: number;
  readonly from: number;
  readonly policy: PolicyName;
  readonly json: boolean;
  /** Engine calls one capacity search may spend. */
  readonly limit: number;
  /** Turn-starts measured per floor, per run. */
  readonly turns: number;
}

/** Compare two saved sim reports, or run both sides for two refs. */
export interface CompareRequest {
  readonly command: "compare";
  readonly json: boolean;
  readonly source:
    | { readonly kind: "files"; readonly before: string; readonly after: string }
    | {
        readonly kind: "refs";
        readonly before: string;
        readonly after: string;
        readonly seeds: number;
        readonly from: number;
        readonly policy: PolicyName;
        readonly limit: number;
        readonly turns: number;
      };
}

export interface HelpRequest {
  readonly command: "help";
}

export type Request = PlayRequest | CardRequest | RulesRequest | ReplayRequest | FuzzRequest | SimRequest | CompareRequest | HelpRequest;

export class UsageError extends Error {}

export const USAGE = `North vs Up — the CLI. The same rules engine as the web game, one shell call at a time.

  bin/nvu play new  --seed N [--ask-order] [--ruleset ID|FILE] [--run FILE]
  bin/nvu play flip                                  FLIP_ROOM (Turn Start: reveal the top 3 rooms)
  bin/nvu play stairwell [Name]                       GO_TO_STAIRWELL (only under a rule set that sets the Stairwell aside)
  bin/nvu play stairwell Name Turret Shaft Drone      GO_TO_STAIRWELL in an --ask-order run, with rooms revealed: they go to the bottom in this order
  bin/nvu play end                                    END_PLAY
  bin/nvu play card Red Charge [pay Rope Flare]     PLAY_CARD
  bin/nvu play choose Turret                           CHOOSE_ROOM: enter one
  bin/nvu play choose Turret Shaft Drone               CHOOSE_ROOM in an --ask-order run: the rest to the bottom in this order
  bin/nvu play choose Red                              CHOOSE_CHARACTER
  bin/nvu play choose Floor deck                       CHOOSE_PILE
  bin/nvu play choose 2                                CHOOSE_OUTCOME: which met challenge resolves next
  bin/nvu play choose Rope Flare | play choose none     CHOOSE_CARDS
  bin/nvu play choose 2 | play choose Red 1 | play choose none   CHOOSE_DRAW: a "you may draw" (none declines)
  bin/nvu play choose deck | play choose discard Shove   EXHAUST_CARD: one card for an Exhaust
  bin/nvu play order Rope Flare Shove                  ORDER_CARDS, top first (an --ask-order run only)
  bin/nvu play take Zen Mode | play take none          a Level Up card
  bin/nvu play skip                                    a Level Up: take none
  bin/nvu play undo           [--run FILE]
  bin/nvu play note "text"    [--run FILE]
  bin/nvu play show [--events N] [--table] [--moves] [--run FILE]
  bin/nvu play pile <Red|Gray> <hand|discard|play>     [--run FILE]
  bin/nvu card "Charge" [--ruleset ID|FILE]
  bin/nvu rules --ruleset ID|FILE
  bin/nvu replay FILE [--quiet] [--ruleset FILE]
  bin/nvu fuzz --seeds N [--from SEED]
  bin/nvu sim --seeds N [--from SEED] [--policy random|greedy] [--limit CALLS] [--turns N] [--json]
  bin/nvu compare BEFORE.json AFTER.json [--json]
  bin/nvu compare --before REF --after REF --seeds N [--from SEED] [--policy random|greedy] [--limit CALLS] [--turns N] [--json]
  bin/nvu web
  bin/nvu revision
  bin/nvu help

A card name is the full name, the initials, or an unambiguous prefix,
case-insensitively; quote a name with a space in it.

play    the run file is the only state; every call loads it, applies one move, writes it back
        (--run defaults to runs/<seed>.json for "new"; later calls default to the run
        "new" last started, recorded in runs/current)
        a new run picks orders at random: rooms and cards going back to a deck, and effects
        that happen at the same time. --ask-order starts a run that asks for each order instead
        --ruleset starts the run under a PROPOSED rule set: an id names design/lab/rulesets/<id>.yaml,
        anything with a / or ending .yaml is a file. The run file records the rule set's id and hash,
        and every later call (and replay, and the web table) plays it only under that same rule set.
        A rule set given as a file outside design/lab/rulesets is passed again on later calls
card    print a card's or Room's face from the content — no run needed; --ruleset prints it as that rule set has it
rules   print what a rule set changes: each rule that differs from rulebook.md, as the rule a player follows,
        and each card that differs from cards.yaml, as before -> after. A rule set is a proposal, not a ruling
replay  fold a run file back through the engine and print its transcript; a run recorded under a rule set
        is replayed under it, and refused if that rule set has changed since
fuzz    play N seeds of uniformly random legal play under a command budget; prints failures only
sim     play N seeds with a policy and print a balance report (win rate, floors, per-card stats, and what each
        turn could have done by floor); --limit is the engine calls one search may spend (default 60000),
        --turns the turn-starts measured per floor (default 8); searches that hit the limit are lower bounds
compare print before, after and the difference for every capacity number: from two saved \`sim --json\`
        files, or by running the sim on two branches or commits (this checkout's sim code, each ref's rules)
web     run the web game's dev server
revision  print the kit revision, R29.C43-v1: rules, card list, engine build (design/loop/spec.md)
`;

const policyName = (raw: string | undefined): PolicyName => {
  const name = raw ?? "greedy";
  if (name !== "random" && name !== "greedy") {
    throw new UsageError(`--policy wants "random" or "greedy", not "${name}".`);
  }
  return name;
};

const capacityOptions = (limit: string | undefined, turns: string | undefined): { limit: number; turns: number } => {
  const out = {
    limit: integer("limit", limit, DEFAULT_SEARCH_LIMIT),
    turns: integer("turns", turns, DEFAULT_TURNS_PER_FLOOR),
  };
  if (out.limit < 1) throw new UsageError("--limit wants at least 1.");
  if (out.turns < 0) throw new UsageError("--turns wants 0 or more.");
  return out;
};

const integer = (name: string, raw: string | undefined, fallback: number): number => {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n)) throw new UsageError(`--${name} wants a whole number, not "${raw}".`);
  return n;
};

const requiredInteger = (name: string, raw: string | undefined): number => {
  if (raw === undefined) throw new UsageError(`--${name} is required.`);
  return integer(name, raw, 0);
};

/** Split positionals at the first `pay`/`paying` keyword, if one is there. */
function splitOnPay(positionals: readonly string[]): {
  before: readonly string[];
  pay: readonly string[] | null;
} {
  const at = positionals.findIndex((p) => p === "pay" || p === "paying");
  if (at === -1) return { before: positionals, pay: null };
  return { before: positionals.slice(0, at), pay: positionals.slice(at + 1) };
}

function oneName(positionals: readonly string[], what: string): string {
  if (positionals.length !== 1) {
    throw new UsageError(`${what} wants one name — quote a name with a space in it.`);
  }
  const name = positionals[0];
  if (name === undefined || name === "") throw new UsageError(`${what} wants a name.`);
  return name;
}

function parseMove(action: string, actionRest: readonly string[]): PlayAction {
  switch (action) {
    case "flip":
      return { kind: "flip" };
    case "stairwell":
      return { kind: "stairwell", names: actionRest };
    case "end":
      return { kind: "end" };

    case "card": {
      const [character, ...rest] = actionRest;
      if (character === undefined) throw new UsageError("play card wants a character, then a card name.");
      const { before, pay } = splitOnPay(rest);
      const name = oneName(before, "play card");
      return { kind: "card", character, name, pay: pay ?? [] };
    }

    case "choose": {
      if (actionRest.length === 0) {
        throw new UsageError("play choose wants a name (a room, a character or a card) or 'none'.");
      }
      if (actionRest.length === 1 && actionRest[0]?.toLowerCase() === "none") {
        return { kind: "choose", names: [] };
      }
      return { kind: "choose", names: actionRest };
    }

    case "order":
      if (actionRest.length === 0) throw new UsageError("play order wants the cards to order.");
      return { kind: "order", names: actionRest };

    case "take":
    case "skip": {
      if (action === "skip") {
        if (actionRest.length > 0) throw new UsageError("play skip takes no name.");
        return { kind: "skip" };
      }
      if (actionRest.length === 0) return { kind: "take" };
      const name = oneName(actionRest, "play take");
      return { kind: "takeNamed", name: name.toLowerCase() === "none" ? null : name };
    }

    default:
      throw new UsageError(
        `Unknown "play ${action}". Choose flip, stairwell, end, card, choose, order, take, skip, undo, note, show or pile.`,
      );
  }
}

/** Every `play` move's flags, superimposed — a move uses the ones that name it. */
const PLAY_OPTIONS = {
  run: { type: "string" },
  seed: { type: "string" },
  ruleset: { type: "string" },
  "ask-order": { type: "boolean" },
  events: { type: "string" },
  table: { type: "boolean" },
  moves: { type: "boolean" },
} as const;

function parsePlay(rest: readonly string[]): PlayRequest {
  const { values, positionals } = parseArgs({
    args: [...rest],
    options: PLAY_OPTIONS,
    allowPositionals: true,
    strict: true,
  });
  const [action, ...actionRest] = positionals;
  if (action === undefined) throw new UsageError("play wants a move — see bin/nvu help.");
  const run = values.run ?? null;
  const ruleset = rulesetName(values.ruleset);
  const request = parsePlayAction(action, actionRest, values, run);
  return { ...request, ruleset };
}

/** `--ruleset`'s value: an id or a file. Null when the flag is absent. */
function rulesetName(raw: string | undefined): string | null {
  if (raw === undefined) return null;
  if (raw.trim() === "") throw new UsageError("--ruleset wants a rule set id (design/lab/rulesets/<id>.yaml) or a .yaml file.");
  return raw;
}

function parsePlayAction(
  action: string,
  actionRest: readonly string[],
  values: { seed?: string; "ask-order"?: boolean; events?: string; table?: boolean; moves?: boolean },
  run: string | null,
): Omit<PlayRequest, "ruleset"> {
  switch (action) {
    case "new":
      return {
        command: "play",
        action: {
          kind: "new",
          seed: requiredInteger("seed", values.seed),
          simplified: values["ask-order"] !== true,
        },
        run,
      };
    case "undo":
      return { command: "play", action: { kind: "undo" }, run };
    case "note": {
      const text = actionRest[0];
      if (text === undefined) throw new UsageError("note wants the text to write into the log.");
      return { command: "play", action: { kind: "note", text }, run };
    }
    case "show":
      return {
        command: "play",
        action: {
          kind: "show",
          events: values.events === undefined ? null : integer("events", values.events, 0),
          table: values.table ?? false,
          moves: values.moves ?? false,
        },
        run,
      };
    case "pile": {
      const [character, pile] = actionRest;
      if (character === undefined || pile === undefined) {
        throw new UsageError("play pile wants a character (Red or Gray) and a pile (hand, discard or play).");
      }
      return { command: "play", action: { kind: "pile", character, pile }, run };
    }
    default:
      return { command: "play", action: parseMove(action, actionRest), run };
  }
}

export function parseRequest(argv: readonly string[]): Request {
  const [command, ...rest] = argv;
  if (command === undefined || command === "help" || command === "--help" || command === "-h") {
    return { command: "help" };
  }

  switch (command) {
    case "play":
      return parsePlay(rest);

    case "card": {
      const { values, positionals } = parseArgs({
        args: [...rest],
        options: { ruleset: { type: "string" } },
        allowPositionals: true,
        strict: true,
      });
      const name = oneName(positionals, "card");
      return { command: "card", name, ruleset: rulesetName(values.ruleset) };
    }

    case "rules": {
      const { values, positionals } = parseArgs({
        args: [...rest],
        options: { ruleset: { type: "string" } },
        allowPositionals: true,
        strict: true,
      });
      // `bin/nvu rules gs361` reads as well as `--ruleset gs361`.
      const ruleset = rulesetName(values.ruleset ?? positionals[0]);
      if (ruleset === null || positionals.length > (values.ruleset === undefined ? 1 : 0)) {
        throw new UsageError("rules wants one rule set: bin/nvu rules --ruleset ID|FILE.");
      }
      return { command: "rules", ruleset };
    }

    case "replay": {
      const { values, positionals } = parseArgs({
        args: [...rest],
        options: { quiet: { type: "boolean" }, ruleset: { type: "string" } },
        allowPositionals: true,
        strict: true,
      });
      const file = positionals[0];
      if (!file) throw new UsageError("replay wants the run file to replay.");
      return { command: "replay", file, quiet: values.quiet ?? false, ruleset: rulesetName(values.ruleset) };
    }

    case "fuzz": {
      const { values } = parseArgs({
        args: [...rest],
        options: { seeds: { type: "string" }, from: { type: "string" } },
        strict: true,
      });
      const seeds = requiredInteger("seeds", values.seeds);
      if (seeds < 1) throw new UsageError("--seeds wants at least 1.");
      return { command: "fuzz", seeds, from: integer("from", values.from, 1) };
    }

    case "sim": {
      const { values } = parseArgs({
        args: [...rest],
        options: {
          seeds: { type: "string" },
          from: { type: "string" },
          policy: { type: "string" },
          json: { type: "boolean" },
          limit: { type: "string" },
          turns: { type: "string" },
        },
        strict: true,
      });
      const seeds = requiredInteger("seeds", values.seeds);
      if (seeds < 1) throw new UsageError("--seeds wants at least 1.");
      return {
        command: "sim",
        seeds,
        from: integer("from", values.from, 1),
        policy: policyName(values.policy),
        json: values.json ?? false,
        ...capacityOptions(values.limit, values.turns),
      };
    }

    case "compare": {
      const { values, positionals } = parseArgs({
        args: [...rest],
        options: {
          before: { type: "string" },
          after: { type: "string" },
          seeds: { type: "string" },
          from: { type: "string" },
          policy: { type: "string" },
          json: { type: "boolean" },
          limit: { type: "string" },
          turns: { type: "string" },
        },
        allowPositionals: true,
        strict: true,
      });
      const json = values.json ?? false;
      if (values.before !== undefined || values.after !== undefined) {
        if (!values.before || !values.after) throw new UsageError("compare wants both --before and --after.");
        if (positionals.length > 0) throw new UsageError("compare takes two files or --before and --after, not both.");
        const seeds = requiredInteger("seeds", values.seeds);
        if (seeds < 1) throw new UsageError("--seeds wants at least 1.");
        return {
          command: "compare",
          json,
          source: {
            kind: "refs",
            before: values.before,
            after: values.after,
            seeds,
            from: integer("from", values.from, 1),
            policy: policyName(values.policy),
            ...capacityOptions(values.limit, values.turns),
          },
        };
      }
      const [before, after] = positionals;
      if (!before || !after || positionals.length > 2) {
        throw new UsageError("compare wants two report files, or --before REF --after REF --seeds N.");
      }
      return { command: "compare", json, source: { kind: "files", before, after } };
    }

    default:
      throw new UsageError(`Unknown command "${command}".`);
  }
}
