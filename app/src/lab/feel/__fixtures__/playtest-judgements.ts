/* What the recorded playtest notes say about how each run FELT, written down
 * from the notes' prose before the feel meter was run on any of them.
 *
 * Source: `design/playtests/NN-*.md`, the sections "How the run went", "What
 * the run showed" and "Design questions" only (not the transcripts). Only
 * playtests 01 to 14 were read; 15 to 20 are held back for a blind test.
 *
 * Every judgement is an ORDINAL grade, comparable across runs on one line and
 * nothing more: 0 is "none of it", a higher number is "more of it". The grades
 * are this file's author's reading of the prose, and the quotes are there so a
 * reader can disagree with a grade. Where the prose says nothing on a line the
 * grade is `null` and the run is left out of that line's ranking.
 *
 * Runs with no run file (01, 02, 06) cannot be replayed, so they are listed
 * for completeness with `replayable: false` and are never ranked.
 */

export interface Judgement {
  /** Ordinal grade, or null where the note is silent. */
  readonly grade: number | null;
  /** Verbatim from the note. */
  readonly quotes: readonly string[];
}

export interface PlaytestJudgement {
  readonly id: string;
  readonly note: string;
  readonly replayable: boolean;
  /**
   * A chain of Flees: 0 none or a lone Flee, 1 short and recovered from,
   * 2 a run of Flees that ended the run, 3 the note itself calls it a loop or
   * says one Flee led to the next.
   */
  readonly fleeSpiral: Judgement;
  /**
   * Turns on which nothing either player could do would change the result
   * (a room "unreachable" or "out of reach" on the hands dealt), as a share
   * of the run: 0 none, 1 a couple in a long run, 2 a run-ending handful,
   * 3 about a third of the run, 4 half the run or more.
   */
  readonly deadTurns: Judgement;
  /**
   * Teamwork: 0 one character could not take part, 1 most rooms fell to one
   * hand alone, 2 mixed, 3 the note says the two played as a team.
   */
  readonly bothAct: Judgement;
  /**
   * The good scramble (close turns: exact fits, misses by a point or two,
   * a puzzle that was "fair"): 0 none, 1 a few moments, 2 a real stretch of
   * it, 3 the note's headline.
   */
  readonly scramble: Judgement;
  /**
   * The shape of the run against the #98 ruling: 0 no pressure at all, or a
   * cliff that ends the run in its first floors; 1 one-sided (trivial, then a
   * wall); 2 friction that built and was survivable; 3 danger arrived late and
   * the run was decided there.
   */
  readonly shape: Judgement;
}

const silent: Judgement = { grade: null, quotes: [] };

