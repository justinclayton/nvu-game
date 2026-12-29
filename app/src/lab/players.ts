/* The players a batch can be run with, by name.
 *
 * `--player <name>[:level]`. A factory is handed the level and the rule set it
 * will play under, because card content and rule options are runtime
 * parameters for every player (a player never imports the card list).
 */

import type { CardContent } from "@domain/printed";
import { greedyPolicy, randomPolicy, type Policy } from "@sim/policy";
import { isLevel, noviceAt, DEFAULT_LEVEL } from "@sim/players/novice";
import { createSecondPlayer } from "@sim/players/second";
import { createStrongPlayer } from "@sim/players/strong";
import { createHolderPlayer, HOLDER_BUDGETS, type HolderBudgetName } from "@sim/players/holder";
import type { RuleOptionsJson } from "./ruleset";

export interface PlayerContext {
  /** The text after the colon in `name:level`, or null. Each player reads its own. */
  readonly level: string | null;
  readonly content: CardContent;
  readonly rules: RuleOptionsJson;
}

export type PlayerFactory = (context: PlayerContext) => Policy;

const noLevel =
  (policy: Policy): PlayerFactory =>
  ({ level }) => {
    if (level !== null) throw new Error(`player "${policy.name}" takes no level, got "${level}"`);
    return policy;
  };

export const PLAYERS: Record<string, PlayerFactory> = {
  greedy: noLevel(greedyPolicy),
  random: noLevel(randomPolicy),
  novice: ({ level }) => {
    const chosen = level ?? DEFAULT_LEVEL;
    if (!isLevel(chosen)) throw new Error(`novice has no level "${chosen}"`);
    return noviceAt(chosen);
  },
  second: ({ level }) => createSecondPlayer(level === null ? {} : { effort: Number(level) }),
  strong: ({ level }) => createStrongPlayer(level === null ? {} : { budget: level as "fast" | "default" | "best" }),
  holder: ({ level }) => {
    if (level !== null && !Object.hasOwn(HOLDER_BUDGETS, level)) throw new Error(`holder has no level "${level}"`);
    return createHolderPlayer(level === null ? {} : { budget: level as HolderBudgetName });
  },
};

export interface PlayerSpec {
  readonly name: string;
  readonly level: string | null;
}

export function parsePlayerSpec(text: string): PlayerSpec {
  const colon = text.indexOf(":");
  const name = colon === -1 ? text : text.slice(0, colon);
  const level = colon === -1 ? null : text.slice(colon + 1);
  if (name === "" || level === "") throw new Error(`a player is written name or name:level, got "${text}"`);
  return { name, level };
}

export function createPlayer(spec: PlayerSpec, content: CardContent, rules: RuleOptionsJson): Policy {
  const factory = Object.hasOwn(PLAYERS, spec.name) ? PLAYERS[spec.name] : undefined;
  if (!factory) {
    throw new Error(`no player named "${spec.name}" (registered: ${Object.keys(PLAYERS).join(", ")})`);
  }
  return factory({ level: spec.level, content, rules });
}
