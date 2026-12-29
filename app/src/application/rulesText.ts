/* What a rule set changes, as sentences a player at the table can follow.
 *
 * A playtester has rulebook.md and this text and nothing else, so every rule
 * option that is not the rulebook's is written here as the rule it makes, with
 * the rulebook section it replaces, and every card override as before -> after.
 * An option that is only read under another one (the point of the turn a
 * chosen Stairwell is gone to, say) is written out under it even at its
 * default, because the rulebook says nothing about it either way.
 *
 * Pure. `bin/nvu rules`, the web table's panel and the lab page print the
 * same sentences from here. Nothing in this file is a ruling: every rule set
 * is a proposal until the designer rules on it.
 */

import { DEFAULT_RULES, resolveRules, type RuleOptions } from "@domain/rules";

/** One card override of a rule set, as the lab's loader records it. */
export interface OverrideLine {
  readonly op: string;
  readonly target: string;
  readonly source: string;
  readonly why: string | null;
  /** "<what>: <before> -> <after>", one per change. */
  readonly changes: readonly string[];
}

/** What the text is written from: a rule set as resolved, or as bundled with the web table. */
export interface RuleSetFacts {
  readonly id: string;
  readonly title: string;
  readonly hash: string;
  readonly base: { readonly rules: string; readonly cards: string };
  /** The rule options the set names; an option left out is the rulebook's. */
  readonly rules: Readonly<Record<string, unknown>>;
  readonly overrides: readonly OverrideLine[];
}

/** One changed rule: where the rulebook says otherwise, and the rule a player follows instead. */
export interface RuleDifference {
  /** The rulebook section the sentence replaces or adds to. */
  readonly where: string;
  readonly text: string;
}

export interface RuleSetDifferences {
  readonly rules: readonly RuleDifference[];
  readonly cards: readonly OverrideLine[];
}

export const PROPOSED_MARK = "PROPOSED — not a ruling";

const cardsWord = (n: number): string => (n === 1 ? "1 card" : `${String(n)} cards`);

/** The numbers the rulebook prints, each as its own sentence when changed. */
function numberDifferences(r: RuleOptions): RuleDifference[] {
  const d = DEFAULT_RULES;
  const out: RuleDifference[] = [];
  const was = (n: number) => `(the rulebook says ${String(n)})`;
  if (r.roomsRevealed !== d.roomsRevealed) {
    out.push({
      where: "Start of Turn, step 2",
      text: `Turn the top ${String(r.roomsRevealed)} cards of the Floor deck face up ${was(d.roomsRevealed)}. If fewer remain, turn up all of them.`,
    });
  }
  if (r.handSize !== d.handSize) {
    out.push({
      where: "Start of Turn, step 5",
      text: `Each player draws until they hold ${String(r.handSize)} ${was(d.handSize)}.`,
    });
  }
  if (r.dimHandSize !== d.dimHandSize) {
    out.push({
      where: "Room keywords, Dim",
      text: `In a \`Dim\` room, draw until you hold ${String(r.dimHandSize)} ${was(d.dimHandSize)}.`,
    });
  }
  if (r.levelUpReveal !== d.levelUpReveal) {
    out.push({
      where: "Leveling Up",
      text: `A Level Up reveals the top ${String(r.levelUpReveal)} cards of your reward pool ${was(d.levelUpReveal)}.`,
    });
  }
  if (r.goodStuffReveal !== d.goodStuffReveal) {
    out.push({
      where: "Getting Good Stuff",
      text: `Get Good Stuff reveals the top ${String(r.goodStuffReveal)} cards of the Good Stuff pool ${was(d.goodStuffReveal)}.`,
    });
  }
  if (r.capLimit !== d.capLimit) {
    out.push({
      where: "Room keywords, Cap",
      text: `In a \`Cap\` room, at most ${String(r.capLimit)} cards may be in the play zone, both sides together ${was(d.capLimit)}.`,
    });
  }
  if (r.unstableExhaust !== d.unstableExhaust) {
    out.push({
      where: "Room keywords, Unstable",
      text: `In an \`Unstable\` room, if you did not meet a challenge that asks for Scramble only, each player Exhausts ${String(r.unstableExhaust)} ${was(d.unstableExhaust)}.`,
    });
  }
  if (r.heavyExhaust !== d.heavyExhaust) {
    out.push({
      where: "Room keywords, Heavy",
      text: `In a \`Heavy\` room, whenever you play a card, Exhaust ${cardsWord(r.heavyExhaust)} from your deck ${was(d.heavyExhaust)}.`,
    });
  }
  return out;
}

