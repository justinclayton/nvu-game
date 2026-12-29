/* A rule set: today's card list and rules, plus a list of tagged proposals.
 *
 * design/lab/rulesets/<id>.yaml is an overlay. It never replaces cards.yaml: it
 * names a base revision (R and C of the kit revision), a partial rule-options
 * object the engine reads, and a list of card overrides, each tagged
 * `set: proposed` with the source it came from. Resolving one gives the
 * `CardContent` the engine is set up with and a hash of exactly what was
 * measured, so a result file can never be read against the wrong rule set.
 *
 * Pure: the YAML parser and the card grammar are the repo's own
 * (tools/cards.mjs), handed in by the caller, so an outcome or Flee line an
 * overlay prints is read by the same clauses that read cards.yaml, and one the
 * grammar cannot read is an error here instead of a line with no effect.
 */

import { BEHAVIOURS } from "@domain/cards/behaviours";
import type { CardContent } from "@domain/printed";

/** One card as cards.yaml writes it: the parser's output, before `structure`. */
export type RawCard = Record<string, unknown>;

export interface RawDoc {
  meta: Record<string, unknown>;
  cards: RawCard[];
}

/** What the caller lends: tools/cards.mjs and a hash. See app/src/cli/lab/grammar.ts. */
export interface LabDeps {
  parseCardsYaml(text: string): RawDoc;
  structure(doc: RawDoc): CardContent;
  cardListId(content: CardContent): string;
  sha256Hex(text: string): string;
}

/** The engine's rule switches, as JSON. Opaque here: the engine owns its shape. */
export type RuleOptionsJson = Readonly<Record<string, unknown>>;

export interface RulesetInputs {
  /** The text of design/lab/rulesets/<id>.yaml. */
  readonly overlayText: string;
  /** The text of cards.yaml at the commit being measured. */
  readonly baseCardsText: string;
  /** `R<n>` from rulebook.md's "Rules version:" line. */
  readonly baseRulesVersion: string;
  /** The overlay's file name without `.yaml`; when given, the header's `id` must equal it. */
  readonly expectedId?: string;
}

export interface OverrideRecord {
  readonly op: string;
  readonly target: string;
  readonly source: string;
  readonly why: string | null;
  /** What changed, one line each, as "<what>: <before> -> <after>". */
  readonly changes: readonly string[];
}

export interface ResolvedRuleset {
  readonly id: string;
  readonly title: string;
  readonly status: "proposed";
  readonly provenance: string;
  readonly base: { readonly rules: string; readonly cards: string };
  /** First 12 hex of sha256 over the base, the resolved content and the rule options. */
  readonly hash: string;
  /** The card-list id of the resolved content, computed as CARD_LIST_ID is. */
  readonly cardListId: string;
  readonly content: CardContent;
  readonly rules: RuleOptionsJson;
  readonly overrides: readonly OverrideRecord[];
}

export class RulesetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RulesetError";
  }
}

const fail = (message: string): never => {
  throw new RulesetError(message);
};

/* ------------------------------------------------------- reading the overlay
   The repo's parser reads one shape: `meta:` and `cards:` at the top, and under
   `cards:` a list of block maps. An overlay's header and its `rules:` block are
   block maps too, so each is handed to that parser as a one-card list. The only
   thing written here is the split of the file into its top-level keys. */

const HEADER_KEYS = ["id", "title", "status", "base", "provenance"] as const;
const TOP_KEYS = new Set<string>([...HEADER_KEYS, "rules", "cards"]);

interface Sections {
  readonly header: readonly string[];
  readonly rules: readonly string[] | null;
  readonly cards: readonly string[] | null;
  readonly inline: Readonly<Record<string, string>>;
}

