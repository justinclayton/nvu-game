# Feel meter, blind test on the held playtests (check d)

The brief: "the feel meter must rank the recorded playtests as their notes do". The builders saw
playtests 01 to 14 only. This is the same test on the playtests they did not see.

**Result in one line.** Of the five feel lines, one passes on the held playtests (dead turns), and
four do not reproduce the builders' rank correlations (Flee chain, both act, scramble, shape). The
novice player Flees far more often than the recorded players did on these kits.

## What was used

- Playtests 15, 16, 17, 18, 19 and 20 from `design/playtests/`, and 21 from the head of PR 431
  (`claude/playtest-20-seed-540526079` at `672e65f`, open, not merged). Seven playtests.
- Grades: `feel-blind-judgements.md`, committed at `5f7b5c6` before any replay or meter run. The
  fixture's coding scheme, unchanged.
- Replay: `feel-dump-steps-held.ts`, a copy of `app/src/cli/lab/feel-dump-steps.ts` with one
  change (a run file's `simplified` flag is passed to setup; 20 and 21 carry it). Each run was
  replayed on the engine of the commit its note names, slack search at 200,000 engine calls a
  turn, as the 03 to 14 fixtures were.
- Arithmetic: `feel-blind.ts`, using the meter's own `measureRun`, `aggregate`, `spearman` and
  `discordantPairs`, and the same measure for each line as `playtests.test.ts`.
- Nothing under `app/src/lab/feel/` or `app/src/sim/players/` was changed.

## Replay

| Playtest | Kit | Commit | Commands replayed | Ends as the run file says |
| --- | --- | --- | --- | --- |
| 15 | R37.C60-v1 | 4a1401f7 | 193 of 193 | yes (Defeat, floor 3, turn 22) |
| 16 | R37.C60-v2 | e915b05f | 306 of 306 | yes (Defeat, floor 5, turn 35) |
| 17 | R38.C63-v4 | 6ebc176a | 260 of 260 | yes (Defeat, floor 5, turn 30) |
| 18 | R40.C66-v3 | 0a981008 | 456 of 456 | yes (Defeat, floor 5, turn 51) |
| 19 | R43.C69-v2 | 74d9c11b | 443 of 443 | yes (Defeat, floor 5, turn 44) |
| 20 | R43.C70-v17 | dd527c9 | 555 of 555 | yes (Defeat, the Roof, turn 41) |
| 21 | R43.C70-v17 | dd527c9 | 215 of 215 | yes (Defeat, floor 3, turn 12) |

## The notes' grades (written first)

| Playtest | Flee chain | Dead turns | Both act | Scramble | Shape |
| --- | --- | --- | --- | --- | --- |
| 15 | 3 | 3 | 2 | 1 | 1 |
| 16 | 2 | 4 | 2 | 2 | 1 |
| 17 | 3 | 4 | 2 | 1 | 1 |
| 18 | 3 | 4 | 2 | 2 | 2 |
| 19 | 2 | 3 | 1 | 1 | 1 |
| 20 | 3 | 2 | 1 | 1 | 3 |
| 21 | 0 | 0 | 2 | 0 | 0 |

## The meter's numbers

| Playtest | Flee chain: 1 - score (= P(Flee\|Flee)) | P(Flee\|Clear) | Dead: no clearing line found | Dead: hopeless Flees | Both act share | Scramble: stretched window | Over-your-head score | Shape score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 15 | 1.00 | 0.08 | 0.43 | 0.29 | 0.62 | 0.40 | 0.78 | 0.31 |
| 16 | 0.90 | 0.21 | 0.49 | 0.34 | 0.40 | 0.80 | 0.41 | 0.34 |
| 17 | 0.87 | 0.21 | 0.50 | 0.47 | 0.43 | 0.80 | 0.76 | 0.39 |
| 18 | 0.69 | 0.48 | 0.41 | 0.33 | 0.49 | 0.40 | 0.56 | 0.46 |
| 19 | 0.78 | 0.20 | 0.27 | 0.25 | 0.52 | 0.20 | 0.67 | 0.47 |
| 20 | 0.71 | 0.09 | 0.15 | 0.15 | 0.83 | 0.40 | 0.89 | 0.78 |
| 21 | 0.00 (no Flee) | 0.00 | 0.00 | 0.00 | 1.00 | 0.40 | 0.76 | 0.62 |

The slack search hit its limit on many turns of the older kits (share of searches cut short: 15
0.52, 16 0.49, 17 0.33, 18 0.24, 19 0.18, 20 0.20, 21 0.00), so "no clearing line found" is not
"proven unclearable" there.

## Agreement

Spearman's rank correlation between grade and meter. "Pairs" are the pairs of playtests the notes
order strictly; "against" are those the meter orders the other way. 21 is the only playtest
graded 0 on four lines, so each line is also given without it.

| Line | Meter measure | Builders, 03 to 14 | Held, n = 7 | Pairs against | Without 21, n = 6 | Pairs against |
| --- | --- | --- | --- | --- | --- | --- |
| Flee chain | 1 - fleeChain score | 0.99 | 0.30 | 5 of 14 | -0.21 | 5 of 8 |
| Dead turns | noClearFoundShare | 0.73 | 0.86 | 1 of 17 | 0.77 | 1 of 11 |
| Dead turns | hopelessFleeShare | 0.81 | 0.95 | 0 of 17 | 0.93 | 0 of 11 |
| Both act | bothActShare | 0.91 | -0.32 | 7 of 10 | -0.62 | 7 of 8 |
| Scramble | stretchedWindow | 0.81 | 0.32 | 2 of 14 (6 more tied by the meter) | 0.34 | 1 of 8 (3 tied) |
| Scramble | overYourHead score | 0.73 | -0.65 | 11 of 14 | -0.83 | 8 of 8 |
| Shape | shape score | 0.58 | 0.22 | 6 of 15 | 0.68 | 1 of 9 |

Pairs against, by name (notes' higher first): Flee chain 17>16, 18>16, 18>19, 20>16, 20>19. Dead
turns (search) 18>15. Both act 15>20, 16>19, 16>20, 17>19, 17>20, 18>19, 18>20. Scramble (window)
18>17, 19>21. Shape 15>21, 16>21, 17>21, 18>19, 18>21, 19>21.

With seven playtests a rank correlation has to be about 0.79 or more to be unlikely by chance at
the usual 5% level (0.89 with six). Only the dead-turn figures reach that.

**Sensitivity.** The judgements file marked three grades as borderline before the run. Taking
them the other way (16 Flee chain 3, 20 Flee chain 2; 16 shape 2, 18 shape 1): Flee chain 0.66
(n = 7), 0.41 without 21, with 2 of 14 pairs against (18>19, 18>20); shape 0.02 (n = 7), 0.34
without 21. Neither line passes on either coding.

## Verdict by line

- **Flee chain: fail as a ranking; passes only the coarse split.** The meter separates the one
  run with no Flee (21) from the six with a run-ending chain (all six score 0.31 or lower on the
  line). Among those six it does not order them as the notes do. Two things are in that. The
  grades for the six are all 2 or 3 and the difference rests on whether the note uses the word
  "loop" or states a cause, which is thin. And the meter's number is P(Flee | Flee) over the
  whole run, so playtest 18, whose note names the loop most plainly, scores lowest of the six
  (0.69): its long chains were broken several times, and its P(Flee | Clear) is 0.48. The
  builders' 0.99 came from a set with no-Flee runs, lone Flees and spirals in it. This set cannot
  support that figure, and does not support ranking one heavy spiral against another.
- **Dead turns: pass.** 0.86 by search and 0.95 by hopeless Flees, one pair and no pair against.
  Still 0.77 and 0.93 without 21. This is the one line the held playtests confirm, and they
  spread across it best (grades 0, 2, 3, 4).
- **Both act: fail.** -0.32, seven of ten pairs against. Caution on my side: the grades are only
  1 and 2, no note says "team", and 21's note is thin, so this line had the weakest grades.
  What the meter did: `bothActShare` counts room-ending turns on which both characters played a
  card. In these runs it is close to a mirror of the Flee share (rank correlation -0.96 between
  the two columns): the four runs with a long floor of Flees and no plays score lowest (0.40 to
  0.62), and 20 and 21, which Fled least, score highest (0.83, 1.00). The notes for 19 and 20
  say held Good Stuff met rooms "with no card played" and one hand did the work; the meter does
  not see held cards as one character sitting out. Reported, not fixed.
- **Scramble: not confirmed.** The tightest-stretch measure gives 0.32; it takes only four
  values here (0.2, 0.4, 0.8), ties six of the fourteen pairs, and gives 21 the same 0.40 as 15,
  18 and 20 although the designer's run met its last room at Oomph 40 and Scramble 24. The
  line's own score runs against the notes (-0.65). The grades span 0 to 2 only (no playtest's
  headline was the scramble), so this set cannot test the top of the scale.
- **Shape: not confirmed (the builders already called it low confidence).** 0.22 with seven.
  The whole gap is playtest 21: the meter scores it 0.62, second highest, and the notes describe
  a run killed on floor 3 by its own reward with no pressure before it (grade 0). Without 21 it
  is 0.68 on six playtests, one pair against, which is the builders' figure again but below
  what six playtests can establish.

## Novice calibration, held out

The three statistics of `design/lab/novice-calibration/`, by its own `calib.ts` and `agg.mjs`
(oracle limit 6,000, as in the fit), run inside each playtest's commit. Model: each level, 30
seeds from 10000, on that playtest's own kit; all 720 runs ended in Game Over or at the 150-turn
cap. Today's rules (R46.C71) were not used: no held playtest is on that kit. `novice-held.mjs`
makes the table.

| Playtest | Statistic | Recorded | first-game | novice | regular | careful | Inside the levels' span | Inside 10th to 90th percentile of single runs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 15 | Flee share | 0.41 | 0.78 | 0.78 | 0.77 | 0.81 | no | no (0.63..0.88) |
| 15 | P(Flee\|Flee) | 0.89 | 0.84 | 0.85 | 0.86 | 0.90 | yes | yes |
| 15 | Cleared when possible | 1.00 (n 10) | 0.61 | 0.81 | 0.75 | 0.74 | no | yes |
| 16 | Flee share | 0.60 | 0.78 | 0.78 | 0.77 | 0.81 | no | no (0.63..0.88) |
| 16 | P(Flee\|Flee) | 0.90 | 0.84 | 0.85 | 0.86 | 0.90 | yes | yes |
| 16 | Cleared when possible | 1.00 (n 6) | 0.61 | 0.81 | 0.75 | 0.74 | no | yes |
| 17 | Flee share | 0.53 | 0.76 | 0.76 | 0.77 | 0.78 | no | no (0.59..0.87) |
| 17 | P(Flee\|Flee) | 0.87 | 0.85 | 0.86 | 0.88 | 0.90 | yes | yes |
| 17 | Cleared when possible | 1.00 (n 9) | 0.60 | 0.73 | 0.79 | 0.85 | no | yes |
| 18 | Flee share | 0.59 | 0.79 | 0.74 | 0.75 | 0.77 | no | no (0.61..0.85) |
| 18 | P(Flee\|Flee) | 0.69 | 0.87 | 0.85 | 0.86 | 0.88 | no | no (0.77..0.93) |
| 18 | Cleared when possible | 1.15 (n 13) | 0.55 | 0.75 | 0.85 | 0.86 | no | no |
| 19 | Flee share | 0.43 | 0.58 | 0.50 | 0.51 | 0.40 | yes | yes |
| 19 | P(Flee\|Flee) | 0.78 | 0.74 | 0.70 | 0.79 | 0.67 | yes | yes |
| 19 | Cleared when possible | 1.00 (n 10) | 0.70 | 0.74 | 0.89 | 0.91 | no | yes |
| 20 | Flee share | 0.20 | 0.56 | 0.45 | 0.39 | 0.29 | no | no (0.22..0.67) |
| 20 | P(Flee\|Flee) | 0.71 | 0.71 | 0.67 | 0.69 | 0.61 | yes | yes |
| 20 | Cleared when possible | 0.92 (n 13) | 0.68 | 0.80 | 0.84 | 0.93 | yes | yes |
| 21 | Flee share | 0.00 | 0.56 | 0.45 | 0.39 | 0.29 | no | no |
| 21 | P(Flee\|Flee) | none (no Flee) | 0.71 | 0.67 | 0.69 | 0.61 | n/a | n/a |
| 21 | Cleared when possible | 1.00 (n 4) | 0.68 | 0.80 | 0.84 | 0.93 | no | yes |
| Pooled (7 runs, 235 turns) | Flee share | 0.44 | 0.69 | 0.64 | 0.65 | 0.65 | no | outside mean ± 2 sd (0.45..0.82) |
| Pooled | P(Flee\|Flee), n 98 | 0.80 | 0.81 | 0.81 | 0.83 | 0.85 | no, by 0.01 | inside ± 2 sd |
| Pooled | Cleared when possible, n 65 | 1.01 | 0.64 | 0.77 | 0.82 | 0.86 | no | outside ± 2 sd (0.45..0.99) |

Floors: the recorded runs on 16, 17, 18 and 20 reached floor 5, 5, 5 and the Roof. The levels'
mean floor on those kits is 2.1 to 4.1, and 0% to 7% of model runs got as far as the recorded
run. On 15 and 19, 13% to 73% and 0% to 70% did.

**Statement.** The held playtests do not fall inside the range the novice levels span.

- **Flee share: outside for six of seven**, always the same way. The levels Flee on 74% to 81%
  of turns on kits 15 to 18; the recorded players Fled on 41% to 60%. Only 19 is inside.
- **P(Flee | Flee): inside for five of the six with a Flee.** 18 is below the range. Pooled 0.80
  against 0.81 to 0.85.
- **Cleared when a Clear was possible: recorded at or above every level, six of seven.** But the
  statistic is not sound on these kits: it comes out above 1 for playtest 18 (15 Clears on
  judged turns, 13 of which the oracle called possible), so the oracle misses clearing lines,
  and many turns were not judged at all because the oracle hit its limit (18 to 37 judged of 22
  to 51 turns). Counted the other way, the recorded players Fled 3 times with a Clear on offer
  in 65 such turns (about 0.95).

What this can support: on kits R37 to R43 the novice player, at every level, loses earlier and
Flees more than the agents and the designer who made these recordings, so its floors-reached and
Flee share should not be read as a stand-in for them on those kits. What it cannot support: any
claim about today's kit (R46.C71), where no held playtest exists; and six of the seven recordings
are an agent playing the CLI with a search of its own (the notes say so), which may be a stronger
player than the "novice" the levels aim at. The designer's own run (21) Fled never and died on
floor 3, which is one run.

## Not done, and limits

- No held playtest is on R46.C71, so nothing was compared on today's rules.
- Playtest 21 was read from an unmerged PR branch; its files are not in this branch.
- Only "How the run went" and "What the run showed" were read for grading (the whole short note
  for 21), as the fixture did. The numbered notes and transcripts were not.
- One grader, seven playtests, six of them the same kind of run. Ties are many. The Flee chain
  and both-act grades use two adjacent values for six of the seven.
- The slack search was not rerun at a higher limit to see whether the cut-short turns change the
  dead-turn figures; they are as the builders' fixtures were made.
- The calibration oracle was not rerun at a higher limit either.
- Scratch output (step dumps, model runs) is not committed; the three scripts here remake it.
