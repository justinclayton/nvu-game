/* The designer's written feel targets, the bands the meter holds them to, and
 * the questions those bands raise.
 *
 * A band marked `source: "designer"` is a number the designer wrote. Every
 * other band is `source: "proposed"`: a pass mark the meter suggests so a
 * report can be read at a glance, never a ruling. Each proposed band names the
 * lettered question in `OPEN_QUESTIONS` that asks the designer for the number.
 */

export interface Band {
  readonly min?: number;
  readonly max?: number;
  readonly source: "designer" | "proposed";
  /** The letter in `OPEN_QUESTIONS` that asks for this number. */
  readonly question?: string;
}

export interface FeelLine {
  readonly id: "overYourHead" | "bothAct" | "fleeChain" | "shape";
  readonly title: string;
  /** The designer's words, verbatim. */
  readonly quote: string;
  readonly source: string;
}

export const FEEL_LINES: readonly FeelLine[] = [
  {
    id: "overYourHead",
    title: "In over your head",
    quote: "The intended feeling is *in over your head, reacting to what's in front of you, with little time for deep strategy.*",
    // The same pillar, in the third person, heads archived ticket 06
    // (`design/old/initial-design-archive/issues/06-source-of-frantic-pressure.md`):
    // players are "in over their head and reacting to what's in front of them,
    // with little time for deep strategy." A GitHub issue search for the phrase
    // finds nothing; the archive is the only place it is written.
    source: "design/old/initial-design-archive/map.md, Notes, Domain",
  },
  {
    id: "bothAct",
    title: "Both players act",
    quote:
      "To succeed, **Red and Gray must work together**. Each have their own strengths, and only through communication and teamwork will you be able to avoid doom.",
    source: "rulebook.md (R46), Intro",
  },
  {
    id: "fleeChain",
    title: "A Flee is a scramble, not a chain",
    // The designer has not written this as a target. It is the job's own
    // wording, resting on playtests 13 and 14 ("Question for the designer: is
    // Flee meant to be recoverable?", "A Flee makes the next Flee more likely.")
    // and on the greedy bot's 87.6% / 34.4% baseline.
    quote: "A Flee is a scramble, not the start of a chain of Flees.",
    source: "the rules-lab brief; playtests 13 and 14, What the run showed",
  },
  {
    id: "shape",
    title: "The shape of the run",
    quote:
      "the shape of the run is the main target: how many rooms get cleared vs. fled on each floor, and how many live cards you have. The bot's win rate is a sanity check.",
    source: "issue #98, Rulings, round 1 (justinclayton), tagged [you]",
  },
];

/** The numbers the measures are cut at. None of them is the designer's. */
export const FEEL_SETTINGS = {
  /** A Clear is close when its surplus over the threshold is at most this. */
  closeClear: 1,
  /** A Flee is a near miss when its shortfall is at most this and a card was played. */
  closeFlee: 2,
  /** A character is near zero at this many live cards or fewer: one hand's worth. */
  lowLive: 5,
  /** This many Flees in a row that cost nothing is a stall. */
  stallStreak: 3,
} as const;

export const BANDS = {
  /** "Most turns", read literally: more than half. */
  bothActShare: { min: 0.5, source: "proposed", question: "A" },
  /** After a Flee the next turn should Flee about as often as after a Clear. */
  fleeLift: { max: 0.15, source: "proposed", question: "B" },
  pFleeAfterFlee: { max: 0.5, source: "proposed", question: "B" },
  /** A third of turns decided by a point or two. */
  closeShare: { min: 1 / 3, source: "proposed", question: "C" },
  /** In the tightest five turns of a run, three are a scramble. */
  stretchedWindow: { min: 0.6, source: "proposed", question: "I" },
  /** Flees happen, and are the minority. */
  fleeShare: { min: 0.1, max: 0.35, source: "proposed", question: "D" },
  /** About seven things to weigh at once. */
  optionsPerDecision: { max: 7, source: "proposed", question: "E" },
  /** Turns that nothing could have changed, or that cost nothing. */
  degenerateShare: { max: 0.05, source: "proposed", question: "G" },
  stallTurns: { max: 0, source: "proposed", question: "G" },
} as const satisfies Record<string, Band>;

