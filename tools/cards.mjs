#!/usr/bin/env node
/* North vs Up — card list tooling.
 *
 *   node tools/cards.mjs build    regenerate the generated card modules from cards.yaml
 *   node tools/cards.mjs check    fail if either is stale or the card sheet stops rendering
 *
 * cards.yaml is the source of truth for every card.  Nothing else in the
 * repo may hold a card's name, cost, stats, rarity, or rules text except
 * as a generated copy.  There are two:
 *
 *   tools/cards.js                     untyped, for the printable card sheet
 *   app/src/content/cards.generated.ts typed, for the web game
 *
 * The web game's module is structured, not prose: a room's threshold outcomes
 * and its Flee line are parsed here so nothing in the app ever reads a sentence.
 *
 * No dependencies on purpose: this script and the card sheet beside it run from
 * a bare checkout, and the parser only has to read the one file it owns.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { createHash } from "node:crypto";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const YAML = join(ROOT, "cards.yaml");
const OUT = join(ROOT, "tools/cards.js");
const OUT_TS = join(ROOT, "app/src/content/cards.generated.ts");
const RULEBOOK = join(ROOT, "rulebook.md");
const SETS = new Set(["official", "proposed"]);

/* ------------------------------------------------------------------ parser
   Handles exactly the subset cards.yaml uses: a top-level map, one list
   of maps under `cards:`, scalars, `>-` folded blocks, and lists of block maps
   nested to whatever depth a card needs (a room's `challenges:`, each holding
   its own `thresholds:`).  Anything outside that subset is an error, not a
   silent skip. */

function parseScalar(raw) {
  const s = raw.trim();
  if (s === "") return "";
  if (s === "null" || s === "~") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  if (/^-?\d+$/.test(s)) return Number(s);
  if ((s[0] === '"' && s.at(-1) === '"') || (s[0] === "'" && s.at(-1) === "'")) {
    return s.slice(1, -1);
  }
  if (s[0] === "[" && s.at(-1) === "]") {
    return splitFlow(s.slice(1, -1)).map(parseScalar);
  }
  if (s[0] === "{" && s.at(-1) === "}") return parseFlowMap(s);
  return s;
}

/* Split on commas that are not inside quotes or braces. */
function splitFlow(s) {
  const out = [];
  let buf = "", depth = 0, quote = null;
  for (const ch of s) {
    if (quote) {
      if (ch === quote) quote = null;
      buf += ch;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue; }
    if (ch === "{" || ch === "[") depth++;
    if (ch === "}" || ch === "]") depth--;
    if (ch === "," && depth === 0) { out.push(buf); buf = ""; continue; }
    buf += ch;
  }
  if (buf.trim() !== "") out.push(buf);
  return out.map((x) => x.trim());
}

function parseFlowMap(s) {
  const obj = {};
  for (const pair of splitFlow(s.trim().slice(1, -1))) {
    const i = pair.indexOf(":");
    if (i === -1) throw new Error(`bad flow map entry: ${pair}`);
    obj[pair.slice(0, i).trim()] = parseScalar(pair.slice(i + 1));
  }
  return obj;
}

