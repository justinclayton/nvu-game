# Evidence for `b-stairwell` and `b-stairwell-noflee` (issue #344)

Two rule sets around one idea: the team chooses when to go to the Stairwell.
`b-stairwell` keeps the Flee. `b-stairwell-noflee` adds the designer's note of
23 Dec ("what if you couldn't flee the boss?"), read as one stab.

Every number is a machine proposal. Search seeds 15000-15999, one confirm pass
on 16000-16999. Players: `novice` at four levels and the independent `second`.
A Stairwell turn that could not be Fled (Held) is counted as a Flee throughout.

## The change lists

| | `b-stairwell` | `b-stairwell-noflee` |
|---|---|---|
| Stairwell | set aside; the team goes instead of revealing rooms, once 2 rooms of the floor are Cleared | set aside; the team goes instead of revealing rooms, from the floor's first turn |
| Fleeing it | as today | not allowed, the Roof included; no challenge met and the run is lost |
| Bad Stuff owed from an empty pool | Exhaust 1 for each | Exhaust 1 for each |
| Floor 1 | unchanged | unchanged |
| Floors 2-3, rooms and Stairwell | x0.9 | x0.8 |
| Floor 4, rooms and Stairwell | x0.8 | x0.6 |
| Floor 5 rooms | x0.6 | x0.5 |
| Comrade Black (25/16) | 10/6 | 8/5 |
| The Supreme Commander (30/30) | 9/9 | 8/8 |

Thresholds round to the nearest whole number.

## Before and after (confirm seeds 16000-16399, 400 runs a level; `second` 100 runs)

| rule set | player | win (95%) | P(Flee after Flee) | P(Flee after Clear) | both act | turns/run | unfinished |
|---|---|---|---|---|---|---|---|
| baseline | novice | 0% [0, 1] | 82% | 39% | 42% | 48.0 (max 1645) | 3 |
| baseline | second (40 runs) | 0% [0, 9] | 48% | 29% | 77% | 30.3 | 0 |
| b-stairwell | first-game | 31% [26, 35] | 63% | 43% | 53% | 32.3 | 0 |
| b-stairwell | **novice** | **69% [65, 74]** | 54% | 24% | 66% | 32.7 (max 68) | 0 |
| b-stairwell | regular | 82% [78, 86] | 54% | 14% | 70% | 32.3 | 0 |
| b-stairwell | careful | 89% [86, 92] | 47% | 11% | 72% | 32.9 | 0 |
| b-stairwell | second | 53% [43, 62] | 34% | 24% | 82% | 31.1 | 0 |
| b-stairwell-noflee | first-game | 21% [18, 26] | 50% | 19% | 70% | 19.4 | 0 |
| b-stairwell-noflee | **novice** | **64% [59, 69]** | 49% | 8% | 74% | 29.0 (max 57) | 0 |
| b-stairwell-noflee | regular | 77% [72, 81] | 50% | 4% | 69% | 33.3 | 0 |
| b-stairwell-noflee | careful | 79% [75, 83] | 50% | 3% | 65% | 35.1 | 0 |
| b-stairwell-noflee | second | 70% [60, 78] | 19% | 21% | 85% | 30.7 | 0 |

Search seeds 15000-15399 gave the novice 72% [67, 76] and 68% [63, 72]; the
confirm pass agrees within the interval for both.

Flee share by floor, novice, confirm (floor 6 is the Roof):

| rule set | 1 | 2 | 3 | 4 | 5 | Roof |
|---|---|---|---|---|---|---|
| baseline | 4% | 81% | 53% | 61% | 88% | 100% |
| b-stairwell | 7% | 45% | 36% | 33% | 25% | 44% |
| b-stairwell-noflee | 1% | 25% | 15% | 5% | 15% | 17% |

Where the novice's runs end (confirm, of 400): `b-stairwell` 277 wins, lost on
floor 3: 65, floor 4: 29, the Roof: 16, floor 2: 9. `b-stairwell-noflee` 257
wins; 134 of the 143 losses are a failed stab at a boss (54 of them the Roof).

## Targets

| target | `b-stairwell` | `b-stairwell-noflee` |
|---|---|---|
| 1. novice wins over 50% (aim 55-75%) | pass: 69% | pass: 64% |
| 2. Flee after Flee within 15 points of Flee after Clear, and under 50% | **fail**: 54% against 24% | **fail** on the 15 points (49% against 8%); at the 50% line |
| 3. both act on over 50% of turns | pass: 66% | pass: 74% |
| 4. no degenerate line | pass with the Bad Stuff fix | pass with the Bad Stuff fix |
| 5. not a walkover | pass: 25-45% Flees on floors 2-5 | weaker: Flees are 5-25%, the pressure is the stab |
| holds under `second` | **fail**: 53% [43, 62] against 69% | pass: 70% [60, 78] against 64% |
| first-game level | 31% | 21%; 23% of these pairs lose on floor 1's boss |

