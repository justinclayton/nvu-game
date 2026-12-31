/* What each keyword means, in the rulebook's own words.
 *
 * `rulebook.md` lists the keywords under "Keywords" and "Room keywords". They
 * are read from there, names and meanings both, so an edit to the rulebook shows
 * on the cards with no other change. The longest have a shorter wording in
 * `shortMeanings.ts`. This module's own part is finding a keyword
 * in what a card prints, which bends it to fit the sentence: "Levels Up",
 * "Exhausted", "get 2 Good Stuff".
 */

import type { Card, Room } from "../domain/types";
import { inlineParts, type InlinePart, type RulebookBlock } from "../../../tools/rulebook-blocks.mjs";
import { RULEBOOK } from "./rulebook";
import { SHORT_MEANINGS } from "./shortMeanings";

export interface Keyword {
  /** Safe to use in an element's id. */
  readonly id: string;
  /** As the rulebook lists it, such as `Exhaust X`. */
  readonly name: string;
  /** The rulebook's text, or a shorter wording of it, still holding bold, italic and `term` marks. */
  readonly meaning: string;
  /** Finds the keyword in a card's text, in any form a card gives it. */
  readonly form: RegExp;
  /** Other text to look in for keywords this one leans on: its own entry in the list. */
  readonly entry: string;
}

export interface Keywords {
  /** The "Keywords" list, longest name first, so `Exhaust X` never answers for a longer form of it. */
  readonly card: readonly Keyword[];
  /** The "Room keywords" list, by name. */
  readonly room: ReadonlyMap<string, Keyword>;
}

/** The blocks under a heading, down to the next one. */
function sectionOf(blocks: readonly RulebookBlock[], title: string): readonly RulebookBlock[] {
  const at = blocks.findIndex((b) => b.type === "h" && b.text === title);
  if (at < 0) return [];
  const rest = blocks.slice(at + 1);
  const end = rest.findIndex((b) => b.type === "h");
  return end < 0 ? rest : rest.slice(0, end);
}

/** A list entry: the keyword, an aside about its name, and what it means. */
const ENTRY = /^`([^`]+)`(?:\s*\([^)]*\))?:?\s*(.+)$/;
/** An entry that only points to a section of the rulebook. */
const SEE = /^see \*([^*]+)\*\.?$/i;

/**
 * An entry that only says "see *Leveling Up*" means what that section says: its
 * first paragraph that uses the keyword, which is the one that says what to do.
 */
function meaningOf(blocks: readonly RulebookBlock[], name: string, entry: string): string {
  const title = SEE.exec(entry)?.[1];
  if (title === undefined) return entry;
  const paragraphs = sectionOf(blocks, title).flatMap((b) => (b.type === "p" ? [b.text] : []));
  return paragraphs.find((p) => p.includes(name)) ?? paragraphs[0] ?? entry;
}

/** The shorter wording, as long as the rulebook still says what it sums up. */
function shorten(name: string, meaning: string): string {
  const shorter = SHORT_MEANINGS[name];
  return shorter?.sumsUp === meaning ? shorter.short : meaning;
}

const COUNT = "(?:\\d+|an?|any)(?: additional| more)?";

/** A keyword's name as a pattern for the forms cards print it in. */
export function formOf(name: string): RegExp {
  const words = name.split(" ");
  const parts = words.map((word, i) => {
    const gap = i === 0 ? "" : " ";
    /* "Peek X" is also "Peek", and "Exhaust X" is also "Exhausted". */
    if (word === "X") return i === words.length - 1 ? `(?:${gap}${COUNT}\\b)?` : gap + COUNT;
    if (word === "cards") return `(?:${gap}cards?)?`;
    if (word === "from") return `${gap}from(?: the top of)?`;
    if (word === "your") return `${gap}(?:your|their|the)`;
    if (word === "you") return `${gap}(?:you|Red|Gray|both players)`;
    /* The verb takes an ending: "Levels Up", "Exhausted", "Scrapped". */
    const verb = (i === 0 || words[i - 1] === "may") && word !== "may" && !word.endsWith(":");
    if (!verb) return gap + word;
    return `${gap}${word}(?:s|${word.at(-1) ?? ""}?(?:ed|ing))?`;
  });
  return new RegExp(`\\b${parts.join("")}${name.endsWith(":") ? "" : "\\b"}`, "gi");
}

export function readKeywords(blocks: readonly RulebookBlock[]): Keywords {
  const listed = (title: string): Keyword[] =>
    sectionOf(blocks, title)
      .flatMap((b) => (b.type === "list" ? b.items : []))
      .flatMap((item) => {
        const [, listedAs, entry] = ENTRY.exec(item) ?? [];
        if (listedAs === undefined || entry === undefined) return [];
        const name = listedAs.replace(/:$/, "");
        return [
          {
            id: `keyword-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")}`,
            name,
            meaning: shorten(name, meaningOf(blocks, name, entry)),
            form: formOf(listedAs),
            entry,
          },
        ];
      });
  return {
    card: listed("Keywords").sort((a, b) => b.name.length - a.name.length),
    room: new Map(listed("Room keywords").map((k) => [k.name, k])),
  };
}

const termsOf = (parts: readonly InlinePart[]): string[] =>
  parts.flatMap((p) => ("parts" in p ? termsOf(p.parts) : p.type === "term" ? [p.text] : []));

/** The keywords a text prints, in the order it prints them. */
function printedIn(text: string, { card }: Keywords): Keyword[] {
  const found: { readonly at: number; readonly keyword: Keyword }[] = [];
  let left = text;
  for (const keyword of card) {
    const at = left.search(keyword.form);
    if (at < 0) continue;
    found.push({ at, keyword });
    /* Taken: a shorter keyword doesn't match the same words again. */
    left = left.replace(keyword.form, (words) => " ".repeat(words.length));
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.keyword);
}

/**
 * The keywords, each followed by any its own entry is written with: "may Scrap a
 * card" says to `Scrap` it, so a reader needs both.
 */
function withThoseTheyUse(keywords: readonly Keyword[], all: Keywords): Keyword[] {
  const out = new Set<Keyword>();
  const add = (keyword: Keyword) => {
    if (out.has(keyword)) return;
    out.add(keyword);
    for (const term of termsOf(inlineParts(keyword.entry))) printedIn(term, all).forEach(add);
  };
  keywords.forEach(add);
  return [...out];
}

/** Every keyword a card or room prints, in the order it prints them. */
export function keywordsOn(
  item: Pick<Card, "text"> | Pick<Room, "text" | "keywords" | "challenges" | "flee">,
  all: Keywords = KEYWORDS,
): readonly Keyword[] {
  if (!("challenges" in item)) return withThoseTheyUse(printedIn(item.text, all), all);
  const lines = [
    item.text,
    ...item.challenges.flatMap((c) => c.thresholds.map((t) => t.outcome)),
    item.flee.text,
  ];
  return withThoseTheyUse(
    [
      ...item.keywords.flatMap((name) => all.room.get(name) ?? []),
      ...printedIn(lines.join("\n"), all),
    ],
    all,
  );
}

export const KEYWORDS: Keywords = readKeywords(RULEBOOK.blocks);
