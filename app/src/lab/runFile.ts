/* A measured run as the `nvu-run/1` file the web table and `bin/nvu replay`
 * open (app/src/application/exportRun.ts), so the designer can step through
 * the run a number came from.
 *
 * `cards` is the id of the RESOLVED card list, and `rules` the base rules
 * version (with the rule set's hash added when it sets any rule option), so
 * today's loaders open a file made under the baseline rule set and refuse one
 * made under any other, which is right until they can be given the rule set.
 * `ruleset` says which one that is.
 */

import { describeEvent } from "@application/narrate";
import type { RunFile } from "@application/exportRun";
import type { RuleOptionsJson } from "./ruleset";
import type { RunTrace } from "./runOne";

export interface LabRunFile extends RunFile {
  /** The rule set the run was played under. Absent on a file the table exported. */
  readonly ruleset: {
    readonly id: string;
    readonly hash: string;
    readonly options: RuleOptionsJson;
  };
  readonly player: string;
}

export interface RunFileContext {
  readonly seed: number;
  readonly exportedAt: string;
  readonly kit?: string;
  readonly ruleset: {
    readonly id: string;
    readonly hash: string;
    readonly cardListId: string;
    readonly base: { readonly rules: string };
    readonly rules: RuleOptionsJson;
  };
  readonly player: string;
}

/**
 * The base rules version, or with any rule option set, that version plus the
 * rule set's hash. A rule set that changes only rule options has today's card
 * list, so without this a loader that knows nothing of rule sets would open
 * the file and replay it under the default rules.
 */
export const rulesFieldOf = (ruleset: RunFileContext["ruleset"]): string =>
  Object.keys(ruleset.rules).length === 0 ? ruleset.base.rules : `${ruleset.base.rules}+${ruleset.hash}`;

export function labRunFile(trace: RunTrace, context: RunFileContext): LabRunFile {
  return {
    format: "nvu-run/1",
    exportedAt: context.exportedAt,
    cards: context.ruleset.cardListId,
    rules: rulesFieldOf(context.ruleset),
    ...(context.kit === undefined ? {} : { kit: context.kit }),
    ruleset: { id: context.ruleset.id, hash: context.ruleset.hash, options: context.ruleset.rules },
    player: context.player,
    floor: trace.final.floor,
    turn: trace.final.turn,
    phase: trace.final.phase,
    outcome: trace.final.outcome,
    run: { seed: context.seed, simplified: trace.final.simplified, commands: trace.commands },
    notes: [],
    log: trace.events.map(describeEvent),
  };
}