Target 2 is not met by any reading of #344. After a Flee the novice often
meets the same card again (a Fled Stairwell retried, a `Relentless` room, a
Floor deck down to its last cards): 42% of the time in `b-stairwell`, 52% in
`-noflee`. It then Flees again 70% and 75% of the time; against a different
card it is 43% and 22%. Nothing is played in 44% and 39% of all Flees, so the
hand that fell short is the hand held for the next turn. The `second` player, which spends a hand that fell short, shows
no chain under either rule set (34% against 24%, 19% against 21%).

## Tipping points (novice, search seeds, 200 runs unless marked)

The Roof, Flee allowed, team chooses after 2 Cleared; floors 2-3 x0.8, 4 x0.6,
5 x0.5 with Comrade Black at 13/8 (the last three columns are 100 runs):

| The Supreme Commander | 12/12 | 10/10 | 9/9 | 8/8 |
|---|---|---|---|---|
| win | 63% | 82% | 87% | 89% |
| Roof met on the first visit | 26% | 49% | 57% | 73% |

The Roof under one stab, the `-noflee` numbers otherwise (12/12 was measured
with Comrade Black at 13/8; 7/7 and 6/6 are 100 runs):

| The Supreme Commander | 12/12 | 10/10 | 9/9 | 8/8 | 7/7 | 6/6 |
|---|---|---|---|---|---|---|
| the stab lands | 20% | 56% | 70% | 84% | 93% | 96% |
| win | 9% | 47% | 59% | 70% | 77% | 80% |

Comrade Black under one stab: 13/8 lands 49%, 10/6 lands 86%, 8/5 lands 97%.

Rooms, Flee allowed (Comrade Black 10/6, the Roof 9/9, chosen after 2 Cleared):

| floors 2-5 | all x0.9 | x0.9, x0.9, x0.8, x0.7 | all x0.85 | all x0.8 |
|---|---|---|---|---|
| win | 44% | 72% | 67% | 84% |
| Flee after Flee | 63% | 54% | 53% | 51% |

Scaling the rooms and leaving the Stairwells of floors 2-4 as printed drops
`b-stairwell` from 72% to 47% and `-noflee` from 70% to 22%.

All thresholds by one factor, today's rules (100 runs each): x0.8, x0.7 and
x0.6 win 0%; x0.5 wins 14%. The Roof and Comrade Black are the wall, so one factor cannot do it.

## The questions in #344, with the evidence per letter

Novice, 200 runs, search seeds. "Numbers A" is `b-stairwell`'s card list with
floor 5 rooms at x0.7; "numbers B" is `b-stairwell-noflee`'s.

**Q1. Do the players choose when to go?** (`stairwell`)

- A `shuffled`, today: 77% on numbers A, 69% on numbers B under one stab.
- B `chosen`, no gate: 49% on numbers A. The novice goes on floor 5's turn 1.7
  with 0.3 rooms Cleared, and loses the rewards it skipped.
- C `chosen`, after 2 Cleared: 72% on numbers A.

Choosing does not by itself win more than today's shuffle. It moves the risk
from the deal to the team's judgement.

**Q2. At which point of the turn?** (`stairwellChoice`)

- A `beforeReveal`: 72% (numbers A, gate 2); 70% (numbers B, one stab).
- B `afterReveal`: 78%; 69%. An `Ambush` room revealed takes the choice away.

No difference outside the interval in four pairs. Both files use A.

**Q3. How many rooms Cleared first?** (`stairwellAfterCleared`, numbers A, Flee allowed)

| gate | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| win | 49% | 62% | 72% | 71% | 67% |
| turns/run | 25.5 | 29.1 | 32.9 | 35.0 | 41.1 |
| floor 5: rooms Cleared before going | 0.3 | 1.3 | 2.4 | 3.3 | 4.2 |

Under one stab the gate changes nothing (66-70% at 0, 2 and 3): the novice
already waits.

**Q4. A Fled `Relentless` Stairwell** (`stairwellRelentless`): `setAside` 72%,
`floorDeck` 72% (numbers A); 70% and 70% (numbers B). No difference.

**Q5. What happens when the boss cannot be Fled and no challenge is met?**
(`stairwellStand`, numbers B, no gate)

