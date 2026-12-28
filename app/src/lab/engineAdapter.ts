/* The one place the lab starts a game.
 *
 * The engine's rule switches (`rules: RuleOptions` in `GameState`, set by
 * `createInitialState(seed, content, rules)`) are built on another branch. Until
 * that lands, a rule set with any rule option cannot be measured, and saying so
 * is better than measuring today's rules under its name.
 */

import type { CardContent } from "@domain/printed";
import { createInitialState } from "@domain/setup";
import type { DomainEvent, GameState } from "@domain/types";
import type { RuleOptionsJson } from "./ruleset";

/** True once `startGame` hands `rules` to the engine. Flip it with the line below. */
export const ENGINE_HAS_RULE_SWITCHES = false;

export function startGame(
  seed: number,
  content: CardContent,
  rules: RuleOptionsJson,
): readonly [GameState, DomainEvent[]] {
  if (!ENGINE_HAS_RULE_SWITCHES && Object.keys(rules).length > 0) {
    throw new Error(
      `this engine build has no rule switches, so rule options cannot be measured: ${Object.keys(rules).join(", ")}`,
    );
  }
  // MERGE (engine branch): this call becomes
  //   return createInitialState(seed, content, rules as Partial<RuleOptions>);
  // and ENGINE_HAS_RULE_SWITCHES above becomes true.
  return createInitialState(seed, content);
}