function splitTop(text: string): Sections {
  const header: string[] = [];
  let rules: string[] | null = null;
  let cards: string[] | null = null;
  const inline: Record<string, string> = {};
  const seen = new Set<string>();
  let into: string[] | null = null;

  for (const [index, line] of text.split("\n").entries()) {
    const bare = line.trim();
    if (bare === "" || bare === "---" || bare.startsWith("#")) {
      if (into && bare === "") into.push("");
      continue;
    }
    if (/^\s/.test(line)) {
      if (!into) return fail(`line ${String(index + 1)}: indented text before any top-level key`);
      into.push(line);
      continue;
    }
    const m = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
    const key = m?.[1];
    if (!m || key === undefined) return fail(`line ${String(index + 1)}: expected "key: value", got: ${bare}`);
    if (!TOP_KEYS.has(key)) {
      return fail(`unknown top-level key "${key}" (allowed: ${[...TOP_KEYS].join(", ")})`);
    }
    if (seen.has(key)) return fail(`top-level key "${key}" appears twice`);
    seen.add(key);
    const rest = (m[2] ?? "").replace(/\s+#.*$/, "").trim();
    if (key === "rules") {
      rules = [];
      into = rules;
      inline.rules = rest;
    } else if (key === "cards") {
      cards = [];
      into = cards;
      inline.cards = rest;
    } else {
      header.push(line);
      into = header;
    }
  }
  return { header, rules, cards, inline };
}

/** A block map, read by the repo's parser as the one card of a one-card list. */
function parseBlockMap(lines: readonly string[], indent: number, deps: LabDeps, what: string): RawCard {
  const body = lines.filter((l, i) => l.trim() !== "" || i > 0);
  const first = body.findIndex((l) => l.trim() !== "");
  if (first === -1) return {};
  const out = ["cards:"];
  for (const [i, line] of body.slice(first).entries()) {
    if (line.trim() === "") {
      out.push("");
      continue;
    }
    const cut = line.slice(indent);
    if (line.slice(0, indent).trim() !== "") return fail(`${what}: bad indent on: ${line.trim()}`);
    out.push((i === 0 ? "  - " : "    ") + cut);
  }
  try {
    const doc = deps.parseCardsYaml(out.join("\n") + "\n");
    return doc.cards[0] ?? {};
  } catch (error) {
    return fail(`${what}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** The parser reads integers only; a rule option may be a decimal, so "0.5" is read as one. */
function numbersIn(value: unknown): unknown {
  if (typeof value === "string" && /^-?\d+\.\d+$/.test(value)) return Number(value);
  if (Array.isArray(value)) return value.map(numbersIn);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, numbersIn(v)]));
  }
  return value;
}

/** Keys sorted at every depth, so the hash does not depend on the order a file lists them in. */
export function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canonical(v)]),
    );
  }
  return value;
}

/* ----------------------------------------------------------- small readers */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);

const isRoom = (card: RawCard): boolean => card.kind === "room" || card.kind === "stairwell";

function intOf(entry: RawCard, key: string, where: string, min: number): number {
  const v = entry[key];
  if (typeof v !== "number" || !Number.isInteger(v) || v < min) {
    return fail(`${where}: "${key}" must be a whole number of at least ${String(min)}, got ${JSON.stringify(v)}`);
  }
  return v;
}

function textOf(entry: RawCard, key: string, where: string): string {
  const v = entry[key];
  if (typeof v !== "string" || v.trim() === "") {
    return fail(`${where}: "${key}" must be non-empty text, got ${JSON.stringify(v)}`);
  }
  return v;
}

function allowOnly(entry: RawCard, allowed: readonly string[], where: string): void {
  for (const key of Object.keys(entry)) {
    if (!allowed.includes(key)) {
      fail(`${where}: unknown key "${key}" (allowed: ${allowed.join(", ")})`);
    }
  }
}

interface RawThreshold extends Record<string, unknown> {
  stat?: unknown;
  value?: unknown;
  stats?: unknown;
  outcome?: unknown;
}
interface RawChallenge {
  thresholds: RawThreshold[];
}

const challengesOf = (card: RawCard): RawChallenge[] => card.challenges as RawChallenge[];

function showRequirement(t: RawThreshold): string {
  if (isRecord(t.stats)) {
    return Object.entries(t.stats)
      .map(([k, v]) => `${k} ${String(v)}`)
      .join(" + ");
  }
  return `${String(t.stat)} ${String(t.value)}`;
}

const showThreshold = (t: RawThreshold): string => `${showRequirement(t)}: "${String(t.outcome ?? "")}"`;

/* ------------------------------------------------------------ the overrides */

const COMMON = ["op", "set", "source", "why"] as const;
const SET_FIELDS = ["cost", "oomph", "scramble", "count", "rarity"] as const;
const RARITIES = ["Fine", "Cool", "Woah"];
const ROUNDINGS = ["nearest", "up", "down"] as const;
type Rounding = (typeof ROUNDINGS)[number];
/** The fields a card in cards.yaml may carry, which is what an added card may carry. */
const CARD_FIELDS = [
  "name", "count", "starter", "kind", "owner", "rarity", "cost", "oomph", "scramble",
  "conditional_stat", "text", "flavor", "tier", "challenges", "flee",
];

interface Working {
  readonly cards: RawCard[];
  readonly touched: Set<RawCard>;
}

function find(work: Working, entry: RawCard, where: string): RawCard {
  const name = textOf(entry, "card", where);
  const card = work.cards.find((c) => c.name === name);
  if (!card) return fail(`${where}: unknown card name "${name}"`);
  return card;
}

function roomOf(work: Working, entry: RawCard, where: string): RawCard {
  const card = find(work, entry, where);
  if (!isRoom(card)) return fail(`${where}: "${String(card.name)}" is not a room or a stairwell`);
  return card;
}

function challengeAt(card: RawCard, entry: RawCard, where: string): RawChallenge {
  const index = intOf(entry, "challenge", where, 1);
  const challenge = challengesOf(card)[index - 1];
  if (!challenge) {
    return fail(
      `${where}: "${String(card.name)}" has ${String(challengesOf(card).length)} challenge(s), no challenge ${String(index)} (indexes count from 1)`,
    );
  }
  return challenge;
}

function thresholdAt(card: RawCard, entry: RawCard, where: string): RawThreshold {
  const challenge = challengeAt(card, entry, where);
  const index = intOf(entry, "threshold", where, 1);
  const threshold = challenge.thresholds[index - 1];
  if (!threshold) {
    return fail(
      `${where}: challenge ${String(entry.challenge)} of "${String(card.name)}" has ${String(challenge.thresholds.length)} threshold(s), no threshold ${String(index)} (indexes count from 1)`,
    );
  }
  return threshold;
}

/** The `stat`+`value` or `stats` an entry gives, as the fields a threshold carries. */
function requirementOf(entry: RawCard, where: string, current: RawThreshold | null): RawThreshold | null {
  if ("stats" in entry) {
    if ("stat" in entry || "value" in entry) return fail(`${where}: give "stats" or "stat"/"value", not both`);
    const stats = entry.stats;
    if (!isRecord(stats)) return fail(`${where}: "stats" must read { Oomph: N, Scramble: M }`);
    for (const [k, v] of Object.entries(stats)) {
      if (k !== "Oomph" && k !== "Scramble") return fail(`${where}: unknown stat "${k}"`);
      if (typeof v !== "number" || !Number.isInteger(v) || v < 0) {
        return fail(`${where}: ${k} must be a whole number of at least 0`);
      }
    }
    return { stats };
  }
  if (!("value" in entry) && !("stat" in entry)) return null;
  const value = intOf(entry, "value", where, 0);
  const stat = "stat" in entry ? entry.stat : current?.stat;
  if (stat !== "Oomph" && stat !== "Scramble") {
    return fail(
      current && isRecord(current.stats) && !("stat" in entry)
        ? `${where}: this threshold asks for both stats; give "stats: { Oomph: N, Scramble: M }" or name a "stat"`
        : `${where}: "stat" must be Oomph or Scramble, got ${JSON.stringify(stat)}`,
    );
  }
  return { stat, value };
}

function setRequirement(t: RawThreshold, req: RawThreshold): void {
  delete t.stat;
  delete t.value;
  delete t.stats;
  /* Key order is part of nothing: `structure` reads the fields by name. */
  Object.assign(t, req);
}

/** `value * num / den`, rounded by the stated rule, in whole-number arithmetic. */
export function scaled(value: number, num: number, den: number, rounding: Rounding, min: number): number {
  if (value === 0) return 0;
  const product = value * num;
  const rest = product % den;
  const down = (product - rest) / den;
  const rounded =
    rounding === "down" ? down : rounding === "up" ? (rest > 0 ? down + 1 : down) : 2 * rest >= den ? down + 1 : down;
  return Math.max(min, rounded);
}

/** A factor as a fraction of whole numbers: 0.8 is 8/10, "1.25" is 125/100. */
function fractionOf(raw: unknown, where: string): readonly [number, number] {
  const s = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : "";
  const m = /^(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return fail(`${where}: "factor" must be a positive decimal such as 0.8, got ${JSON.stringify(raw)}`);
  const decimals = m[2] ?? "";
  const num = Number((m[1] ?? "") + decimals);
  if (num <= 0) return fail(`${where}: "factor" must be above 0`);
  return [num, 10 ** decimals.length];
}

type Apply = (work: Working, entry: RawCard, where: string) => { target: string; changes: string[] };

const OPS: Record<string, Apply> = {
  /** A number printed on a card: cost, oomph, scramble, count; and its rarity. */
  set(work, entry, where) {
    allowOnly(entry, [...COMMON, "card", ...SET_FIELDS], where);
    const card = find(work, entry, where);
    const fields = SET_FIELDS.filter((f) => f in entry);
    if (fields.length === 0) return fail(`${where}: nothing to set (give one of: ${SET_FIELDS.join(", ")})`);
    const changes: string[] = [];
    for (const field of fields) {
      if (isRoom(card) && field !== "count") {
        return fail(`${where}: "${String(card.name)}" is a ${String(card.kind)}; only its count can be set here (use op: threshold for its numbers)`);
      }
      const before = card[field] ?? (field === "count" ? 1 : field === "rarity" ? null : 0);
      if (field === "rarity") {
        if (!RARITIES.includes(String(entry.rarity))) {
          return fail(`${where}: "rarity" must be one of ${RARITIES.join(", ")}, got ${JSON.stringify(entry.rarity)}`);
        }
        card.rarity = entry.rarity;
      } else {
        card[field] = intOf(entry, field, where, field === "count" ? 1 : 0);
      }
      changes.push(`${field}: ${String(before)} -> ${String(card[field])}`);
    }
    work.touched.add(card);
    return { target: String(card.name), changes };
  },

  /** One threshold's requirement, its outcome line, or both. */
  threshold(work, entry, where) {
    allowOnly(entry, [...COMMON, "card", "challenge", "threshold", "stat", "value", "stats", "outcome"], where);
    const card = roomOf(work, entry, where);
    const t = thresholdAt(card, entry, where);
    const before = showThreshold(t);
    const req = requirementOf(entry, where, t);
    if (!req && !("outcome" in entry)) return fail(`${where}: nothing to change (give value, stats or outcome)`);
    if (req) setRequirement(t, req);
    if ("outcome" in entry) t.outcome = textOf(entry, "outcome", where);
    work.touched.add(card);
    return {
      target: `${String(card.name)} ${String(entry.challenge)}.${String(entry.threshold)}`,
      changes: [`${before} -> ${showThreshold(t)}`],
    };
  },

  /** A new threshold on an existing challenge, or as a new challenge one past the last. */
  add_threshold(work, entry, where) {
    allowOnly(entry, [...COMMON, "card", "challenge", "at", "stat", "value", "stats", "outcome"], where);
    const card = roomOf(work, entry, where);
    const challenges = challengesOf(card);
    const index = intOf(entry, "challenge", where, 1);
    if (index > challenges.length + 1) {
      return fail(`${where}: "${String(card.name)}" has ${String(challenges.length)} challenge(s); a new one is challenge ${String(challenges.length + 1)}`);
    }
    const req = requirementOf(entry, where, null);
    if (!req) return fail(`${where}: a new threshold needs "stat" and "value", or "stats"`);
    const line: RawThreshold = { ...req, outcome: textOf(entry, "outcome", where) };
    let challenge = challenges[index - 1];
    if (!challenge) {
      challenge = { thresholds: [] };
      challenges.push(challenge);
    }
    const at = "at" in entry ? intOf(entry, "at", where, 1) : challenge.thresholds.length + 1;
    if (at > challenge.thresholds.length + 1) {
      return fail(`${where}: "at" ${String(at)} is past the end of challenge ${String(index)}`);
    }
    challenge.thresholds.splice(at - 1, 0, line);
    work.touched.add(card);
    return { target: `${String(card.name)} ${String(index)}.${String(at)}`, changes: [`(none) -> ${showThreshold(line)}`] };
  },

  /** Take one threshold off; a challenge left with none goes with it. */
  remove_threshold(work, entry, where) {
    allowOnly(entry, [...COMMON, "card", "challenge", "threshold"], where);
    const card = roomOf(work, entry, where);
    const challenge = challengeAt(card, entry, where);
    const t = thresholdAt(card, entry, where);
    const challenges = challengesOf(card);
    if (challenge.thresholds.length === 1 && challenges.length === 1) {
      return fail(`${where}: that is the only threshold "${String(card.name)}" prints; a room prints at least one`);
    }
    challenge.thresholds.splice(challenge.thresholds.indexOf(t), 1);
    if (challenge.thresholds.length === 0) challenges.splice(challenges.indexOf(challenge), 1);
    work.touched.add(card);
    return {
      target: `${String(card.name)} ${String(entry.challenge)}.${String(entry.threshold)}`,
      changes: [`${showThreshold(t)} -> (removed)`],
    };
  },

  /** Replace the Flee line, or with `remove: true` take it off (the room then leaves empty-handed). */
  flee(work, entry, where) {
    allowOnly(entry, [...COMMON, "card", "text", "remove"], where);
    const card = roomOf(work, entry, where);
    const before = typeof card.flee === "string" ? `"${card.flee}"` : "(none)";
    if (entry.remove === true) {
      if ("text" in entry) return fail(`${where}: give "text" or "remove: true", not both`);
      delete card.flee;
    } else {
      if ("remove" in entry) return fail(`${where}: "remove" can only be true`);
      card.flee = textOf(entry, "text", where);
    }
    work.touched.add(card);
    return {
      target: `${String(card.name)} Flee`,
      changes: [`${before} -> ${typeof card.flee === "string" ? `"${card.flee}"` : "(none)"}`],
    };
  },

  /** Every threshold of a tier, times a factor, with the rounding said out loud. */
  scale_thresholds(work, entry, where) {
    allowOnly(entry, [...COMMON, "tier", "kind", "factor", "rounding", "min"], where);
    const tier = entry.tier;
    const tierOk = tier === "all" || tier === "roof" || (typeof tier === "number" && [1, 2, 3, 4, 5].includes(tier));
    if (!tierOk) return fail(`${where}: "tier" must be 1 to 5, roof or all, got ${JSON.stringify(tier)}`);
    const kind = entry.kind ?? "all";
    if (kind !== "all" && kind !== "room" && kind !== "stairwell") {
      return fail(`${where}: "kind" must be room, stairwell or all, got ${JSON.stringify(kind)}`);
    }
    const [num, den] = fractionOf(entry.factor, where);
    const rounding = entry.rounding as Rounding;
    if (!ROUNDINGS.includes(rounding)) {
      return fail(`${where}: "rounding" must be stated: one of ${ROUNDINGS.join(", ")} (nearest rounds a half up)`);
    }
    const min = "min" in entry ? intOf(entry, "min", where, 0) : 1;
    const rooms = work.cards.filter(
      (c) =>
        isRoom(c) &&
        (kind === "all" || c.kind === kind) &&
        (tier === "all" || (tier === "roof" ? c.tier === null : c.tier === tier)),
    );
    if (rooms.length === 0) return fail(`${where}: no ${String(kind)} card has tier ${String(tier)}`);
    const changes: string[] = [];
    for (const card of rooms) {
      for (const [i, challenge] of challengesOf(card).entries()) {
        for (const [j, t] of challenge.thresholds.entries()) {
          const before = showRequirement(t);
          if (isRecord(t.stats)) {
            t.stats = Object.fromEntries(
              Object.entries(t.stats).map(([k, v]) => [k, scaled(Number(v), num, den, rounding, min)]),
            );
          } else {
            t.value = scaled(Number(t.value), num, den, rounding, min);
          }
          const after = showRequirement(t);
          if (after !== before) changes.push(`${String(card.name)} ${String(i + 1)}.${String(j + 1)}: ${before} -> ${after}`);
        }
      }
      work.touched.add(card);
    }
    return {
      target: `tier ${String(tier)} ${kind === "all" ? "rooms and stairwells" : `${String(kind)}s`} x${String(entry.factor)} (${rounding}, min ${String(min)})`,
      changes,
    };
  },

  /** Take a card out of the list altogether. */
  remove(work, entry, where) {
    allowOnly(entry, [...COMMON, "card"], where);
    const card = find(work, entry, where);
    work.cards.splice(work.cards.indexOf(card), 1);
    work.touched.delete(card);
    return { target: String(card.name), changes: [`x${String(card.count ?? 1)} -> (removed)`] };
  },

  /** A card that is not in cards.yaml, written out in full as cards.yaml would write it. */
  add(work, entry, where) {
    allowOnly(entry, [...COMMON, ...CARD_FIELDS], where);
    const name = textOf(entry, "name", where);
    if (work.cards.some((c) => c.name === name)) {
      return fail(`${where}: a card named "${name}" is already in the list (use op: set to change it)`);
    }
    const card: RawCard = {};
    for (const field of CARD_FIELDS) if (field in entry) card[field] = entry[field];
    card.set = "proposed";
    const kind = card.kind;
    if (typeof kind !== "string" || !["player", "good_stuff", "bad_stuff", "room", "stairwell"].includes(kind)) {
      return fail(`${where}: "kind" must be player, good_stuff, bad_stuff, room or stairwell, got ${JSON.stringify(kind)}`);
    }
    if (!isRoom(card) && typeof card.text === "string" && card.text.trim() !== "" && !(name in BEHAVIOURS)) {
      return fail(
        `${where}: "${name}" prints rules text and the engine has no behaviour under that name, so the text would do nothing at the table`,
      );
    }
    work.cards.push(card);
    work.touched.add(card);
    return { target: name, changes: [`(none) -> ${String(kind)} x${String(card.count ?? 1)}`] };
  },
};

/* ---------------------------------------------------------------- resolving */

function unread(content: CardContent): string[] {
  const out: string[] = [];
  for (const r of content.rooms) {
    r.challenges.forEach((ch, i) =>
      ch.thresholds.forEach((t, j) => {
        for (const c of t.unparsed ?? []) out.push(`${r.name} line ${String(i + 1)}.${String(j + 1)}: "${c}"`);
      }),
    );
    for (const c of r.flee.unparsed ?? []) out.push(`${r.name} Flee: "${c}"`);
    for (const w of r.unparsedKeywords ?? []) out.push(`${r.name} keyword: "${w}"`);
  }
  return out;
}

function header(sections: Sections, deps: LabDeps): Record<string, unknown> {
  const raw = parseBlockMap(sections.header, 0, deps, "header");
  for (const key of HEADER_KEYS) {
    if (!(key in raw)) fail(`header: missing "${key}"`);
  }
  return raw;
}

export function resolveRuleset(inputs: RulesetInputs, deps: LabDeps): ResolvedRuleset {
  const sections = splitTop(inputs.overlayText);
  const head = header(sections, deps);

  const id = textOf(head, "id", "header");
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) fail(`header: "id" must be lower-case letters, digits and dashes, got "${id}"`);
  if (inputs.expectedId !== undefined && inputs.expectedId !== id) {
    fail(`header: id "${id}" does not match the file name "${inputs.expectedId}.yaml"`);
  }
  const at = `rule set ${id}`;
  const title = textOf(head, "title", at);
  if (head.status !== "proposed") {
    fail(`${at}: "status" must be proposed (the designer rules on a rule set; a file never marks itself ruled), got ${JSON.stringify(head.status)}`);
  }
  const provenance = textOf(head, "provenance", at);
  const base = head.base;
  if (!isRecord(base) || typeof base.rules !== "string" || typeof base.cards !== "string") {
    return fail(`${at}: "base" must read { rules: R<n>, cards: C<n> }`);
  }

  const doc = deps.parseCardsYaml(inputs.baseCardsText);
  const baseCards = String(doc.meta.version ?? "");
  if (base.cards !== baseCards) {
    fail(`${at}: written against cards ${base.cards}, but cards.yaml here is ${baseCards}; re-check every override against the new list, then raise "base"`);
  }
  if (base.rules !== inputs.baseRulesVersion) {
    fail(`${at}: written against rules ${base.rules}, but rulebook.md here is ${inputs.baseRulesVersion}; re-check the rule options against the new rules, then raise "base"`);
  }
  const before = new Set(unread(deps.structure(doc)));

  /* rules: opaque, except that it must be a map. */
  if (sections.rules === null) fail(`${at}: missing "rules" (write "rules: {}" for none)`);
  const inlineRules = sections.inline.rules ?? "";
  const rulesLines = (sections.rules ?? []).filter((l) => l.trim() !== "" && !l.trim().startsWith("#"));
  let rulesRaw: Record<string, unknown> = {};
  if (inlineRules !== "" && inlineRules !== "{}") {
    fail(`${at}: write rule options as an indented block under "rules:", or "rules: {}" for none`);
  }
  if (rulesLines.length > 0) {
    if (inlineRules === "{}") fail(`${at}: "rules: {}" is followed by more rule options`);
    rulesRaw = parseBlockMap(rulesLines, 2, deps, `${at}: rules`);
  }
  const rules = canonical(numbersIn(rulesRaw)) as RuleOptionsJson;

  /* cards: the override list. */
  if (sections.cards === null) fail(`${at}: missing "cards" (write "cards: []" for no overrides)`);
  const inlineCards = sections.inline.cards ?? "";
  const cardLines = (sections.cards ?? []).filter((l) => l.trim() !== "");
  if (inlineCards !== "" && inlineCards !== "[]") fail(`${at}: write overrides as a list under "cards:", or "cards: []" for none`);
  if (inlineCards === "[]" && cardLines.length > 0) fail(`${at}: "cards: []" is followed by overrides`);
  let entries: RawCard[] = [];
  if (cardLines.length > 0) {
    try {
      entries = deps.parseCardsYaml(["cards:", ...(sections.cards ?? [])].join("\n") + "\n").cards;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      /* `source: #361` reads as an empty value, because an unquoted # starts a comment. */
      const hint = message.includes("expected a nested list") ? ' (a value that starts with # must be quoted: source: "#361")' : "";
      fail(`${at}: cards: ${message}${hint}`);
    }
  }

  const work: Working = { cards: doc.cards, touched: new Set() };
  const overrides: OverrideRecord[] = [];
  for (const [index, entry] of entries.entries()) {
    const op = entry.op;
    const where = `${at}: override ${String(index + 1)}${typeof op === "string" ? ` (${op})` : ""}`;
    if (typeof op !== "string" || !Object.hasOwn(OPS, op)) {
      fail(`${where}: "op" must be one of ${Object.keys(OPS).join(", ")}, got ${JSON.stringify(op)}`);
    }
    if (entry.set !== "proposed") {
      fail(`${where}: every override carries "set: proposed", got ${JSON.stringify(entry.set)}`);
    }
    const source = entry.source;
    if ((typeof source !== "string" && typeof source !== "number") || String(source).trim() === "") {
      fail(`${where}: every override names its "source" (an issue such as "#361", an archive file, or "machine proposal"); quote a value that starts with #`);
    }
    if ("why" in entry && typeof entry.why !== "string") fail(`${where}: "why" must be text`);
    const apply = OPS[op as string] as Apply;
    const { target, changes } = apply(work, entry, where);
    overrides.push({
      op: op as string,
      target,
      source: String(source),
      why: typeof entry.why === "string" ? entry.why : null,
      changes,
    });
  }
  /* A changed card is a proposal until the designer rules on it. */
  for (const card of work.touched) card.set = "proposed";

  let content: CardContent;
  try {
    content = deps.structure(doc);
  } catch (error) {
    return fail(`${at}: the resolved card list does not build: ${error instanceof Error ? error.message : String(error)}`);
  }
  const fresh = unread(content).filter((line) => !before.has(line));
  if (fresh.length > 0) {
    fail(`${at}: printed text the card grammar cannot read (pick wording cards.yaml already uses): ${fresh.join("; ")}`);
  }
  for (const tier of [1, 2, 3, 4, 5]) {
    for (const kind of ["room", "stairwell"] as const) {
      if (!content.rooms.some((r) => r.tier === tier && r.kind === kind)) {
        fail(`${at}: tier ${String(tier)} is left with no ${kind}`);
      }
    }
  }

  const hash = deps
    .sha256Hex(JSON.stringify(canonical({ base: { rules: base.rules, cards: base.cards }, content, rules })))
    .slice(0, 12);

  return {
    id,
    title,
    status: "proposed",
    provenance,
    base: { rules: base.rules, cards: base.cards },
    hash,
    cardListId: deps.cardListId(content),
    content,
    rules,
    overrides,
  };
}