- A `runLost`, one stab: 70%, Flee after Flee 48%, 29.9 turns.
- B `payFleeAndStay`: 65%, Flee after Flee 73%, 17.6 turns. With no run to
  lose the novice goes on turn 1.2 and pays until it gets through.
- C `stay`: 97%, 105.7 turns a run (longest 2475), 7 runs of 200 unfinished.
  Nothing is paid, so the team retries for free. This is a stall.

**Q6. The Roof under no-flee** (`roofFlee`, numbers B): `forbidden` 70%,
`allowed` 82%. With the Roof at 12/12, Comrade Black at 13/8 and Flee allowed
on the Roof only, it is 28%.

**Q7. Bad Stuff owed from an empty pool** (`badStuffPoolEmpty`)

- A `nothing`, today: seed 15162 on today's rules Flees Regular Monster 2
  (`Ambush`, Flee: Bad Stuff only) 1622 times and never ends; 3 of 400 baseline
  confirm runs do not finish. Under one stab seed 15096 Flees it 190 times
  for free rather than face the boss.
- B `exhaust1`: both seeds end (65 and 54 turns). The win rate moves between
  -5 and +1 points in four pairs, inside the interval each time.
- C `reshuffleScrapped`: seed 15162 still never ends (the Bad Stuff is in
  hands, not the Scrapyard).
- D `reshuffleThenExhaust1`: both seeds end (80 and 65 turns).

## Grinding, and when each level goes

A floor is 6 rooms and a Cleared room leaves the Floor deck, so a floor gives
at most 6 Clears; then the Stairwell is the only card left and must be faced.
A grind for rewards cannot go on for ever. What it costs is the Flees on the
rooms the team cannot Clear, which come back.

Rooms Cleared before first going to the Stairwell (confirm, 400 runs):

| | F1 | F2 | F3 | F4 | F5 | first visit Clears (F1-F5, Roof) |
|---|---|---|---|---|---|---|
| b-stairwell, first-game | 2.5 | 2.4 | 3.5 | 4.1 | 2.3 | 68%, 72%, 48%, 38%, 56%; 36% |
| b-stairwell, novice | 2.6 | 2.8 | 5.2 | 5.5 | 2.6 | 91%, 92%, 84%, 69%, 83%; 64% |
| b-stairwell, regular | 2.7 | 3.3 | 5.8 | 5.9 | 3.1 | 96%, 97%, 93%, 80%, 90%; 72% |
| b-stairwell, careful | 3.0 | 3.8 | 6.0 | 6.0 | 3.9 | 99%, 98%, 97%, 83%, 92%; 77% |
| noflee, first-game | 3.5 | 2.9 | 4.8 | 4.8 | 1.7 | 77%, 85%, 77%, 76%, 84%; 69% |
| noflee, novice | 4.7 | 3.6 | 5.7 | 5.6 | 3.0 | 96%, 97%, 94%, 96%, 95%; 83% |
| noflee, regular | 5.3 | 4.1 | 6.0 | 6.0 | 4.5 | 100%, 100%, 98%, 98%, 96%; 84% |
| noflee, careful | 5.7 | 4.6 | 6.0 | 6.0 | 5.7 | 100%, 100%, 99%, 99%, 95%; 86% |

The novice weighs "go" as chance times prize against the cost of failing. When
failing is the run, it goes only when it thinks it has about 1.4 times what
the boss asks, or when the Floor deck is empty. On floors 3-4 that is nearly
always the empty deck.

A team that never goes: in `b-stairwell` 9% of novice visits to floor 3 end
without the Stairwell faced (35 of 390). In `-noflee` it is 2% (9 of 370). With
harder rooms it grows: rooms at x0.8 on floors 4-5 under one stab (100 runs)
and 31% of runs end on floor 4, and 23% of the teams on floor 5 never face
Comrade Black.

## Seeds to replay

`b-stairwell`, novice:

- 16046, a typical win: 33 turns, 8 Flees, the Roof met on the first visit with 9/11 against 9/9.
- 16032, a typical loss: 22 turns, 10 Flees, Down on floor 3 Fleeing The Iron Sentinel with 0/3 played.
- 16278, the closest finish: 58 turns, 35 Flees, the Roof on the third visit with exactly 9/9.

`b-stairwell-noflee`, novice:

- 16030, a typical win: 31 turns, 2 Flees.
- 16025, a typical loss: 34 turns, 1 Flee, the one stab at the Roof with 11/7 against 8/8.
- 16246, the closest finish: 40 turns, 11 Flees, the Roof with exactly 8/8.
