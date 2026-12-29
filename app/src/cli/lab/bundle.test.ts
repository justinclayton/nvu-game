/* The rule sets bundled with the web table are the rule-set files, resolved. */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CARD_CONTENT, CARD_LIST_ID } from "@content/index";
import { BASELINE_ID, hashForRuleset, rulesetById, rulesetFromHash, RULESETS } from "@content/rulesets";
import { resolveRules } from "@domain/rules";
import { BUNDLE_PATH, bundleText, rulesetIds } from "./bundle";
import { loadRulesetFile } from "./loadRuleset";

describe("the bundled rule sets", () => {
  it("are fresh against design/lab/rulesets and cards.yaml", () => {
    // A failure here means: run `make build`.
    expect(readFileSync(BUNDLE_PATH, "utf8")).toBe(bundleText());
  });

  it("hold every rule-set file, the baseline first", () => {
    expect(RULESETS.map((r) => r.id)).toEqual(rulesetIds());
    expect(RULESETS[0]?.id).toBe(BASELINE_ID);
  });

  it("carry the hash, the rule options and the card list the lab measures under", () => {
    for (const bundled of RULESETS) {
      const resolved = loadRulesetFile(bundled.id);
      expect(bundled.hash).toBe(resolved.hash);
      expect(bundled.cardListId).toBe(resolved.cardListId);
      expect(bundled.rules).toEqual(resolved.rules);
      expect(bundled.content).toEqual(resolved.content);
      expect(bundled.overrides).toEqual(resolved.overrides);
      expect(() => resolveRules(bundled.rules)).not.toThrow();
    }
  });

  it("share cards.yaml's own content where a rule set changes no card", () => {
    const baseline = rulesetById(BASELINE_ID);
    expect(baseline?.cardListId).toBe(CARD_LIST_ID);
    expect(baseline?.content).toBe(CARD_CONTENT);
  });
});

describe("the #ruleset-<id> address", () => {
  it("names a bundled rule set", () => {
    expect(rulesetFromHash("#ruleset-gs361")?.id).toBe("gs361");
    expect(rulesetFromHash("ruleset-gs361")?.id).toBe("gs361");
    expect(rulesetFromHash(hashForRuleset(BASELINE_ID))?.id).toBe(BASELINE_ID);
  });

  it("is null for an unknown id, another hash, or anything but letters, digits and hyphens", () => {
    expect(rulesetFromHash("#ruleset-nope")).toBeNull();
    expect(rulesetFromHash("")).toBeNull();
    expect(rulesetFromHash("#log")).toBeNull();
    expect(rulesetFromHash("#ruleset-gs361/x")).toBeNull();
    expect(rulesetFromHash("#ruleset-gs361?x=1")).toBeNull();
  });
});