function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) { if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "#" && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

/* The line-level helpers below all work off the raw (not comment-stripped)
   line, since a folded block's own indent check needs the untouched line and
   nothing else here cares about the distinction. */

const isBlank = (rawLine) => stripComment(rawLine).trim() === "";
const indentOf = (rawLine) => rawLine.length - rawLine.trimStart().length;
const KEY_LINE = /^([A-Za-z_]+):\s*(.*)$/;

/** A folded block scalar (`>-`, `>`, `|`, `|-`): every line indented past
 * `ownerIndent`, blank lines included, joined into one whitespace-normalised
 * string. Returns the text and the index of the line that ended it. */
function parseFold(rawLines, i, ownerIndent) {
  const parts = [];
  while (i < rawLines.length) {
    const rawLine = rawLines[i];
    if (rawLine.trim() === "") { parts.push(""); i++; continue; }
    if (indentOf(rawLine) > ownerIndent) { parts.push(rawLine.trim()); i++; continue; }
    break;
  }
  return [parts.join(" ").replace(/\s+/g, " ").trim(), i];
}

/** A value that reads as `key:` with nothing after it: the nested list it
 * introduces, indented on the lines that follow. `challenges:` and a
 * challenge's own `thresholds:` both take this shape. */
function parseNestedList(rawLines, i, ownerIndent, key) {
  let j = i;
  while (j < rawLines.length && isBlank(rawLines[j])) j++;
  if (j >= rawLines.length || indentOf(rawLines[j]) <= ownerIndent || !stripComment(rawLines[j]).trim().startsWith("- ")) {
    throw new Error(`line ${i + 1}: expected a nested list after "${key}:"`);
  }
  return parseListEntries(rawLines, j, indentOf(rawLines[j]));
}

/** One value on the right of `key:`, whatever shape it takes. */
function parseValue(rawLines, i, entryIndent, key, rawValue) {
  if (rawValue === ">-" || rawValue === ">" || rawValue === "|" || rawValue === "|-") {
    return parseFold(rawLines, i, entryIndent);
  }
  if (rawValue === "") return parseNestedList(rawLines, i, entryIndent, key);
  return [parseScalar(rawValue), i];
}

/** Every `key: value` line at exactly `entryIndent`, filled into `obj`, until
 * the indent drops (the map's own end). */
function parseMapEntries(rawLines, i, entryIndent, obj) {
  while (i < rawLines.length) {
    if (isBlank(rawLines[i])) { i++; continue; }
    if (indentOf(rawLines[i]) !== entryIndent) break;
    const t = stripComment(rawLines[i]).trim();
    const m = t.match(KEY_LINE);
    if (!m) throw new Error(`line ${i + 1}: unparsed line: ${t}`);
    const [value, next] = parseValue(rawLines, i + 1, entryIndent, m[1], m[2]);
    obj[m[1]] = value;
    i = next;
  }
  return i;
}

/** A sequence of `- ...` items at exactly `itemIndent`: each is a block map
 * (its first key inline after the dash, more keys indented to match) or,
 * failing that, a bare scalar. */
function parseListEntries(rawLines, i, itemIndent) {
  const arr = [];
  while (i < rawLines.length) {
    if (isBlank(rawLines[i])) { i++; continue; }
    if (indentOf(rawLines[i]) !== itemIndent) break;
    const t = stripComment(rawLines[i]).trim();
    if (!t.startsWith("- ")) break;
    const rest = t.slice(2);
    const m = rest.match(KEY_LINE);
    if (!m) { arr.push(parseScalar(rest)); i++; continue; }
    const entryIndent = itemIndent + 2;
    const item = {};
    const [value, next] = parseValue(rawLines, i + 1, entryIndent, m[1], m[2]);
    item[m[1]] = value;
    i = parseMapEntries(rawLines, next, entryIndent, item);
    arr.push(item);
  }
  return [arr, i];
}

/** One card: a `- key: value` line at indent 2, plus whatever `key: value`
 * lines follow it at indent 4 — including nested lists such as `challenges`. */
function parseCardBlock(rawLines, i) {
  const dashIndent = indentOf(rawLines[i]);
  const t = stripComment(rawLines[i]).trim();
  const m = t.slice(2).match(KEY_LINE);
  if (!m) throw new Error(`line ${i + 1}: a card must start with a key: ${t}`);
  const entryIndent = dashIndent + 2;
  const card = {};
  const [value, next] = parseValue(rawLines, i + 1, entryIndent, m[1], m[2]);
  card[m[1]] = value;
  return [card, parseMapEntries(rawLines, next, entryIndent, card)];
}

export function parseCardsYaml(text) {
  const rawLines = text.split("\n");
  const doc = { meta: {}, cards: [] };
  let section = null;
  let i = 0;

  while (i < rawLines.length) {
    if (isBlank(rawLines[i]) || stripComment(rawLines[i]).trim() === "---") { i++; continue; }
    const indent = indentOf(rawLines[i]);
    const t = stripComment(rawLines[i]).trim();

    if (indent === 0) {
      const m = t.match(KEY_LINE);
      if (!m) throw new Error(`line ${i + 1}: unexpected top-level content: ${t}`);
      section = m[1];
      i++;
      if (section === "cards" || section === "meta") continue;
      throw new Error(`line ${i}: unknown top-level key: ${section}`);
    }

    if (section === "meta") {
      const m = t.match(KEY_LINE);
      if (!m) throw new Error(`line ${i + 1}: bad meta entry: ${t}`);
      doc.meta[m[1]] = parseScalar(m[2]);
      i++;
      continue;
    }

    if (section !== "cards") throw new Error(`line ${i + 1}: content outside a known section`);
    if (indent !== 2 || !t.startsWith("- ")) {
      throw new Error(`line ${i + 1}: expected a new card here: ${t}`);
    }
    const [card, next] = parseCardBlock(rawLines, i);
    doc.cards.push(card);
    i = next;
  }
  return doc;
}

/* ------------------------------------------------------------------- build */

const FIELD_ORDER = [
  "name", "set", "kind", "owner", "starter", "rarity",
  "rarity_status", "cost", "oomph", "scramble", "conditional_stat",
  "tier", "flavor", "challenges", "flee", "text", "note", "flagged",
];

function ordered(card) {
  const out = {};
  for (const k of FIELD_ORDER) if (k in card) out[k] = card[k];
  for (const k of Object.keys(card)) if (!(k in out)) out[k] = card[k];
  return out;
}

/* The two stored parts of the kit revision (design/loop/spec.md): R from the
   rulebook's "Rules version:" line, C from the "version:" line under meta in
   cards.yaml. The printed sheet stamps "R29.C43" on every card; the engine
   count, v, is git's to know and tools/kit-revision.sh prints the whole thing. */
export function rulesVersion() {
  const m = readFileSync(RULEBOOK, "utf8").match(/^Rules version:\s*(R\d+)\s*$/m);
  if (!m) throw new Error('rulebook.md has no "Rules version: R<n>" line');
  return m[1];
}

function cardsVersion(doc) {
  const v = String(doc.meta.version ?? "");
  if (!/^C\d+$/.test(v)) throw new Error('cards.yaml has no "version: C<n>" line under meta');
  return v;
}

function generate(doc) {
  const body = doc.cards.map((c) => "    " + JSON.stringify(ordered(c))).join(",\n");
  return `/* GENERATED FILE — DO NOT EDIT.
 *
 * Source: cards.yaml       Regenerate: node tools/cards.mjs build
 * Check:  node tools/cards.mjs check
 *
 * Every card in North vs Up, as printed.  EVERY NUMBER IS A PLACEHOLDER —
 * costs, stats and thresholds are still open design.
 *
 * Loaded by tools/card-sheet.html (the print-and-cut sheet) with a plain
 * <script> tag, so the sheet keeps working from file:// with no build step
 * and no server.
 */
var NVU_CARDS = {
  meta: ${JSON.stringify(doc.meta)},
  rulesVersion: ${JSON.stringify(rulesVersion())},
  cardsVersion: ${JSON.stringify(cardsVersion(doc))},
  cardListId: ${JSON.stringify(cardListId(structure(doc)))},
  cards: [
${body}
  ]
};

/* Views over the list, for whatever loads it. */
NVU_CARDS.by = function (fn) { return NVU_CARDS.cards.filter(fn); };
NVU_CARDS.official = NVU_CARDS.cards.filter(function (c) { return c.set === "official"; });
NVU_CARDS.proposed = NVU_CARDS.cards.filter(function (c) { return c.set === "proposed"; });
NVU_CARDS.byName = function (n) {
  for (var i = 0; i < NVU_CARDS.cards.length; i++) {
    if (NVU_CARDS.cards[i].name === n) return NVU_CARDS.cards[i];
  }
  return null;
};

if (typeof module !== "undefined") module.exports = NVU_CARDS;
`;
}

/* ------------------------------------------------- the printed prose, parsed
   A room prints its threshold outcomes and its Flee line as sentences.  The web
   game never reads a sentence, so the shapes the card list actually prints are
   turned into structure here.  A clause this does not recognise is kept as data
   on the line, under `unparsed`, with no effect: the list still builds and the
   app's content test names the line, so the PR that printed it plans the engine
   work. A rule is never silently dropped.

   Rulebook, Card anatomy: Room Cards: a threshold or a Flee line resolves the same way whether
   it is printed on a Room or a Stairwell. Kind only decides which pool a card is drawn from and,
   for a Stairwell, that it is the one card in the floor that can print `Ascend` (setup.ts). */

const CARD_KINDS = new Set(["player", "good_stuff", "bad_stuff"]);
const ROOM_KINDS = new Set(["room", "stairwell"]);

/** The text shown when a room with no printed Flee line of its own is fled
 * without meeting a threshold. It has no effect and, like any other Flee,
 * does not clear the room. */
const NO_FLEE_PRINTED = "Leave empty-handed.";

function who(word) {
  const w = word.trim().toLowerCase();
  if (w === "both players" || w === "both") return "both";
  if (w === "one player" || w === "one") return "one";
  if (w === "the other") return "other";
  if (w === "the player who played the least oomph this turn") return "leastOomph";
  if (w === "the player who played the least scramble this turn") return "leastScramble";
  if (w === "red") return "Red";
  if (w === "gray") return "Gray";
  throw new Error(`unrecognised target: "${word}"`);
}

/* Each entry reads one clause. `clears`, `ascends`, and `fleeFree` are flags
   the clause raises; `effect` is what it does. */
const CLAUSES = [
  [/^(?:and )?ascend$/i, () => ({ clears: true, ascends: true })],
  [/^you win$/i, () => ({ clears: true, ascends: true })],
  [/^(?:and )?flee this room for free$/i, () => ({ fleeFree: true })],
  [/^(?:and )?leave empty-handed$/i, () => ({})],
  [
    /^(both players|one player|red|gray|the player who played the least (?:oomph|scramble) this turn) exhausts? (\d+)$/i,
    (m) => ({ effect: { type: "ExhaustFromDeck", who: who(m[1]), amount: Number(m[2]) } }),
  ],
  [
    /^(both players|one player|red|gray) (?:gets?|takes?) (?:(\d+) )?bad stuff$/i,
    (m) => ({ effect: { type: "DealBadStuff", who: who(m[1]), count: Number(m[2] ?? 1) } }),
  ],
  [
    /^(both players|one player|red|gray) (?:gets?|takes?) (?:(\d+) )?good stuff$/i,
    (m) => ({ effect: { type: "TakeGoodStuff", who: who(m[1]), count: Number(m[2] ?? 1) } }),
  ],
  [
    /^(both players|one player|red|gray) levels? up( twice)?$/i,
    (m) => {
      const effect = { type: "LevelUp", who: who(m[1]) };
      return { effects: m[2] ? [effect, effect] : [effect] };
    },
  ],
  [
    /^(both players|one player|the other|red|gray) may scrap a card from (?:your|their) hand or discard pile$/i,
    (m) => ({ effect: { type: "ScrapFromHandOrDiscard", who: who(m[1]) } }),
  ],
];

/** Split printed prose into clauses: on full stops, commas, and a joining "and". */
function clausesOf(prose) {
  return prose
    .split(/[.;!]|,\s*(?:and\s+)?|\s+and\s+/i)
    .map((c) => c.replace(/^\s*but\s+/i, "").trim())
    .filter((c) => c !== "");
}

function readProse(prose) {
  const out = { clears: false, ascends: false, fleeFree: false, effects: [], unparsed: [] };
  for (const clause of clausesOf(prose)) {
    const hit = CLAUSES.find(([re]) => re.test(clause));
    if (!hit) { out.unparsed.push(clause); continue; }
    const read = hit[1](clause.match(hit[0]));
    if (read.clears) out.clears = true;
    if (read.ascends) out.ascends = true;
    if (read.fleeFree) out.fleeFree = true;
    if (read.effect) out.effects.push(read.effect);
    if (read.effects) out.effects.push(...read.effects);
  }
  return out;
}

/** A threshold's `stat`/`value` pair, or its `stats: { Oomph, Scramble }` pair, read
 * into one shape: how much of each stat the line asks of the pool (0 for neither). */
function requirementsOf(raw, where) {
  if (raw && raw.stats && typeof raw.stats === "object") {
    const { Oomph, Scramble } = raw.stats;
    if (typeof Oomph !== "number" && typeof Scramble !== "number") {
      throw new Error(`${where}: stats needs an Oomph or Scramble number`);
    }
    return { oomph: Oomph ?? 0, scramble: Scramble ?? 0 };
  }
  if (raw && typeof raw.value === "number" && raw.stat === "Oomph") return { oomph: raw.value, scramble: 0 };
  if (raw && typeof raw.value === "number" && raw.stat === "Scramble") return { oomph: 0, scramble: raw.value };
  throw new Error(`${where}: a threshold needs a Oomph or Scramble stat and a value, or a stats: { Oomph, Scramble } pair`);
}

function threshold(raw, where) {
  const requires = requirementsOf(raw, where);
  const outcome = String(raw.outcome ?? "");
  const read = readProse(outcome);
  return {
    requires,
    outcome,
    // Each Turn, Outcome: any met threshold Clears the room, full stop — a line's own
    // prose need not say "Clear" (most Stuff lines never do). The one exception a line
    // can print for itself is "Flee this room for free", which does not.
    clears: !read.fleeFree,
    fleeFree: read.fleeFree,
    ascends: read.ascends,
    effects: read.effects,
    unparsed: read.unparsed,
  };
}

function fleeLine(card) {
  if (!card.flee) return { text: NO_FLEE_PRINTED, clears: false, effects: [], unparsed: [] };
  const read = readProse(card.flee);
  return { text: card.flee, clears: read.clears, effects: read.effects, unparsed: read.unparsed };
}

function cardFace(c) {
  return {
    name: c.name,
    set: c.set,
    kind: c.kind,
    owner: c.owner ?? null,
    rarity: c.rarity ?? null,
    starter: c.starter === true,
    count: c.count ?? 1,
    cost: c.cost ?? 0,
    oomph: c.oomph ?? 0,
    scramble: c.scramble ?? 0,
    conditionalStat: c.conditional_stat === true,
    text: c.text ?? "",
    flavor: c.flavor ?? "",
  };
}

function challenge(raw, where) {
  const thresholds = (raw?.thresholds ?? []).map((t) => threshold(t, where));
  if (thresholds.length === 0) throw new Error(`${where}: a challenge needs at least one threshold`);
  return { thresholds };
}

/** The words a room's printed text may open with; the engine switches on these, not on the prose. */
export const ROOM_KEYWORDS = [
  "Ambush", "Dim", "Lockstep", "Cap", "Toxic", "Unstable", "Draining", "Heavy", "Relentless", "Corrosive",
];

/** The words before the first "(" of a room's text, punctuation dropped: the
 * ones in ROOM_KEYWORDS as `keywords`, any other as `unparsed`, kept as data
 * like an outcome clause the generator can't read. */
export function roomKeywords(text) {
  const words = String(text ?? "").split("(")[0].split(/\s+/).map((w) => w.replace(/[.,;:!]+$/, "")).filter((w) => w !== "");
  return {
    keywords: words.filter((w) => ROOM_KEYWORDS.includes(w)),
    unparsed: words.filter((w) => !ROOM_KEYWORDS.includes(w)),
  };
}

function roomFace(c) {
  const challenges = (c.challenges ?? []).map((ch) => challenge(ch, c.name));
  if (challenges.length === 0) throw new Error(`${c.name}: a room prints at least one challenge`);
  if (![1, 2, 3, 4, 5, null].includes(c.tier)) {
    throw new Error(`${c.name}: a room needs a tier of 1 to 5, or null for the fixed roof Stairwell`);
  }
  if (c.tier === null && c.kind !== "stairwell") {
    throw new Error(`${c.name}: only a Stairwell may print tier: null`);
  }
  return {
    name: c.name,
    set: c.set,
    kind: c.kind,
    tier: c.tier,
    flavor: c.flavor ?? "",
    text: c.text ?? "",
    keywords: roomKeywords(c.text).keywords,
    unparsedKeywords: roomKeywords(c.text).unparsed,
    count: c.count ?? 1,
    challenges,
    flee: fleeLine(c),
  };
}

/** Every printed clause the engine cannot read yet, as "<room> <line>: <clause>". */
export function unreadLines(content) {
  const out = [];
  for (const r of content.rooms) {
    r.challenges.forEach((ch, i) => ch.thresholds.forEach((t, j) => {
      for (const c of t.unparsed) out.push(`${r.name} line ${i + 1}.${j + 1}: "${c}"`);
    }));
    for (const c of r.flee.unparsed) out.push(`${r.name} Flee: "${c}"`);
    for (const w of r.unparsedKeywords ?? []) out.push(`${r.name} keyword: "${w}"`);
  }
  return out;
}

function unreadNote(content) {
  const lines = unreadLines(content);
  if (!lines.length) return "";
  return `\n${lines.length} printed line(s) the engine can't read yet, kept as data (the app's content test names them):\n` +
    lines.map((l) => "  " + l).join("\n");
}

/** The whole card list, in the shape app/src/domain/printed.ts describes. */
export function structure(doc) {
  const cards = [];
  const rooms = [];
  for (const c of doc.cards) {
    if (CARD_KINDS.has(c.kind)) cards.push(cardFace(c));
    else if (ROOM_KINDS.has(c.kind)) rooms.push(roomFace(c));
    else throw new Error(`${c.name}: unknown kind ${JSON.stringify(c.kind)}`);
  }
  const fixedStairwells = rooms.filter((r) => r.tier === null);
  if (fixedStairwells.length !== 1) {
    throw new Error(
      `expected exactly one Roof Stairwell (tier: null), found ${fixedStairwells.length}`,
    );
  }
  return { meta: { updated: String(doc.meta.updated ?? "") }, cards, rooms };
}

/* ------------------------------------------------------- the typed TS module */

/** The first 12 hex of sha256 over the JSON of the structured content — a stable
 * id for exactly this card list, independent of source formatting. */
export function cardListId(content) {
  return createHash("sha256").update(JSON.stringify(content)).digest("hex").slice(0, 12);
}

export function generateTs(doc) {
  const content = structure(doc);
  const cardsBody = content.cards.map((c) => "    " + JSON.stringify(c)).join(",\n");
  const roomsBody = content.rooms.map((r) => "    " + JSON.stringify(r)).join(",\n");
  return `/* GENERATED FILE — DO NOT EDIT.
 *
 * Source: cards.yaml       Regenerate: node tools/cards.mjs build
 * Check:  node tools/cards.mjs check
 *
 * Every card in North vs Up, as printed, with each room's threshold outcomes and
 * Flee line already parsed into structure.  Data, not rules: this module knows
 * what a card says and nothing about what the engine does with it.
 *
 * EVERY NUMBER IS A PLACEHOLDER — costs, stats and thresholds are still open
 * design (rulebook.md, "NOT YET RULED").
 */

import type { CardContent } from "../domain/printed";

export const CARD_CONTENT = {
  meta: ${JSON.stringify(content.meta)},
  cards: [
${cardsBody}
  ],
  rooms: [
${roomsBody}
  ],
} as const satisfies CardContent;

/** The first 12 hex of sha256 over the JSON of CARD_CONTENT above — identifies this card list. */
export const CARD_LIST_ID = ${JSON.stringify(cardListId(content))};

/** R of the kit revision: the rulebook's "Rules version:" line. Recorded runs refuse to replay across a change to it. Kept out of CARD_CONTENT so a rules bump does not change CARD_LIST_ID. */
export const RULES_VERSION = ${JSON.stringify(rulesVersion())};

/** C of the kit revision: the "version:" line under meta in cards.yaml, bumped when the card list changes. The print sheet stamps RULES_VERSION.CARDS_VERSION on every card; tools/kit-revision.sh adds the engine count. */
export const CARDS_VERSION = ${JSON.stringify(cardsVersion(doc))};
`;
}

/* ------------------------------------------------------------------- check */

function checkSchema(doc) {
  const problems = [];
  const names = new Set();
  for (const c of doc.cards) {
    if (!c.name) problems.push("a card is missing a name");
    else if (names.has(c.name)) problems.push(`duplicate card name: ${c.name}`);
    else names.add(c.name);
    if (!SETS.has(c.set)) {
      problems.push(`${c.name || "?"}: set must be official|proposed, got ${JSON.stringify(c.set)}`);
    }
    if (!c.kind) problems.push(`${c.name || "?"}: missing kind`);
    if (/\b(?:one|both) of you\b/i.test(JSON.stringify(c))) {
      problems.push(`${c.name || "?"}: printed text says "of you"; write "one player" or "both players"`);
    }
  }
  return problems;
}

/* ------------------------------------------------- the card sheet renders
   The sheet is a view of the card list, so "does it still print every card"
   is part of checking the list. Its script is run against a DOM stub and
   asked how many cards it put on the page. */

function stubEl() {
  return {
    value: "", checked: false, textContent: "", innerHTML: "", style: {}, type: "",
    addEventListener() { }, appendChild() { }, querySelectorAll: () => [],
    insertAdjacentHTML(_, v) { this.innerHTML = v + this.innerHTML; },
    classList: { add() { }, remove() { }, toggle() { } },
  };
}

function baseContext(cardsJs) {
  const store = {};
  const ctx = {
    console: { log() { }, warn() { }, error() { } },
    Math, JSON, Date, parseInt, parseFloat, isNaN,
    String, Number, Array, Object, Boolean, setTimeout,
    localStorage: { getItem: () => null, setItem() { } },
    location: { search: "" },
    document: {
      getElementById: (id) => (store[id] = store[id] || stubEl()),
      querySelector: stubEl, createElement: stubEl,
      querySelectorAll: () => [], body: stubEl(), addEventListener() { },
    },
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(cardsJs, ctx);
  return { ctx, store };
}

function checkRenders(doc, cardsJs) {
  const problems = [];
  const totalWithCopies = doc.cards.reduce((sum, c) => sum + (c.count || 1), 0);

  try {
    const sheet = readFileSync(join(ROOT, "tools/card-sheet.html"), "utf8");
    const { ctx, store } = baseContext(cardsJs);
    runInContext(readFileSync(join(ROOT, "tools/card-backs.js"), "utf8"), ctx);
    runInContext(sheet.match(/<script>\n"use strict";([\s\S]*?)<\/script>/)[1], ctx);
    const html = store.sheets.innerHTML;
    const drawn = (html.match(/class="card (?!back|blank)/g) || []).length;
    const backs = (html.match(/class="card back"/g) || []).length;
    if (drawn !== totalWithCopies) {
      problems.push(`tools/card-sheet.html renders ${drawn} cards, not ${totalWithCopies}`);
    }
    if (backs !== drawn) {
      problems.push(`tools/card-sheet.html renders ${backs} backs for ${drawn} fronts`);
    }
  } catch (e) {
    problems.push(`tools/card-sheet.html failed to render: ${e.message}`);
  }
  return problems;
}

/* ---------------------------------------------------------------------- main */

/* Run as a script, this is the CLI. Imported (tools/card-editor.mjs), it only
   lends out its parser and structure, and leaves the generated files alone. */
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

/* Pairs of distinct card names that share initials, for name resolution
   (app/src/content/names.ts). Reported on build, never an error. */
function initialsCollisions(names) {
  const byInitials = new Map();
  for (const name of names) {
    const key = name.split(/\s+/).filter((w) => w !== "").map((w) => w[0]).join("").toUpperCase();
    if (key === "") continue;
    byInitials.set(key, new Set([...(byInitials.get(key) ?? []), name]));
  }
  const pairs = [];
  for (const set of byInitials.values()) {
    const sorted = [...set].sort();
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) pairs.push(`${sorted[i]} / ${sorted[j]}`);
    }
  }
  return pairs.sort();
}

if (isMain) {
  const doc = parseCardsYaml(readFileSync(YAML, "utf8"));
  const cmd = process.argv[2] || "build";


  if (cmd === "build") {
    writeFileSync(OUT, generate(doc));
    writeFileSync(OUT_TS, generateTs(doc));
    const content = structure(doc);
    console.log(
      `wrote tools/cards.js and app/src/content/cards.generated.ts — ` +
      `${content.cards.length} cards and ${content.rooms.length} rooms` + unreadNote(content),
    );
    const collisions = initialsCollisions(content.cards.map((c) => c.name));
    console.log(
      collisions.length
        ? `cards sharing initials (${collisions.length}):\n` + collisions.map((p) => "  " + p).join("\n")
        : "no cards share initials",
    );
  } else if (cmd === "check") {
    const problems = [];
    problems.push(...checkSchema(doc));
    const want = generate(doc);
    let have = "";
    try { have = readFileSync(OUT, "utf8"); } catch { /* missing counts as stale */ }
    if (have !== want) problems.push("tools/cards.js is stale — run: node tools/cards.mjs build");

    const wantTs = generateTs(doc);
    let haveTs = "";
    try { haveTs = readFileSync(OUT_TS, "utf8"); } catch { /* missing counts as stale */ }
    if (haveTs !== wantTs) {
      problems.push("app/src/content/cards.generated.ts is stale — run: node tools/cards.mjs build");
    }

    problems.push(...checkRenders(doc, want));

    if (problems.length) {
      console.error(`card list has drifted — ${problems.length} problem(s):\n`);
      for (const p of problems) console.error("  " + p);
      process.exit(1);
    }
    console.log(`no drift — ${doc.cards.length} cards agree across cards.yaml and cards.js,
  and the card sheet prints every copy of all ${doc.cards.length}` + unreadNote(structure(doc)));
  } else {
    console.error("usage: node tools/cards.mjs [build|check]");
    process.exit(2);
  }
}
