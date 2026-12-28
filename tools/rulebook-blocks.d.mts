/* Types for tools/rulebook-blocks.mjs, which the web game draws the rulebook from. */

export type InlinePart =
  | { readonly type: "text" | "term"; readonly text: string }
  | { readonly type: "strong" | "em"; readonly parts: readonly InlinePart[] };

export type RulebookBlock =
  | { readonly type: "p"; readonly text: string }
  | { readonly type: "hr" }
  | { readonly type: "h"; readonly level: number; readonly text: string }
  | { readonly type: "quote"; readonly blocks: readonly RulebookBlock[] }
  | { readonly type: "list"; readonly ordered: boolean; readonly items: readonly string[] };

export interface RulebookText {
  /** The rules version, such as `R46`. */
  readonly version: string;
  readonly blocks: readonly RulebookBlock[];
}

/** The rules version, and the rulebook's blocks without its title and version line. */
export function readRulebook(md: string): RulebookText;

/** A line of rulebook text, split where its bold, italic and `term` marks are. */
export function inlineParts(text: string): InlinePart[];