function stairwellDifferences(r: RuleOptions): RuleDifference[] {
  const out: RuleDifference[] = [];
  if (r.stairwell === "chosen") {
    out.push({
      where: "Setup, Floor deck",
      text: "A floor's Stairwell is not shuffled into its Floor deck. When the floor is built, set the Stairwell aside, face up, where both players can read it. Shuffle only the Rooms.",
    });
    out.push(
      r.stairwellChoice === "beforeReveal"
        ? {
            where: "Start of Turn, step 2",
            text: "Before revealing rooms, the team may go to the set-aside Stairwell instead. It becomes the Active Room, and no rooms are revealed this turn. If you reveal rooms, you must enter one of them this turn.",
          }
        : {
            where: "Start of Turn, step 3",
            text: "Reveal the rooms as usual. The team may then enter one of them, or go to the set-aside Stairwell instead. If you go to the Stairwell, every revealed room goes to the bottom of the Floor deck. If an `Ambush` room is revealed, you must enter it and may not go to the Stairwell this turn.",
          },
    );
    out.push({
      where: "Start of Turn",
      text:
        r.stairwellAfterCleared === 0
          ? "You may go to the Stairwell on any turn, a floor's first turn included."
          : `You may not go to the Stairwell until you have Cleared ${r.stairwellAfterCleared === 1 ? "1 room" : `${String(r.stairwellAfterCleared)} rooms`} of the floor you are on.`,
    });
    out.push({
      where: "Start of Turn",
      text: "If the Floor deck is empty, the Stairwell is all that is left and you must go to it. The Roof is its Stairwell alone, so every turn on the Roof is fought against it.",
    });
    out.push({
      where: "Outcome, Flee",
      text: "A Fled Stairwell is set aside again, face up, instead of going to the bottom of the Floor deck.",
    });
    out.push(
      r.stairwellRelentless === "setAside"
        ? {
            where: "Room keywords, Relentless",
            text: "A Fled `Relentless` Stairwell is set aside again like any other Stairwell. It does not go on top of the Floor deck.",
          }
        : {
            where: "Room keywords, Relentless",
            text: "A Fled `Relentless` Stairwell goes on top of the Floor deck, as printed. From then on it is revealed and entered like any room.",
          },
    );
  }
  if (r.stairwellFlee === "forbidden") {
    out.push({
      where: "Outcome, Flee",
      text:
        r.roofFlee === "forbidden"
          ? "You cannot Flee a Stairwell. This includes the Stairwell on the Roof."
          : "You cannot Flee a Stairwell on floors 1 to 5. The Stairwell on the Roof may be Fled as the rulebook says.",
    });
    const stand: Record<RuleOptions["stairwellStand"], string> = {
      runLost: "If you meet no challenge on a Stairwell you cannot Flee, the run is lost.",
      payFleeAndStay:
        "If you meet no challenge on a Stairwell you cannot Flee, resolve its `Flee:` line as the price, and the Stairwell stays the Active Room. Cleanup happens as usual. Next turn no rooms are revealed: you draw and play against the same Stairwell. You do not enter it again, so a keyword that says \"when you enter this room\" does not happen again.",
      stay: "If you meet no challenge on a Stairwell you cannot Flee, nothing is resolved (its `Flee:` line is not), and the Stairwell stays the Active Room. Cleanup happens as usual. Next turn no rooms are revealed: you draw and play against the same Stairwell. You do not enter it again, so a keyword that says \"when you enter this room\" does not happen again.",
    };
    out.push({ where: "Outcome, Flee", text: stand[r.stairwellStand] });
  }
  return out;
}

