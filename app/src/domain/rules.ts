/* The rules a run is played under, as data.
 *
 * `DEFAULT_RULES` is rulebook.md as printed (R46), bit for bit: a run set up
 * with no rules, with `{}` or with `DEFAULT_RULES` plays the same game. Every
 * other value is a switch for something the rulebook does not say today, and
 * each one cites where it comes from:
 *
 *   - a number the rulebook states (a knob),
 *   - an idea the designer wrote down (an open issue, or a ruling in the
 *     design archive), implemented as written, or
 *   - a machine-made proposal, marked `MACHINE-MADE` — nobody has ruled on it.
 *
 * Where the designer's text leaves a gap, each reasonable reading is its own
 * option value, and the comment says which sentence it reads. No value here
 * is a ruling: the designer rules.
 *
 * Plain readonly JSON, so a run file can record it (application/session.ts).
 */

export interface RuleOptions {
  /* ---------------------------------------------- numbers the rulebook states */

  /** Rulebook, Start of Turn, step 2: "Turn the top **3** cards of the Floor deck face up." */
  readonly roomsRevealed: number;
  /** Rulebook, Start of Turn, step 5: "until they hold **5**". */
  readonly handSize: number;
  /** Rulebook, Room keywords, `Dim`: "draw until you hold **4** instead of 5". */
  readonly dimHandSize: number;
  /** Rulebook, Leveling Up: "reveal the top **3** cards of your reward pool". */
  readonly levelUpReveal: number;
  /** Rulebook, Getting Good Stuff: a spread of **3** off the top of the Good Stuff pool. */
  readonly goodStuffReveal: number;
  /** Rulebook, Room keywords, `Cap`: "At most **3** cards may be in the play zone". */
  readonly capLimit: number;
  /** Rulebook, Room keywords, `Unstable`: "each player Exhausts 2". */
  readonly unstableExhaust: number;
  /** Rulebook, Room keywords, `Heavy`: "`Exhaust 1 card from your deck`". */
  readonly heavyExhaust: number;

  /* ------------------------------------------ issue #344: choosing the Stairwell */

  /**
   * Issue #344 (designer, open): "what if the players chose *when* to go to
   * the Stairwell?"
   *
   * - `shuffled`: today. The Stairwell is shuffled into the Floor deck and met
   *   when it is revealed and entered (rulebook, Setup: Floor deck).
   * - `chosen`: the floor's Stairwell is set aside, face up, when the floor is
   *   built. Going to it is the team's choice (`GO_TO_STAIRWELL`). A Fled
   *   Stairwell goes back to where it was set aside, since putting it on the
   *   bottom of the Floor deck would have it met when flipped again.
   */
  readonly stairwell: "shuffled" | "chosen";

  /**
   * GAP in #344: the issue says the players choose *when*, not at which point
   * of the turn. Only read when `stairwell` is `chosen`.
   *
   * - `beforeReveal`: at the point the players would reveal rooms (Start of
   *   Turn, step 2) they go to the Stairwell instead; no rooms are revealed.
   * - `afterReveal`: the rooms are revealed as usual, and the Stairwell is one
   *   more card the team may enter; every revealed room then goes to the
   *   bottom. An `Ambush` room revealed still must be entered.
   *
   * Under either, a team whose Floor deck is empty has only the Stairwell
   * left and must go to it, as today's "If only one card is revealed, you
   * must enter it" has a Stairwell left alone fought.
   */
  readonly stairwellChoice: "beforeReveal" | "afterReveal";

  /**
   * GAP in #344: may the team go to the Stairwell on a floor's first turn?
   * The later note says "you have to grind until you think you can beat the
   * boss", which may be a description or a requirement. This is how many
   * rooms of the current floor the team must have Cleared before the
   * Stairwell may be chosen; 0 reads the note as a description (turn 1 is
   * allowed). Only read when `stairwell` is `chosen`; an empty Floor deck
   * overrides it.
   */
  readonly stairwellAfterCleared: number;

  /**
   * GAP in #344: a `Relentless` Stairwell (Sexy Blob, The Supreme Commander)
   * prints "If you Flee this room, put it on the **top** of the Floor deck".
   * Only read when `stairwell` is `chosen`.
   *
   * - `setAside`: a set-aside Stairwell has no place in the Floor deck, so a
   *   Fled one goes back where it was set aside like any other.
   * - `floorDeck`: the keyword is read as printed. The Fled Stairwell goes on
   *   top of the Floor deck, is among the next rooms revealed, and from then
   *   on is met like any room.
   */
  readonly stairwellRelentless: "setAside" | "floorDeck";

