/* The novice player: a first-time pair who know the rules and play the turn in front of them.
 *
 * Bounded play, made explicit. The pair looks at this turn only; talks through
 * a handful of ways to play the hand instead of all of them; misjudges cards
 * and outcomes by a set amount of noise; picks rooms and rewards by rules of
 * thumb; does not count the deck and does not plan floors ahead. How bounded
 * is the skill dial in levels.ts.
 *
 * It decides through the engine: plays are tried on a copy of the table and
 * judged by what they do, so a changed number or a command it has never seen
 * is handled without a line of this player naming it. The copy has every
 * hidden pile re-dealt first (view.ts), so the order of a face-down pile can
 * never reach a choice.
 */

import type { Policy } from "../../policy";
import { DEFAULT_LEVEL, LEVELS, type NoviceLevel, type NoviceParams } from "./levels";
import { advance } from "./noise";
import { answer } from "./pending";
import { choosePlay } from "./play";
import type { Command, GameState } from "./port";
import { tableView } from "./view";

export { DEFAULT_LEVEL, isLevel, LEVEL_NAMES, LEVELS, type NoviceLevel, type NoviceParams } from "./levels";

const same = (a: Command, b: Command): boolean => JSON.stringify(a) === JSON.stringify(b);

/** A player at the given dial setting; `name` is what a run file and a report call it. */
export function novicePolicy(params: NoviceParams, name = "novice"): Policy {
  return {
    name,
    choose(state, legal, rng) {
      const only = legal[0];
      if (!only) throw new Error("novice: asked to choose with nothing legal");
      if (legal.length === 1) return [only, rng];
      const view: GameState = tableView(state, rng);
      if (view.pending !== null || !legal.some((c) => c.type === "END_PLAY" || c.type === "PLAY_CARD")) {
        return [answer(view, legal, params, rng), advance(rng)];
      }
      const chosen = choosePlay(view, legal, params, rng);
      // While cards are still going down the turn's seed stays put, so the pair keeps to its plan.
      const stays = chosen.type === "PLAY_CARD";
      return [legal.find((c) => same(c, chosen)) ?? chosen, stays ? rng : advance(rng)];
    },
  };
}

export const noviceAt = (level: NoviceLevel): Policy =>
  novicePolicy(LEVELS[level], level === DEFAULT_LEVEL ? "novice" : `novice:${level}`);

/** The default: a pair in their first few runs. */
export const novice: Policy = noviceAt(DEFAULT_LEVEL);