function lastStandDifferences(r: RuleOptions): RuleDifference[] {
  if (r.lastStand === "off") return [];
  const out: RuleDifference[] = [];
  out.push({
    where: "Winning and losing (new: last stand)",
    text:
      r.lastStand === "deckAndDiscardEmpty"
        ? "A character whose deck and discard pile are both empty is in last stand. It lasts for as long as both are empty."
        : "A character whose deck is empty is in last stand, whatever their discard pile holds. It ends when a draw shuffles their discard pile into a new deck.",
  });
  out.push({
    where: "Play",
    text: "A character in last stand plays every card in their hand at no cost. Their partner pays costs as usual.",
  });
  out.push({
    where: "Keywords, Exhaust",
    text:
      r.lastStandExhaust === "down"
        ? `If a character in last stand would Exhaust a card, they go Down instead, whether or not they hold cards.${r.lastStand === "deckEmpty" ? " Their discard pile is not shuffled into a new deck to save them." : ""}`
        : "A character in last stand Exhausts as the rulebook says: from hand, or from the discard pile or a deck made by reshuffling it. They go Down only when they have no cards left.",
  });
  out.push({
    where: "Outcome, Flee",
    text: "If the team Flees a room while a character is in last stand, that character goes Down. A Stairwell that stays the Active Room because it cannot be Fled is not a Flee.",
  });
  const back =
    r.lastStandReturns === "playZone"
      ? "the cards on their side of the play zone"
      : "the cards in their hand and on their side of the play zone";
  const cost =
    r.lastStandExitCost === 0
      ? `At Cleanup they shuffle ${back} into their deck.`
      : `At Cleanup they choose ${cardsWord(r.lastStandExitCost)} from ${back} to Exhaust (all of them, if there are no more than that), and shuffle the rest into their deck.`;
  out.push({
    where: "Cleanup",
    text: `If the room is Cleared, a character in last stand survives. ${cost}${r.lastStandReturns === "playZone" ? " Their hand stays in hand." : ""}`,
  });
  return out;
}

function downDifferences(r: RuleOptions): RuleDifference[] {
  if (r.down !== "outForFloor") return [];
  return [
    {
      where: "Winning and losing",
      text: "One character going Down does not lose the game. A Down character is out for the rest of the floor: they discard their hand, and from then on draw nothing, play nothing, pay nothing, and take no outcomes. Nothing brings them back before the team ascends.",
    },
    {
      where: "Winning and losing",
      text: "The game is lost if both characters are Down at the start of a turn. If the Stairwell is Cleared on the turn the second character goes Down, the team ascends and the game goes on.",
    },
    {
      where: "Outcome",
      text:
        r.downShare === "skipped"
          ? "While one character is Down, an outcome, `Flee:` line or room keyword printed for each player happens once, to the standing character; the Down character's share is skipped. One printed for one player, of your choice or by who played least, lands on the standing character. Rewards printed for the Down character are not gained."
          : "While one character is Down, a punishment printed for each player (an Exhaust, a discard, Bad Stuff, including from a room keyword) lands on the standing character twice: their own share and the Down character's. One printed for one player, of your choice or by who played least, lands on the standing character. Rewards are not doubled, and rewards printed for the Down character are not gained.",
    },
    {
      where: "Ascending, step 1",
      text: "Ascending heals both characters: a Down character stands up again and shuffles all their cards into their deck with their partner.",
    },
  ];
}

function badStuffDifferences(r: RuleOptions): RuleDifference[] {
  const where = "Stuff cards";
  switch (r.badStuffPoolEmpty) {
    case "nothing":
      return [];
    case "exhaust1":
      return [
        {
          where,
          text: "If the Bad Stuff pool is empty when you would get Bad Stuff, you Exhaust 1 instead, for each Bad Stuff the pool cannot give (see `Exhaust X`). The rulebook's \"you gain nothing\" still applies to Good Stuff.",
        },
      ];
    case "reshuffleScrapped":
      return [
        {
          where,
          text: "If the Bad Stuff pool is empty when you would get Bad Stuff, first shuffle every Bad Stuff card in the Scrapyard to make a new Bad Stuff pool. If there is none there either, you gain nothing.",
        },
      ];
    case "reshuffleThenExhaust1":
      return [
        {
          where,
          text: "If the Bad Stuff pool is empty when you would get Bad Stuff, first shuffle every Bad Stuff card in the Scrapyard to make a new Bad Stuff pool. For each Bad Stuff the pool still cannot give, you Exhaust 1 instead (see `Exhaust X`).",
        },
      ];
  }
}