  /**
   * Issue #344, the designer's note of 2026-12-23: "what if you couldn't flee
   * the boss? like, you have to grind until you think you can beat the boss,
   * then take a stab at it?"
   *
   * - `allowed`: today. No challenge met on a Stairwell is a Flee like any other.
   * - `forbidden`: a Stairwell cannot be Fled. What happens instead is
   *   `stairwellStand`.
   */
  readonly stairwellFlee: "allowed" | "forbidden";

  /**
   * GAP in #344: the note says the team cannot Flee the boss, not what
   * happens when they face it and meet no challenge. Only read when
   * `stairwellFlee` is `forbidden`.
   *
   * - `runLost`: "take a stab at it" read as one stab. The run is lost.
   * - `payFleeAndStay`: the Stairwell's `Flee:` line is resolved as the price
   *   of failing, the Stairwell stays the Active Room, and the next turn is
   *   fought against it again with no rooms revealed.
   * - `stay`: "couldn't flee" read alone. Nothing is resolved; the Stairwell
   *   stays the Active Room and the next turn is fought against it again.
   */
  readonly stairwellStand: "runLost" | "payFleeAndStay" | "stay";

  /**
   * GAP in #344: the Roof holds one Stairwell and nothing else (rulebook,
   * Setup), so there is nothing to grind there. Only read when
   * `stairwellFlee` is `forbidden`.
   *
   * - `forbidden`: the Roof's Stairwell follows the same rule as the others.
   * - `allowed`: the Roof's Stairwell may be Fled as today.
   */
  readonly roofFlee: "forbidden" | "allowed";

  /* ------------------------------------------ the archive's last stand */

  /**
   * design/old/initial-design-archive/issues/17-last-stand.md, in its final
   * form ("Amended by ticket 12's build session, 2026-08-25", designer's
   * ruling): "When a character's deck is empty, that character enters **last
   * stand**. A character is **Down** when something would Exhaust a card from
   * their empty deck, **or** when the team Flees the room while that
   * character is in last stand." With the Answer's "every card in their hand
   * can be played at no cost" (only that character: "Their partner pays costs
   * normally"), and survival on a Clear.
   *
   * GAP: that ruling was written when the deck was all of a character's
   * health and nothing reshuffled. Today the discard pile becomes a new deck
   * (rulebook, Empty Deck), so "deck is empty" has two readings:
   *
   * - `off`: today. There is no last stand.
   * - `deckAndDiscardEmpty`: "deck" read as the cards a character can still
   *   draw. Last stand is occupied while the deck and the discard pile are
   *   both empty.
   * - `deckEmpty`: "deck" read as the pile on the table. Last stand is
   *   occupied while the deck pile is empty, whatever the discard pile holds;
   *   a draw that reshuffles the discard pile ends it.
   */
  readonly lastStand: "off" | "deckAndDiscardEmpty" | "deckEmpty";

  /**
   * GAP in the last stand ruling: "Down when something would Exhaust a card
   * from their empty deck". Today's `Exhaust X` lets the player pick a card
   * from hand instead (rulebook, Keywords). Only read when `lastStand` is on.
   *
   * - `down`: the ruling as written, with every Exhaust read as coming off
   *   the deck as it did then. Any Exhaust owed by a character in last stand
   *   puts them Down. (Under `deckEmpty` the discard pile is not reshuffled
   *   to save them.)
   * - `asToday`: today's Exhaust rules stand. A character in last stand
   *   Exhausts from hand, or from a reshuffled discard pile, and is Down only
   *   when out of cards.
   */
  readonly lastStandExhaust: "down" | "asToday";

  /**
   * GAP in the last stand ruling: on a Clear "the would-be-exhausted cards
   * from hand and play zone" shuffle back into the deck (ticket 07's
   * correction), but "`Hold` cards in hand stay in hand". Then, Cleanup
   * Exhausted the whole hand; today the hand carries over, so every card is
   * held. Only read when `lastStand` is on.
   *
   * - `playZone`: today's hand is read as held. Only that character's side of
   *   the play zone shuffles back.
   * - `handAndPlayZone`: "from hand and play zone" as written. The hand
   *   shuffles back too.
   */
  readonly lastStandReturns: "playZone" | "handAndPlayZone";

  /**
   * Ticket 07 (designer): "exiting a last stand costs 2 cards", "taken off
   * the would-be-shuffled cards rather than paid on entry, so it is never
   * unpayable". The cards go to the Exhaust pile ("nets −2 cards
   * permanently"; ascending restores the Exhaust pile as it did then). The
   * player picks which.
   */
  readonly lastStandExitCost: number;

  /* ------------------------------------------ the archive's Down */

