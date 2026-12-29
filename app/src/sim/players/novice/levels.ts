/* The skill dial: what makes one pair at the table play better than another.
 *
 * Every number here is a limit on thinking, not a rule of the game. A level
 * is a named setting of all of them; `novice` is the default.
 */

export interface NoviceParams {
  /** How many ways of playing the hand the pair talks through before committing. */
  readonly lines: number;
  /** How many cards the pair will try, backing up from a dead end, while working one line out. */
  readonly effort: number;
  /** Misjudging which card helps most, in stat points (standard deviation). */
  readonly cardNoise: number;
  /** Misjudging how a whole line comes out, in the same points the score is in. */
  readonly evalNoise: number;
  /** 0 pays with whatever is nearest; 1 pays with the cards that help least and values a card kept. */
  readonly payCare: number;
  /** 0 picks a reward by how well it fits the deck; 1 by how big it looks. */
  readonly rewardGreed: number;
  /** Misjudging a reward card, in points. */
  readonly rewardNoise: number;
  /** How often a Level Up's free Scrap of a starter is used. */
  readonly scrapSense: number;
  /**
   * Seeing that a Flee with nothing played leaves the same hand for the next room: 0 holds the
   * cards, 1 spends a hand that fell short so that fresh cards come.
   */
  readonly cycleSense: number;
  /** How much heavier a lost card weighs as the deck gets thin: 0 never notices, 1 counts stamina. */
  readonly staminaCare: number;
  /** Misjudging what the team can make when picking a room, as a share of the true figure. */
  readonly roomNoise: number;
  /** How much a room's reward pulls against the chance of not clearing it: 0 safe, 1 flashy. */
  readonly roomGreed: number;
  /** How far past "we can probably make it" the pair wants to be before taking the Stairwell. */
  readonly stairsCaution: number;
}

export const LEVELS = {
  /** The first run: one idea per hand, numbers misread, the flashy card taken. */
  "first-game": {
    lines: 2,
    effort: 5,
    cardNoise: 1.6,
    evalNoise: 3.0,
    payCare: 0.1,
    rewardGreed: 0.9,
    rewardNoise: 2.0,
    scrapSense: 0.4,
    cycleSense: 0.0,
    staminaCare: 0.0,
    roomNoise: 0.35,
    roomGreed: 0.8,
    stairsCaution: -0.1,
  },
  /** A pair in their first few runs: knows the rules, plays the turn in front of them. */
  novice: {
    lines: 4,
    effort: 8,
    cardNoise: 0.9,
    evalNoise: 1.5,
    payCare: 0.4,
    rewardGreed: 0.6,
    rewardNoise: 1.2,
    scrapSense: 0.7,
    cycleSense: 0.0,
    staminaCare: 0.3,
    roomNoise: 0.22,
    roomGreed: 0.5,
    stairsCaution: 0.0,
  },
  /** A pair who has played a dozen runs: finds most fits, still plays turn by turn. */
  regular: {
    lines: 6,
    effort: 24,
    cardNoise: 0.5,
    evalNoise: 0.7,
    payCare: 0.8,
    rewardGreed: 0.3,
    rewardNoise: 0.6,
    scrapSense: 0.95,
    cycleSense: 0.2,
    staminaCare: 0.7,
    roomNoise: 0.12,
    roomGreed: 0.3,
    stairsCaution: 0.1,
  },
  /** A careful reader who works every hand out: the recorded agent playtesters' manner. */
  careful: {
    lines: 8,
    effort: 120,
    cardNoise: 0.3,
    evalNoise: 0.25,
    payCare: 1.0,
    rewardGreed: 0.15,
    rewardNoise: 0.3,
    scrapSense: 1.0,
    cycleSense: 0.6,
    staminaCare: 1.0,
    roomNoise: 0.06,
    roomGreed: 0.2,
    stairsCaution: 0.15,
  },
} as const satisfies Record<string, NoviceParams>;

export type NoviceLevel = keyof typeof LEVELS;

export const DEFAULT_LEVEL: NoviceLevel = "novice";

export const LEVEL_NAMES = Object.keys(LEVELS) as readonly NoviceLevel[];

export const isLevel = (name: string): name is NoviceLevel => name in LEVELS;