/** The Flee chain switches (rules.ts): every one a machine-made proposal. */
function fleeDifferences(r: RuleOptions): RuleDifference[] {
  const out: RuleDifference[] = [];
  if (r.badStuffPays === "allowed") {
    out.push({
      where: "Play",
      text: "Bad Stuff may be discarded to pay for a card, like any other card in your hand (the rulebook says never with Bad Stuff). It goes to your discard pile; only playing it Scraps it.",
    });
  }
  if (r.fleeHand !== "kept") {
    out.push({
      where: "Outcome, Flee",
      text:
        r.fleeHand === "discarded"
          ? "When you Flee, discard your hand: at Cleanup of a turn that ended in a Flee, after any card's own Cleanup effect, each player moves every card in their hand to their discard pile, Bad Stuff included. (The rulebook has unspent cards stay in your hand; they still do after a Clear.)"
          : "When you Flee, discard your hand, except Bad Stuff: at Cleanup of a turn that ended in a Flee, after any card's own Cleanup effect, each player moves every card in their hand that is not Bad Stuff to their discard pile. (The rulebook has unspent cards stay in your hand; they still do after a Clear.)",
    });
  }
  if (r.fledRoom === "removed") {
    out.push({
      where: "Outcome, Flee",
      text: "A `Room` you Flee leaves the floor: put it back in the box, not on the bottom of the Floor deck and not on the Rooms pile. A `Stairwell` you Flee still goes to the bottom of the Floor deck, and a `Relentless` room still goes on top.",
    });
  }
  return out;
}

/** False for a line that restates a number an override left as it was ("oomph: 8 -> 8"). */
function isChange(line: string): boolean {
  const m = /^(?:[^:]+: )?(.+) -> (.+)$/.exec(line);
  return !m || m[1] !== m[2];
}

/**
 * Everything a rule set changes from the rulebook, in the order a turn meets
 * it. An option or value this build does not know throws `UnknownRuleError`
 * (domain/rules.ts): a rule nobody can state is not printed as nothing.
 */
export function ruleSetDifferences(facts: Pick<RuleSetFacts, "rules" | "overrides">): RuleSetDifferences {
  const r = resolveRules(facts.rules as Partial<RuleOptions>);
  return {
    rules: [
      ...numberDifferences(r),
      ...stairwellDifferences(r),
      ...lastStandDifferences(r),
      ...downDifferences(r),
      ...badStuffDifferences(r),
      ...fleeDifferences(r),
    ],
    cards: facts.overrides.map((o) => ({ ...o, changes: o.changes.filter(isChange) })),
  };
}

/** `bin/nvu rules --ruleset <id>`, line by line. */
export function ruleSetText(facts: RuleSetFacts): readonly string[] {
  const { rules, cards } = ruleSetDifferences(facts);
  const lines: string[] = [
    PROPOSED_MARK,
    `Rule set ${facts.id}: ${facts.title}`,
    `Read against rulebook.md ${facts.base.rules} and cards.yaml ${facts.base.cards}. Rule set hash ${facts.hash}.`,
    "Everything not listed here is played exactly as the rulebook and the card list say.",
    "",
  ];
  if (rules.length === 0) {
    lines.push("RULES: no change. Every rule is the rulebook's.");
  } else {
    lines.push(`RULES: ${String(rules.length)} ${rules.length === 1 ? "difference" : "differences"} from the rulebook.`);
    rules.forEach((d, i) => {
      lines.push(`  ${String(i + 1)}. [${d.where}] ${d.text}`);
    });
  }
  lines.push("");
  if (cards.length === 0) {
    lines.push("CARDS: no change. Every card is as cards.yaml prints it.");
  } else {
    lines.push(
      `CARDS: ${String(cards.length)} ${cards.length === 1 ? "change" : "changes"} from cards.yaml, as before -> after. \`bin/nvu card "<name>" --ruleset ${facts.id}\` prints a card as this rule set has it.`,
    );
    cards.forEach((c, i) => {
      const what = OP_WORDS[c.op] ?? c.op;
      const [first, ...rest] = c.changes;
      const head = `  ${String(i + 1)}. ${c.target} (${what}; source ${c.source})`;
      if (first === undefined) {
        lines.push(`${head}: nothing printed on the card changes.`);
      } else if (rest.length === 0) {
        lines.push(`${head}: ${first}`);
      } else {
        lines.push(`${head}:`);
        for (const change of c.changes) lines.push(`       ${change}`);
      }
    });
  }
  return lines;
}

const OP_WORDS: Readonly<Record<string, string>> = {
  set: "printed numbers",
  threshold: "one threshold",
  add_threshold: "a threshold added",
  remove_threshold: "a threshold removed",
  flee: "the Flee line",
  scale_thresholds: "thresholds scaled",
  remove: "removed from the card list",
  add: "added to the card list",
};