  /**
   * - `runLost`: today (rulebook, Going Down): one character Down and the run
   *   is lost.
   * - `outForFloor`: design/old/initial-design-archive/issues/14-down-and-revive.md,
   *   "Answer, 2026-08-29" (designer): "A Down character is out for the rest
   *   of the floor." "Going Down discards the hand." "While Down, a character
   *   does nothing at all. No draws, no plays, no costs paid, no punishments
   *   taken." "If both characters are Down at the beginning of a turn, there
   *   is no flip — the game ends there." Ascending heals both (ticket 07).
   *   There is no revive: "The only way a character comes back mid-floor is a
   *   card that explicitly says so", and no such card exists.
   */
  readonly down: "runLost" | "outForFloor";

  /**
   * GAP in the Down ruling: "no punishments taken. They are skipped
   * completely, and per ticket 07 every room punishment falls on the
   * survivor." Only read when `down` is `outForFloor`.
   *
   * - `skipped`: a punishment printed for both players lands on the survivor
   *   once; the Down character's share is skipped.
   * - `survivor`: "every room punishment falls on the survivor" read as the
   *   survivor taking the Down character's share as well.
   *
   * Under either, a punishment for one player of the team's choice, or for
   * whoever played least, lands on the survivor.
   */
  readonly downShare: "skipped" | "survivor";

  /* ------------------------------------------ the Bad Stuff stall */

  /**
   * A found defect, not a designer idea. Rulebook, Stuff cards: "If its pool
   * is empty when you would gain Stuff, you gain nothing." Bad Stuff is
   * Scrapped when played and nothing refills its pool, so once the pool is
   * empty a `Flee:` line that only hands out Bad Stuff costs nothing.
   *
   * - `nothing`: today, as the rulebook says.
   * - `exhaust1`: MACHINE-MADE proposal. For each Bad Stuff a player would
   *   get from an empty pool, they `Exhaust 1` instead.
   * - `reshuffleScrapped`: MACHINE-MADE proposal. When Bad Stuff is owed and
   *   the pool is empty, the Bad Stuff in the Scrapyard is shuffled to make a
   *   new pool first (against "nothing ever leaves the Scrapyard"). If that
   *   is empty too, nothing.
   * - `reshuffleThenExhaust1`: MACHINE-MADE proposal. Both: reshuffle first,
   *   and `Exhaust 1` for each Bad Stuff still not to be had.
   */
  readonly badStuffPoolEmpty: "nothing" | "exhaust1" | "reshuffleScrapped" | "reshuffleThenExhaust1";

  /* ------------------------------------------ the Flee chain */

  /**
   * A found pattern, not a designer idea: after a Flee the next turn is a
   * Flee far more often than after a Clear. One measured cause is the hand.
   * Rulebook, About the game: "Cards you don't spend stay in your hand", so a
   * team that Flees with little or nothing played meets the next room with
   * the cards that just fell short.
   *
   * - `kept`: today, as the rulebook says.
   * - `discarded`: MACHINE-MADE proposal. "When you Flee, discard your hand."
   *   At Cleanup of a turn that ends in a Flee, after any held card's own
   *   Cleanup line, each player moves every card in their hand to their
   *   discard pile, Bad Stuff included, and so draws a new hand next turn.
   * - `discardedButBadStuff`: MACHINE-MADE proposal. The same, but Bad Stuff
   *   stays in the hand: a Flee does not shake it off.
   *
   * Under `stairwellFlee: "forbidden"`, a Stairwell the team met no challenge
   * on and could not Flee counts as a Flee here.
   */
  readonly fleeHand: "kept" | "discarded" | "discardedButBadStuff";

  /**
   * Rulebook, Outcome, Flee: "then put the room card on the bottom of the
   * Floor deck." A floor is seven cards and three are revealed a turn, so a
   * Fled room is back in front of the team within two turns.
   *
   * - `bottom`: today, as the rulebook says.
   * - `removed`: MACHINE-MADE proposal. A Fled `Room` is out of the floor: it
   *   goes back to the box (not the Rooms pile: it was not Cleared). A Fled
   *   `Stairwell` still goes to the bottom, or the floor could not be left,
   *   and a `Relentless` room still goes on top, as its keyword prints.
   */
  readonly fledRoom: "bottom" | "removed";

  /**
   * Rulebook, Play: "you can only pay for a card with other cards from your
   * own hand, and never with `Bad Stuff`."
   *
   * - `never`: today, as the rulebook says.
   * - `allowed`: MACHINE-MADE proposal. Bad Stuff may be discarded to pay for
   *   a card like any other card. (It goes to the discard pile and comes back
   *   round; only playing it Scraps it.)
   */
  readonly badStuffPays: "never" | "allowed";
}

