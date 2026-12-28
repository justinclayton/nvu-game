/* Every rule set in design/lab/rulesets, resolved into the one module the web
 * table is built with (app/src/content/rulesets.generated.ts).
 *
 * `make build` writes it through app/scripts/rulesets.ts, and bundle.test.ts
 * fails when the file on disk is not what this returns, as the content drift
 * test does for cards.generated.ts.
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";

import type { BundledRuleset } from "@content/rulesets";
import type { RuleOptions } from "@domain/rules";
import { resolveRules } from "@domain/rules";
import type { ResolvedRuleset } from "@lab/ruleset";
import { loadRulesetFile, REPO } from "./loadRuleset";

export const BUNDLE_PATH = join(REPO, "app", "src", "content", "rulesets.generated.ts");

/** The ids of the rule-set files in a checkout: the baseline first, then by name. */
export function rulesetIds(repo = REPO): readonly string[] {
  const ids = readdirSync(join(repo, "design", "lab", "rulesets"))
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => f.replace(/\.yaml$/, ""))
    .sort();
  return [...ids.filter((id) => id === "baseline"), ...ids.filter((id) => id !== "baseline")];
}

export function bundled(resolved: ResolvedRuleset): BundledRuleset {
  // Refuses a rule option this engine does not have, at build time rather than at the table.
  resolveRules(resolved.rules as Partial<RuleOptions>);
  return {
    id: resolved.id,
    title: resolved.title,
    provenance: resolved.provenance,
    base: resolved.base,
    hash: resolved.hash,
    cardListId: resolved.cardListId,
    rules: resolved.rules as Partial<RuleOptions>,
    content: resolved.content,
    overrides: resolved.overrides,
  };
}

/**
 * The module's text. A rule set whose card list is cards.yaml's own shares
 * `CARD_CONTENT` instead of carrying a second copy of every card.
 */
export function bundleText(repo = REPO, baseCardListId?: string): string {
  const sets = rulesetIds(repo).map((id) => bundled(loadRulesetFile(id, repo)));
  const shared = baseCardListId ?? sets.find((s) => s.id === "baseline")?.cardListId;
  const entries = sets.map((set) => {
    const { content, ...rest } = set;
    const head = JSON.stringify(rest, null, 2).replace(/\n\}$/, "");
    const body = set.cardListId === shared ? "CARD_CONTENT" : JSON.stringify(content);
    return `${head},\n  "content": ${body}\n}`;
  });
  return [
    "// GENERATED from design/lab/rulesets/*.yaml and cards.yaml by app/scripts/rulesets.ts.",
    "// Do not edit: change a rule-set file, then run `make build`.",
    "// Every rule set here is a proposal. None is a ruling.",
    "",
    'import type { BundledRuleset } from "./rulesets";',
    'import { CARD_CONTENT } from "./cards.generated";',
    "",
    `export const BUNDLED_RULESETS: readonly BundledRuleset[] = [\n${entries.join(",\n")}\n];`,
    "",
  ].join("\n");
}
