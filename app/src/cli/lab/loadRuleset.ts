/* Reading a rule set off disk: the overlay file, and the cards.yaml and
 * rulebook.md of the checkout it is measured on. */

import { readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveRuleset, type ResolvedRuleset } from "@lab/ruleset";
import { LAB_DEPS } from "./grammar";

/** The repository root: four directories above app/src/cli/lab. */
export const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

export const RULESETS_DIR = join(REPO, "design", "lab", "rulesets");

export function baseRulesVersion(repo = REPO): string {
  const m = /^Rules version:\s*(R\d+)\s*$/m.exec(readFileSync(join(repo, "rulebook.md"), "utf8"));
  if (!m?.[1]) throw new Error('rulebook.md has no "Rules version: R<n>" line');
  return m[1];
}

/** `file` is a path, or a bare id naming design/lab/rulesets/<id>.yaml. */
export const rulesetPath = (file: string, repo = REPO): string =>
  /[/\\]|\.ya?ml$/.test(file) ? resolve(file) : join(repo, "design", "lab", "rulesets", `${file}.yaml`);

export function loadRulesetFile(file: string, repo = REPO): ResolvedRuleset {
  const path = rulesetPath(file, repo);
  return resolveRuleset(
    {
      overlayText: readFileSync(path, "utf8"),
      baseCardsText: readFileSync(join(repo, "cards.yaml"), "utf8"),
      baseRulesVersion: baseRulesVersion(repo),
      expectedId: basename(path).replace(/\.ya?ml$/, ""),
    },
    LAB_DEPS,
  );
}
