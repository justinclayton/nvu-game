/* `make build`: write app/src/content/rulesets.generated.ts from the rule-set
 * files. `check` as the one argument writes nothing and fails if it is stale. */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { BUNDLE_PATH, bundleText } from "../src/cli/lab/bundle";

const text = bundleText();
const onDisk = existsSync(BUNDLE_PATH) ? readFileSync(BUNDLE_PATH, "utf8") : "";
if (process.argv[2] === "check") {
  if (onDisk !== text) {
    console.error("app/src/content/rulesets.generated.ts is stale: run `make build`.");
    process.exit(1);
  }
} else if (onDisk !== text) {
  writeFileSync(BUNDLE_PATH, text);
  console.log("wrote app/src/content/rulesets.generated.ts");
}