export const PLAYTEST_JUDGEMENTS: readonly PlaytestJudgement[] = [
  {
    id: "01",
    note: "01-first-playtest.md",
    replayable: false,
    fleeSpiral: silent,
    deadTurns: { grade: null, quotes: ["A lot of times we have an empty hand."] },
    bothAct: silent,
    scramble: silent,
    shape: silent,
  },
  {
    id: "02",
    note: "02-first-web-app-run.md",
    replayable: false,
    fleeSpiral: silent,
    deadTurns: {
      grade: null,
      quotes: [
        "The run was already unwinnable by turn 4.",
        "with no play available that would have changed it.",
      ],
    },
    bothAct: { grade: null, quotes: ["with Red Down and Gray holding no Oomph at all."] },
    scramble: silent,
    shape: { grade: null, quotes: ["Together they make floor 1 losable before the Enemy room is ever turned over"] },
  },
  {
    id: "03",
    note: "03-first-agent-cli-run.md",
    replayable: true,
    fleeSpiral: { grade: 0, quotes: ["It was never close to a loss after floor 1."] },
    deadTurns: { grade: 0, quotes: ["This run cleared seven floors without ever being in danger"] },
    bothAct: {
      grade: 1,
      quotes: [
        "Gray sat out the whole Draw phase on purpose.",
        "Red cleared it alone in one play. Floor 7 fell the same way.",
        "a Stuff room could be cleared for the price of one Gray card, forever.",
      ],
    },
    scramble: {
      grade: 0,
      quotes: [
        "From floor 6 the run stopped being a game.",
        "the only question each turn was which card to spend.",
      ],
    },
    shape: { grade: 0, quotes: ["Nothing drains stamina.", "Both decks were bigger at floor 8 than at setup."] },
  },
  {
    id: "04",
    note: "04-first-run-on-rules-0.2.md",
    replayable: true,
    fleeSpiral: { grade: 0, quotes: ["The run never came close to a loss."] },
    deadTurns: { grade: 0, quotes: ["nothing came close to threatening either character in 25 turns"] },
    bothAct: {
      grade: 1,
      quotes: [
        "Gray alone reached Scramble 6 [...] while Red held a full hand of Charge In and never spent a card.",
        "Riot Shield [...] carried most rooms for one card a turn",
      ],
    },
    scramble: { grade: 0, quotes: ["both comfortably short of Down, neither ever near it."] },
    shape: {
      grade: 0,
      quotes: ["Exhaust triggers on room thresholds ate into both decks steadily rather than dramatically."],
    },
  },
  {
    id: "05",
    note: "05-proposed-card-list.md",
    replayable: true,
    fleeSpiral: { grade: 0, quotes: ["Every room fell on its first try and no room was Fled all run."] },
    deadTurns: { grade: 0, quotes: ["Every room fell on its first try and nothing was Fled in twenty-one turns."] },
    bothAct: {
      grade: 2,
      quotes: [
        "Gears & Glitch and The Iron Sentinel asking for exactly the split the two decks were built to make, In Step turning Red's plays into Gray's Scramble",
        "The Drone fell on turn 7 to Gray alone",
      ],
    },
    scramble: { grade: 1, quotes: ["The dual-stat lines were the best moments of the run"] },
    shape: {
      grade: 1,
      quotes: [
        "floors were one to two turns long, the Stairwell was met on turn 2",
        "Floor 8 opened on The Iron Sentinel. [...] the run was lost before a card was played.",
      ],
    },
  },
  {
    id: "06",
    note: "06-stuff-stays.md",
    replayable: false,
    fleeSpiral: {
      grade: null,
      quotes: ["Fifteen of Red's twenty-six Exhausts came from four Flees in turns 19 to 24, and that is the whole story of the defeat"],
    },
    deadTurns: { grade: null, quotes: ["The opening hands could not reach either line, so the turn was a forced Flee"] },
    bothAct: silent,
    scramble: { grade: null, quotes: ["Floor 5 was six cards and the run's best stretch: six rooms in six turns, every one cleared."] },
    shape: { grade: null, quotes: ["Band 3 is a wall at these numbers.", "One room in five was cleared."] },
  },
  {
    id: "07",
    note: "07-full-floors.md",
    replayable: true,
    fleeSpiral: {
      grade: 1,
      quotes: [
        "leaving the room one Scramble short and forcing a Flee (note 1). The same room came back next turn under Sluggish's Holding tax, still one short (note 2), and only cleared on its third visit",
        "was Fled once, under Panic, before a rebuilt hand cleared it at Oomph 10.",
      ],
    },
    deadTurns: {
      grade: 0,
      quotes: ["it never produced a forced Flee from an unreachable line the way playtest 6's late floors did."],
    },
    bothAct: {
      grade: 1,
      quotes: [
        "Security Turnstile and Flooded Ventilation Shaft each fell in one turn to a single cheap Gray card",
        "there is nothing to decide beyond which cheap card to spend.",
      ],
    },
    scramble: {
      grade: 1,
      quotes: ["Floor 4 built at seven rooms and took until turn 14, the first floor with real friction.", "still one short (note 2)"],
    },
    shape: {
      grade: 2,
      quotes: [
        "Floors 1 to 3 cleared in one turn each with no Exhausts at all",
        "Red's live card count (deck plus discard plus hand) dropped to 6 by floor 5's Ascend against Gray's 15",
      ],
    },
  },
  {
    id: "08",
    note: "08-cost-changes.md",
    replayable: true,
    fleeSpiral: {
      grade: 0,
      quotes: ["it was a single forced Exhaust landing on a deck and discard that were both already empty"],
    },
    deadTurns: {
      grade: 2,
      quotes: [
        "so the room was unreachable before a single card was played.",
        "A Stairwell can be flatly unreachable on the hand you're dealt, with no misplay involved.",
      ],
    },
    bothAct: {
      grade: 1,
      quotes: ["every one of them cleared off Gray's hand alone or with one small assist from Red, never needing a Flee."],
    },
    scramble: { grade: 1, quotes: ["Red spending its whole hand (Overdrive, Charge In, paid with Shove and a redrawn Lean In) to get there."] },
    shape: {
      grade: 0,
      quotes: ["This reads as premature: floor 2 of 10, turn 10, with no sustained Bad-Stuff pressure driving it."],
    },
  },
  {
    id: "09",
    note: "09-band-tipping-points.md",
    replayable: true,
    fleeSpiral: {
      grade: 2,
      quotes: [
        "both came up unreachable on the hands dealt, three Flees in a row (notes 10-11).",
        "Each Flee's forced Exhaust compounded faster than the hand could rebuild a discard buffer",
      ],
    },
    deadTurns: {
      grade: 2,
      quotes: ["were unreachable even combining both hands at full value (notes 10-11, logs 893 and 909)."],
    },
    bothAct: {
      grade: 2,
      quotes: [
        "most turns cleared with one or two cards from a single hand.",
        "both required spending both hands' cards together",
      ],
    },
    scramble: {
      grade: 2,
      quotes: ["cleared turn 24 via the straight Oomph 12 line after a tight hand-management puzzle.", "only reachable by spending both hands' cards together"],
    },
    shape: {
      grade: 2,
      quotes: [
        "Floor 1 (turns 1-9) was cheap",
        "Floor 4 (turns 23-24) was the first real step up",
        "deeper than any run in this series so far -- before Exhaustion itself ended it.",
      ],
    },
  },
  {
    id: "10",
    note: "10-band-three-wall.md",
    replayable: true,
    fleeSpiral: {
      grade: 3,
      quotes: [
        "A small Floor deck turns one bad room into a loop.",
        "Red went `Down` drawing at Turn Start after eleven Flees on that floor.",
      ],
    },
    deadTurns: {
      grade: 3,
      quotes: [
        "Then The Iron Sentinel and Laser Grid came up and neither was reachable, eleven times over (notes 9-11).",
        "From turn 28 on, every turn was spent on Stamina and cycling rather than the room",
      ],
    },
    bothAct: { grade: 2, quotes: ["Band 2 (turns 9-22) was a real puzzle but a fair one."] },
    scramble: {
      grade: 2,
      quotes: [
        "Band 2 (turns 9-22) was a real puzzle but a fair one.",
        "floor 6 took Oomph 7 / Scramble 7 on the last card.",
        "Two of the misses were by one point",
      ],
    },
    shape: {
      grade: 1,
      quotes: [
        "Band 3 is a wall, and Band 1 is not a step.",
        "so the curve runs flat, then steep at floor 4, then a cliff at floor 7.",
      ],
    },
  },
  {
    id: "11",
    note: "11-first-rooftop.md",
    replayable: true,
    fleeSpiral: {
      grade: 0,
      quotes: [
        "The Iron Sentinel then cost the run's first Flee",
        "Laser Grid came first and missed Scramble 14 by one, the second Flee (note 11).",
      ],
    },
    deadTurns: { grade: 0, quotes: ["Both Band 3 Flees missed by one or two points"] },
    bothAct: {
      grade: 3,
      quotes: [
        "The 0.2.5 reward cards turn Red and Gray into a team.",
        "they carried Hydroponics' Scramble 11, the Bio-Hazard Vault, both 10/10 Sentinels and the Monolith Core.",
      ],
    },
    scramble: {
      grade: 3,
      quotes: [
        "The 10/10 stairwells are a sequencing puzzle, and both hands need both stats.",
        "The Iron Sentinel fell at exactly 11/11, found by ordering the plays (note 12).",
      ],
    },
    shape: {
      grade: 3,
      quotes: ["Band 1 and Band 2 cost nothing here, so all the danger sat in floors 7-9."],
    },
  },
  {
    id: "12",
    note: "12-seed-12.md",
    replayable: true,
    fleeSpiral: {
      grade: 1,
      quotes: [
        "Band 3 (turns 26-35) is where the run was decided, and it cost four Flees.",
        "Stairwell position set the run again, with a looping Flee.",
        "so I Fled (note 6). The Iron Sentinel came next and was one Scramble short, so I Fled again",
      ],
    },
    deadTurns: {
      grade: 1,
      quotes: [
        "Laser Grid came first and was out of reach on both lines, so I Fled (note 6).",
        "The Sentinel came first again, unreachable, and I Fled (note 11).",
      ],
    },
    bothAct: {
      grade: 2,
      quotes: [
        "Floor 2 was four Security Turnstiles in a row, each cleared on Scramble 3 by Gray alone, with Red holding the same five cards (note 2).",
        "Rhythm & Bruise drew it for an exact 10/10 (note 10).",
      ],
    },
    scramble: {
      grade: 3,
      quotes: [
        "Band 3 was a sequence of exact-fit turns, and most needed a search to find.",
        "each at exactly the threshold or within two points.",
      ],
    },
    shape: {
      grade: 3,
      quotes: ["Band 1 and Band 2 cost no Exhaust in 25 turns; Band 3 cost 34 cards in four Flees."],
    },
  },
  {
    id: "13",
    note: "13-seed-39201.md",
    replayable: true,
    fleeSpiral: {
      grade: 3,
      quotes: [
        "A second Flee did not fix a hand; it added a card to it.",
        "Each Flee exhausted two more cards from each deck and added more Bad Stuff.",
        "Question for the designer: is Flee meant to be recoverable?",
      ],
    },
    deadTurns: {
      grade: 4,
      quotes: [
        "I could not find a split that met both, so I Fled without playing (note 3).",
        "By turn 7 neither player could reach any room, and I could not undo it by playing",
      ],
    },
    bothAct: {
      grade: 0,
      quotes: ["Gray's best was Scramble 6, so only Red played and took Oomph 7 with Overdrive and Charge (note 2)."],
    },
    scramble: { grade: 0, quotes: ["One unreachable stairwell on turn 4 decided the run."] },
    shape: {
      grade: 0,
      quotes: ["Floor 2 is where the run was lost, and it was lost on turn 4."],
    },
  },
  {
    id: "14",
    note: "14-seed-39701.md",
    replayable: true,
    fleeSpiral: {
      grade: 3,
      quotes: ["A Flee makes the next Flee more likely.", "Seven Flees in a row added nine Bad Stuff cards."],
    },
    deadTurns: {
      grade: 4,
      quotes: [
        "After that every room asked for Scramble 10 or more from Gray, or Oomph 12, or both stats at 8 and above. I Fled turns 6 to 12",
        "its only legal result for me was a Flee with Bad Stuff.",
      ],
    },
    bothAct: {
      grade: 0,
      quotes: ["Floor 2 was lost without a clear attempt that Gray could take part in."],
    },
    scramble: { grade: 0, quotes: ["I never had a hand that could take it."] },
    shape: { grade: 0, quotes: ["Floor 1 asked for 4 and 8, and I cleared both. The step between floors is large."] },
  },
];
