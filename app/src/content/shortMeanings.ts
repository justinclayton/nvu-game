/* Shorter wordings for the keywords the rulebook explains at length, for the
 * hover, where the rulebook's own words would fill the screen.
 *
 * Each one is kept beside the rulebook text it sums up. It is used only while
 * the rulebook still says exactly that: change the entry there, and the game
 * shows the new entry in full until the short wording here is looked at again and
 * `sumsUp` is brought up to date. So a short wording can't outlive its rule. */

export interface ShortMeaning {
  /** What the hover shows. */
  readonly short: string;
  /** The rulebook text it was written from, marks and all. */
  readonly sumsUp: string;
}

/** By the keyword's name in the rulebook, without a colon. */
export const SHORT_MEANINGS: Readonly<Record<string, ShortMeaning>> = {
  "Level Up": {
    short:
      "Reveal the top **3** cards of your reward pool. You may gain **one** to your discard pile. If you do, you may first `Scrap` a card from your hand, discard pile, or play zone.",
    sumsUp:
      "When you Level Up, reveal the top **3** cards of your reward pool. You may choose **one** to gain. If you do, you may first choose **one** card from your hand, your discard pile, or your side of the play zone and `scrap` it. Then add the new card to your discard pile. Put any cards you did not choose on the bottom of your reward pool in any order.",
  },
  "Get Good Stuff": {
    short:
      "Reveal the top **3** cards of the Good Stuff pool. You may add **one** to your hand.",
    sumsUp:
      "When you Get Good Stuff, reveal the top **3** cards of the Good Stuff pool. You may choose one to add **directly to your hand**. Put the rest on the bottom of the Good Stuff pool in any order. When both players Get Good Stuff from the same outcome, both players reveal their 3 before either chooses, then both put their chosen card into their hand at the same time.",
  },
  "Exhaust X": {
    short:
      "Choose **X** cards to move to your Exhaust pile. Each can come from your hand, the top of your deck, or your discard pile.",
    sumsUp:
      "Move **X** cards from your hand, deck, or discard pile to your Exhaust pile. Choose each card: a card from your hand, the top card of your deck, or a card from your discard pile.",
  },
  "Exhaust X cards from your deck": {
    short:
      "Move the top **X** cards of your deck to your Exhaust pile.",
    sumsUp:
      "Move the top **X** cards of your deck to your Exhaust pile. If your deck is empty, see `Empty deck`. If your deck and your discard pile are both empty, choose the rest from your hand.",
  },
  "Peek X": {
    short:
      "Reveal the top **X** cards of any face-down pile. Put any of them on the bottom and the rest back on top, in any order.",
    sumsUp:
      "Reveal the top **X** cards of ANY face-down pile. Move any number of them to the bottom of that pile in any order, then put the rest back on top in any order. If there are fewer than X cards, look at as many as there are; you do not reshuffle the discard pile when you Peek.",
  },
  "may Scrap a card from your hand or discard pile": {
    short:
      "You may choose **one** card from your hand or discard pile and `Scrap` it.",
    sumsUp:
      "Choose **one** card from your hand or your discard pile and `Scrap` it, or choose none. When an outcome says *the other* player, it means the player who did not take the outcome's previous line.",
  },
  Holding: {
    short:
      "Works while this card is in your hand.",
    sumsUp:
      "a passive effect that applies while the card is in your hand. If the card is played or discarded, the effect no longer applies.",
  },
  Ambush: {
    short:
      "When this room is revealed, you must enter it. If more than one has `Ambush`, choose one of them.",
    sumsUp:
      "When this room is revealed, you must enter it. Put the other revealed rooms on the bottom of the Floor deck in any order you choose. If more than one revealed room has `Ambush`, choose **one** of them to enter.",
  },
  Unstable: {
    short:
      "At Outcome, if you did not meet a Scramble-only challenge, each player Exhausts 2.",
    sumsUp:
      "At Outcome, if you did not meet a challenge that asks for Scramble only, each player Exhausts 2 (see `Exhaust X`).",
  },
};
