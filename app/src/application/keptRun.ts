/* The run the browser keeps while it is played, so that reloading or closing
 * the page does not lose it.
 *
 * It is a run file (`exportRun.ts`) and comes back the way a run file does:
 * the command log is replayed from the seed. Undo comes back with it, as far
 * as it reached before, because undo is rebuilt by the same replay.
 *
 * The web game updates under a run in progress, and a run replayed on rules or
 * cards it was not played with can come out different without any command
 * being refused. So a kept run is picked up only when it was played on this
 * card list and these rules, and replays to the table it was left at.
 */

import type { CardContent } from "@domain/printed";
import type { RuleOptions } from "@domain/rules";
import { floorName } from "@domain/setup";
import type { GameState } from "@domain/types";
import { mismatchedField, runFile, type RunFile, type RunRuleset } from "./exportRun";
import type { ReplayRuleset } from "./replay";
import { loadSession, type Note, type Session, type SessionState } from "./session";

interface KeptRun extends RunFile {
  /** `tableOf` the state when it was kept. */
  readonly table: string;
}

/**
 * Where every card and room is, and where the turn has got to. The ids stand
 * for the cards, so an engine change that only reshapes the state does not
 * read as a different table. `seed` moves with every shuffle and random pick.
 */
function tableOf(state: GameState): string {
  const ids = (things: readonly { readonly id: string }[]) => things.map((t) => t.id).join(",");
  const { Red, Gray, pools } = state;
  return [
    `${String(state.seed)} ${String(state.floor)} ${String(state.turn)} ${state.phase}`,
    `${state.outcome ?? "-"} ${state.pending?.kind ?? "-"} ${state.activeRoom?.id ?? "-"}`,
    ...[state.floorDeck, state.cleared, state.playZone.map((p) => p.card), state.scrapyard].map(
      ids,
    ),
    ...[Red, Gray].flatMap((p) => [p.deck, p.hand, p.discard, p.exhaust]).map(ids),
    ...[pools.Red, pools.Gray, pools.goodStuff, pools.badStuff].map(ids),
  ].join("|");
}

/**
 * The run as text to keep, or null when there is nothing in it to lose: no
 * move and no note yet. `ruleset` is the rule set the run is under, if any.
 */
export function keptRun(
  session: SessionState,
  at: Date,
  kit?: string,
  ruleset?: RunRuleset | null,
): string | null {
  if (session.seed === null) return null;
  if (session.commands.length === 0 && session.notes.length === 0) return null;
  const kept: KeptRun = { ...runFile(session, at, kit, ruleset), table: tableOf(session.state) };
  return JSON.stringify(kept);
}

export type PickedUp =
  | {
      readonly ok: true;
      readonly session: Session;
      /** The id of the rule set the run was played under, or null for none. */
      readonly rulesetId: string | null;
    }
  /** `why` is a sentence for the player. */
  | { readonly ok: false; readonly why: string };

const DAMAGED = "Your last run could not be read back.";

const isNote = (n: unknown): n is Note =>
  typeof n === "object" &&
  n !== null &&
  typeof (n as Note).at === "number" &&
  typeof (n as Note).text === "string";

function readKept(text: string): KeptRun | null {
  try {
    const kept = JSON.parse(text) as Partial<KeptRun> | null;
    const sound =
      kept?.format === "nvu-run/1" &&
      Number.isInteger(kept.floor) &&
      Number.isInteger(kept.turn) &&
      Number.isInteger(kept.run?.seed) &&
      Array.isArray(kept.run?.commands) &&
      Array.isArray(kept.notes) &&
      kept.notes.every(isNote);
    return sound ? (kept as KeptRun) : null;
  } catch {
    return null;
  }
}

/**
 * A kept run as a live session, exactly as it was left, or why it cannot be.
 *
 * A run kept under a rule set is picked up under that rule set, found by id
 * through `rulesetById`, with its card list and rule options, as a run file is
 * opened (`openRunFile`). One this table no longer has, or has as something
 * else, has changed like any other.
 */
export function pickUpRun(
  text: string,
  content: CardContent,
  rulesetById: (id: string) => ReplayRuleset | undefined = () => undefined,
): PickedUp {
  const kept = readKept(text);
  if (!kept?.run) return { ok: false, why: DAMAGED };
  const changed: PickedUp = {
    ok: false,
    why: `The game has changed since your last run (${floorName(kept.floor)}, turn ${String(kept.turn)}), so it can't be picked up.`,
  };
  const named = kept.ruleset ? rulesetById(kept.ruleset.id) : undefined;
  if (mismatchedField(kept, named ?? null) !== null) return changed;
  try {
    const session = named
      ? loadSession(kept.run, named.content, kept.notes, named.rules as Partial<RuleOptions>)
      : loadSession(kept.run, content, kept.notes);
    return tableOf(session.getState().state) === kept.table
      ? { ok: true, session, rulesetId: named?.id ?? null }
      : changed;
  } catch {
    return changed;
  }
}