/** Rulebook R46 as printed. A run with these rules is today's game, bit for bit. */
export const DEFAULT_RULES: RuleOptions = {
  roomsRevealed: 3,
  handSize: 5,
  dimHandSize: 4,
  levelUpReveal: 3,
  goodStuffReveal: 3,
  capLimit: 3,
  unstableExhaust: 2,
  heavyExhaust: 1,

  stairwell: "shuffled",
  stairwellChoice: "beforeReveal",
  stairwellAfterCleared: 0,
  stairwellRelentless: "setAside",
  stairwellFlee: "allowed",
  stairwellStand: "runLost",
  roofFlee: "forbidden",

  lastStand: "off",
  lastStandExhaust: "down",
  lastStandReturns: "playZone",
  lastStandExitCost: 2,

  down: "runLost",
  downShare: "skipped",

  badStuffPoolEmpty: "nothing",

  fleeHand: "kept",
  fledRoom: "bottom",
  badStuffPays: "never",
};

/** What each option may be: a lowest whole number, or the list of its values. */
export const RULE_VALUES: {
  readonly [K in keyof RuleOptions]: RuleOptions[K] extends number
    ? { readonly min: number }
    : readonly RuleOptions[K][];
} = {
  roomsRevealed: { min: 1 },
  handSize: { min: 1 },
  dimHandSize: { min: 1 },
  levelUpReveal: { min: 1 },
  goodStuffReveal: { min: 1 },
  capLimit: { min: 1 },
  unstableExhaust: { min: 0 },
  heavyExhaust: { min: 0 },

  stairwell: ["shuffled", "chosen"],
  stairwellChoice: ["beforeReveal", "afterReveal"],
  stairwellAfterCleared: { min: 0 },
  stairwellRelentless: ["setAside", "floorDeck"],
  stairwellFlee: ["allowed", "forbidden"],
  stairwellStand: ["runLost", "payFleeAndStay", "stay"],
  roofFlee: ["forbidden", "allowed"],

  lastStand: ["off", "deckAndDiscardEmpty", "deckEmpty"],
  lastStandExhaust: ["down", "asToday"],
  lastStandReturns: ["playZone", "handAndPlayZone"],
  lastStandExitCost: { min: 0 },

  down: ["runLost", "outForFloor"],
  downShare: ["skipped", "survivor"],

  badStuffPoolEmpty: ["nothing", "exhaust1", "reshuffleScrapped", "reshuffleThenExhaust1"],

  fleeHand: ["kept", "discarded", "discardedButBadStuff"],
  fledRoom: ["bottom", "removed"],
  badStuffPays: ["never", "allowed"],
};

export const RULE_KEYS = Object.keys(DEFAULT_RULES) as readonly (keyof RuleOptions)[];

/** Thrown for a rules object that names an option or a value that does not exist. */
export class UnknownRuleError extends Error {}

/**
 * The full rules for a run: `DEFAULT_RULES` with whatever `partial` names laid
 * over it. An unknown option or value is refused, so a run file recorded on a
 * later engine cannot replay here as a different game.
 */
export function resolveRules(partial: Partial<RuleOptions> = {}): RuleOptions {
  const known = new Set<string>(RULE_KEYS);
  const out: Record<string, unknown> = { ...DEFAULT_RULES };
  for (const [key, value] of Object.entries(partial)) {
    if (value === undefined) continue;
    if (!known.has(key)) throw new UnknownRuleError(`No rule option is named "${key}".`);
    const allowed = RULE_VALUES[key as keyof RuleOptions];
    const ok = Array.isArray(allowed)
      ? (allowed as readonly unknown[]).includes(value)
      : typeof value === "number" && Number.isInteger(value) && value >= (allowed as { min: number }).min;
    if (!ok) {
      const want = Array.isArray(allowed)
        ? (allowed as readonly string[]).join(" | ")
        : `a whole number, ${String((allowed as { min: number }).min)} or more`;
      throw new UnknownRuleError(`Rule option ${key} cannot be ${JSON.stringify(value)}: ${want}.`);
    }
    out[key] = value;
  }
  return out as unknown as RuleOptions;
}

/** The options that differ from `DEFAULT_RULES`: what a run file has to record. Empty for today's game. */
export function nonDefaultRules(rules: RuleOptions): Partial<RuleOptions> {
  const out: Record<string, unknown> = {};
  for (const key of RULE_KEYS) {
    if (rules[key] !== DEFAULT_RULES[key]) out[key] = rules[key];
  }
  return out as Partial<RuleOptions>;
}

export const isDefaultRules = (rules: RuleOptions): boolean =>
  RULE_KEYS.every((key) => rules[key] === DEFAULT_RULES[key]);
