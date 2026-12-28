/* The repo's own card grammar and a hash, lent to the pure rule-set loader.
 *
 * tools/cards.mjs is the one parser of cards.yaml and the one reader of a
 * room's printed prose. It types only what the app's tests import
 * (tools/cards.d.mts), so the three functions used here are named by hand.
 */

import { createHash } from "node:crypto";
import * as cardsTool from "../../../../tools/cards.mjs";
import type { LabDeps } from "@lab/ruleset";

type Tool = Pick<LabDeps, "parseCardsYaml" | "structure" | "cardListId">;

const tool = cardsTool as unknown as Tool;

export const LAB_DEPS: LabDeps = {
  parseCardsYaml: (text) => tool.parseCardsYaml(text),
  structure: (doc) => tool.structure(doc),
  cardListId: (content) => tool.cardListId(content),
  sha256Hex: (text) => createHash("sha256").update(text).digest("hex"),
};