export interface OpenQuestion {
  readonly letter: string;
  readonly about: string;
  readonly question: string;
  readonly options: readonly string[];
}

export const OPEN_QUESTIONS: readonly OpenQuestion[] = [
  {
    letter: "A",
    about: "bothAct",
    question:
      "On what share of turns should both Red and Gray play at least one card for the game to feel like teamwork? The rulebook says only \"through communication and teamwork\".",
    options: [
      "A1. More than half of turns (the literal reading of \"most\"; the meter's proposed pass mark).",
      "A2. Two turns in three.",
      "A3. Three turns in four.",
      "A4. No share: what matters is that neither player sits idle two turns running (the meter reports that too).",
    ],
  },
  {
    letter: "B",
    about: "fleeChain",
    question:
      "How much more likely may a Flee be right after a Flee than right after a Clear? Under the greedy bot today it is about 88% against 34%.",
    options: [
      "B1. No more than 15 points more likely, and under 50% outright (proposed).",
      "B2. No more likely at all: a Flee must leave the next turn as winnable as any other.",
      "B3. Some chaining is the point (a Flee should hurt): up to 30 points more likely.",
    ],
  },
  {
    letter: "C",
    about: "overYourHead",
    question:
      "What share of turns should be close, meaning Cleared with at most 1 point to spare or Fled within 2 points after trying?",
    options: [
      "C1. At least a third of turns (proposed).",
      "C2. At least half of turns.",
      "C3. No share for the whole run: at least half of turns from floor 3 on, none asked of floors 1 and 2.",
    ],
  },
  {
    letter: "I",
    about: "overYourHead",
    question:
      "The playtest notes call a run a scramble when its hardest stretch was tight, not when a share of all its turns was. In a run's tightest five turns in a row, how many should be close turns the team spent most of its hand on?",
    options: [
      "I1. Three of the five (proposed).",
      "I2. Four of the five.",
      "I3. Hold the whole run to a share instead (question C) and report the window only.",
    ],
  },
  {
    letter: "D",
    about: "shape",
    question:
      "Issue #98 makes Cleared against Fled on each floor, and live cards, the main target but gives no numbers. What should a floor look like?",
    options: [
      "D1. One Flee in ten to one in three on every floor, and nobody at 5 live cards or fewer (proposed).",
      "D2. A ramp: no Flees expected on floor 1, rising to about one in three on floor 5 and the Roof.",
      "D3. Give the per-floor numbers you want (Cleared, Fled, live cards for each character) and the meter will hold runs to them.",
    ],
  },
  {
    letter: "E",
    about: "overYourHead",
    question:
      "\"Little time for deep strategy\" is measured as the number of different things on offer at each real decision (payments and orderings folded together). How many is too many?",
    options: [
      "E1. Seven on average (proposed).",
      "E2. Five on average.",
      "E3. Do not hold the game to this number; report it only.",
    ],
  },
  {
    letter: "F",
    about: "pace",
    question:
      "How long should a run be? The meter counts turns per run and per floor; it cannot count minutes without a minutes-per-turn figure from a table.",
    options: [
      "F1. Give a target in turns per run.",
      "F2. Give a target in minutes and a minutes-per-turn figure from your own table.",
      "F3. No target: report turns only.",
    ],
  },
  {
    letter: "G",
    about: "stalls",
    question:
      "Which of these count as broken rather than as texture: a turn where nobody plays a card; a Flee missed by 3 points or more; a Flee that costs nothing; three free Flees in a row?",
    options: [
      "G1. All four, and together they should be under 5% of turns with no run of three free Flees (proposed).",
      "G2. Only the free Flees: a hopeless room now and then is texture.",
      "G3. None is broken on its own; only report them.",
    ],
  },
  {
    letter: "H",
    about: "stamina",
    question:
      "How much of a run should a character spend at 5 live cards or fewer? \"In over your head\" suggests some; the #98 ruling asks for live cards without a number.",
    options: [
      "H1. Some but not much: between 5% and 25% of turns.",
      "H2. None before the last two floors.",
      "H3. No target: report it only (what the meter does today).",
    ],
  },
];
