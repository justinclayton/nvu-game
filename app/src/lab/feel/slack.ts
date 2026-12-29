/* Turn slack: how much room a turn had, whatever was actually played.
 *
 * The pool a player ends on says little about how hard the turn was. A person
 * who can see they are one short Flees without playing a card, and a person
 * with cards to spare stops the moment the threshold is met, so both look
 * like the opposite of what they were. Slack asks the engine instead: from the
 * start of the Play phase, over every legal line of play, what is the best the
 * team could have done against the room?
 *
 *   slack >= 0   some line Clears; the number is how much the best line has to
 *                spare on its tightest stat (0 is an exact fit)
 *   slack <  0   no line Clears; the number is minus the smallest shortfall
 *
 * The search is depth-first over the caller's own `legal` and `apply`, with
 * the decks in the order they lie, so it measures what was possible, not what
 * a player could have known. It imports nothing and is duck-typed through
 * `SlackEngine`, because the recorded playtests are searched on the engines of
 * the commits that recorded them.
 */

import type { FeelRequirement } from "./steps";

export interface SlackEngine<S, C> {
  readonly legal: (state: S) => readonly C[];
  /** The state after the command, or null when the engine refuses it. */
  readonly apply: (state: S, command: C) => S | null;
  /** Still in this turn's Play phase. */
  readonly inPlay: (state: S) => boolean;
  /** Nothing is waiting to be answered, so the pool is one the team could end on. */
  readonly resting: (state: S) => boolean;
  readonly pool: (state: S) => FeelRequirement;
  /** The room's clearing thresholds as the engine would hold this state to them. */
  readonly thresholds: (state: S) => readonly FeelRequirement[];
  /** The command that ends the Play phase, which the search never takes. */
  readonly endsPlay: (command: C) => boolean;
  /** Two states with the same key have the same future. */
  readonly key: (state: S) => string;
}

export interface Slack {
  /** The best slack found. */
  readonly best: number;
  /**
   * True when the search saw every line, so `best` is the turn's slack. False
   * when it stopped early: at its call limit, where `best` is a lower bound,
   * or on reaching `enough`, where it is "at least this".
   */
  readonly exact: boolean;
}

/** One pool against a room's clearing thresholds; null when the room has none. */
export function slackOf(pool: FeelRequirement, thresholds: readonly FeelRequirement[]): number | null {
  let best: number | null = null;
  for (const t of thresholds) {
    if (t.oomph <= 0 && t.scramble <= 0) continue;
    const short = Math.max(0, t.oomph - pool.oomph) + Math.max(0, t.scramble - pool.scramble);
    const spare = Math.min(t.oomph > 0 ? pool.oomph - t.oomph : Infinity, t.scramble > 0 ? pool.scramble - t.scramble : Infinity);
    const s = short > 0 ? -short : spare;
    if (best === null || s > best) best = s;
  }
  return best;
}

/** How comfortable a turn must be before the search stops looking for better. */
export const ENOUGH_SLACK = 2;

export function searchSlack<S, C>(
  start: S,
  engine: SlackEngine<S, C>,
  limit: number,
  enough: number = ENOUGH_SLACK,
): Slack | null {
  const seen = new Set<string>();
  const stack: S[] = [start];
  let best: number | null = null;
  let calls = 0;
  let cut = false;
  while (stack.length > 0) {
    const s = stack.pop() as S;
    if (!engine.inPlay(s)) continue;
    const key = engine.key(s);
    if (seen.has(key)) continue;
    seen.add(key);
    if (engine.resting(s)) {
      const here = slackOf(engine.pool(s), engine.thresholds(s));
      if (here !== null && (best === null || here > best)) best = here;
      if (best !== null && best >= enough) {
        cut = true;
        break;
      }
    }
    if (calls >= limit) {
      cut = true;
      break;
    }
    for (const command of engine.legal(s)) {
      if (engine.endsPlay(command)) continue;
      const next = engine.apply(s, command);
      calls += 1;
      if (next !== null) stack.push(next);
    }
  }
  return best === null ? null : { best, exact: !cut };
}

/**
 * A key for any state shaped like this game's: every card and room is written
 * as its id, and the piles a Play phase cannot touch are left out.
 */
export function stateKey(state: unknown): string {
  return JSON.stringify(state, (name, value: unknown) => {
    if (name === "roomSupply" || name === "cleared" || name === "floorDeck" || name === "seed") return undefined;
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      const v = value as { id?: unknown; name?: unknown };
      if (typeof v.id === "string" && typeof v.name === "string") return v.id;
    }
    return value;
  });
}
