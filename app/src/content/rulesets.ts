/* The rule sets the web table can start a game under.
 *
 * design/lab/rulesets/<id>.yaml is where a rule set is written down; `make
 * build` resolves every one of them against cards.yaml into
 * rulesets.generated.ts (app/scripts/rulesets.ts), because the resolver uses
 * the card generator and that only runs in node. Data, not rules: each entry
 * is the card content and the rule options the engine is set up with, and the
 * list of what the file changed. Every one is a proposal, none a ruling.
 */

import type { CardContent } from "@domain/printed";
import type { RuleOptions } from "@domain/rules";
import { BUNDLED_RULESETS } from "./rulesets.generated";

export interface BundledOverride {
  readonly op: string;
  readonly target: string;
  readonly source: string;
  readonly why: string | null;
  /** "<what>: <before> -> <after>", one per change. */
  readonly changes: readonly string[];
}

export interface BundledRuleset {
  readonly id: string;
  readonly title: string;
  readonly provenance: string;
  readonly base: { readonly rules: string; readonly cards: string };
  /** What a run file records, so a run is only replayed under the rule set it was played under. */
  readonly hash: string;
  /** The card-list id of `content`. */
  readonly cardListId: string;
  /** The rule options the file names; an option left out is the rulebook's. */
  readonly rules: Partial<RuleOptions>;
  readonly content: CardContent;
  readonly overrides: readonly BundledOverride[];
}

/** Every bundled rule set, the baseline first, then by id. */
export const RULESETS: readonly BundledRuleset[] = BUNDLED_RULESETS;

/** The rule set that is today's game: what a table with no rule set chosen plays. */
export const BASELINE_ID = "baseline";

export const rulesetById = (id: string): BundledRuleset | undefined => RULESETS.find((r) => r.id === id);

/**
 * The rule set a page address asks for: `#ruleset-<id>`, an id being letters,
 * digits and hyphens. Null for any other hash, and for an id that is not bundled.
 */
export function rulesetFromHash(hash: string): BundledRuleset | null {
  const m = /^#?ruleset-([A-Za-z0-9-]+)$/.exec(hash);
  if (!m?.[1]) return null;
  return rulesetById(m[1].toLowerCase()) ?? null;
}

export const hashForRuleset = (id: string): string => `#ruleset-${id}`;
