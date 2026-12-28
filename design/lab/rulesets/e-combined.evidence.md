# e-combined and e-combined-gone: the evidence

Direction E of the rule-set search: one rule set that passes every target at once, built from what the
first three searches found. Everything here is a machine proposal; nothing is ruled. Players: the `novice`
at its four levels and the independent `second`. Search seeds 12000-12499, confirm seeds 12500-12999, each
rule set confirmed once and not re-tuned after. Intervals are 95% Wilson intervals. "FF" is P(Flee | the
turn before was a Flee), "FC" is P(Flee | the turn before was a Clear), in per cent.

## 1. The change list

`e-combined.yaml`: two rule options and six card lines.

| what | change | where it comes from |
|---|---|---|
| A Flee | "When you Flee, discard your hand" (`fleeHand: discarded`), Bad Stuff included | d-chain |
| Bad Stuff owed from an empty pool | `Exhaust 1` for each (`badStuffPoolEmpty: exhaust1`) | a-numbers, d-chain |
| Floor 1 | nothing | |
| Floor 2, every threshold | x0.8 | a-numbers |
| Floors 3 and 4, every threshold | x0.7 | a-numbers |
| Floor 5, every threshold | x0.35 (a-numbers had x0.4) | this search |
| The Supreme Commander | Oomph 30 and Scramble 30 becomes 9 and 9 | this search |
| The Supreme Commander's Flee line | "Both players Exhaust 5." becomes "Both players Exhaust 30." | this search |

`e-combined-gone.yaml` is the same with one more rule option: a Fled Room leaves the floor
(`fledRoom: removed`, d-chain-gone's rule).

What the cards then ask (rounded to nearest): Floor 2, Scramble 4 to 10, Stairwell Oomph 10 or 6 and 6.
Floor 3, 10 to 11 of one stat or 6 and 6, 7 and 7; Stairwell 7 and 7 or Oomph 13. Floor 4, 7 to 10 of one
stat, 7 and 7, 6 and 8; Stairwell 14 of one stat. Floor 5, 5 to 7 of one stat, 5 and 5, 6 and 6 (Bubbly
Slime Monster 3 and 3); Comrade Black Oomph 9 and Scramble 6. The Roof 9 and 9. No starter, reward or
Stuff card changes, and no Flee line but the Roof's.

## 2. Why the second player dies where it dies

The second player keeps a thin deck. Cards a character still has (hand, deck and discard) on arriving at
each floor, a-numbers' thresholds with the hand rule, search seeds:

| | Floor 2 | Floor 3 | Floor 4 | Floor 5 | the Roof |
|---|---|---|---|---|---|
| novice, Red / Gray (200 runs) | 13 / 14 | 14 / 17 | 19 / 22 | 23 / 27 | 24 / 28 |
| second, Red / Gray (100 runs) | 10 / 12 | 9 / 11 | 10 / 11 | 9 / 10 | 10 / 9 |

Three things follow, and they are what the numbers in this file answer.

1. **On floors 3 to 5 it dies to a Flee's cost, not to a wall.** In its 21 floor losses under e-combined
   (100 runs) the weaker character held 1 to 5 cards before the last turn (2 or fewer in 13), and the last
   turn is a Flee that Exhausts 2. The Flees come from a few rooms: with a-numbers' thresholds it Flees Monster 5-3 (Ambush
   Heavy) 55% of the times it is entered, Gravity...Room (Heavy) 53%, Comrade Black (Heavy) 38%, Communist
   Botox Lab (Toxic) 37%, Vacuum Chamber (Draining) 35%, Monster 5-2 (Toxic) 32%; every other room on those
   floors under 25%. Heavy
   Exhausts a card for every card played, so a 9-card deck cannot afford to Clear the room and cannot
   afford to Flee it either. With `heavyExhaust: 0` (Heavy switched off, a measure and not a proposal) its
   floor losses go from 31 to 14 in 100 runs. The novice, with 20 or more cards, loses no run on these
   floors.
2. **On the Roof a 10-card deck gets one try whatever the Flee line says.** Any line from Exhaust 10 up
   ends its run at the first miss; its results at Exhaust 20 and Exhaust 30 are the same 40 runs. The
   novice with 25 cards each retries: at the printed Exhaust 5 it wins every run. So the Roof's Flee line
   is a dial for the novice alone, and the Roof's number is the only dial that reaches the second player
   there. Its misses are mostly short of Scramble (16/4, 16/3, 18/3 against 11 and 11; 12/5, 15/8, 21/7 against
   10 and 10).
3. **Every lever that takes wins from the novice takes more from the second player, except the Roof's
   number with one stab.** Thresholds on floors 2 to 4 back toward print: the novice is unmoved and the
   second player loses 8 to 15 points (section 5). So the novice's win rate is set on the Roof and the
   second player's on Floor 5.

d-chain's 29% for the second player was finding 1 at x0.9, x0.9, x0.8, x0.5 on floors 2 to 5.

## 3. Search and confirm

### Search: seeds 12000-12499

| rule set | player | runs | wins (95%) | FF | FC | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| e-combined | novice:first-game | 500 | 54% [49, 58] | 28 | 20 | 8 | 71% | 11 / 23 / 21 / 29 / 12 / 49 | 4 / 12 / 9 / 0 / 206 | 27.5 (45) | 0 |
| e-combined | novice:novice | 500 | 73% [69, 77] | 15 | 7 | 8 | 77% | 3 / 14 / 4 / 7 / 2 / 30 | 0 / 0 / 0 / 0 / 133 | 26.1 (55) | 0 |
| e-combined | novice:regular | 500 | 82% [78, 85] | 11 | 4 | 7 | 69% | 1 / 8 / 1 / 4 / 1 / 24 | 0 / 0 / 0 / 0 / 92 | 27.9 (37) | 0 |
| e-combined | novice:careful | 500 | 83% [79, 86] | 15 | 2 | 13 | 64% | 0 / 5 / 1 / 3 / 1 / 23 | 0 / 0 / 1 / 0 / 86 | 29.9 (37) | 0 |
| e-combined | second | 140 | 66% [58, 74] (93/140) | 14 | 19 | -5 | 86% | 1 / 27 / 15 / 19 / 20 / 15 | 4 / 5 / 12 / 8 / 18 | 31.5 (42) | 0 |
| e-combined-gone | novice:first-game | 300 | 52% [46, 58] | 27 | 20 | 7 | 72% | 12 / 20 / 21 / 30 / 12 / 50 | 2 / 4 / 7 / 0 / 131 | 25.9 (37) | 0 |
| e-combined-gone | novice:novice | 300 | 76% [71, 80] | 11 | 7 | 4 | 77% | 3 / 13 / 5 / 8 / 3 / 27 | 0 / 0 / 0 / 0 / 72 | 25.5 (34) | 0 |
| e-combined-gone | novice:regular | 300 | 79% [74, 83] | 9 | 3 | 6 | 70% | 1 / 7 / 1 / 3 / 1 / 25 | 0 / 0 / 0 / 0 / 63 | 27.6 (36) | 0 |
| e-combined-gone | novice:careful | 300 | 82% [78, 86] | 16 | 2 | 14 | 64% | 0 / 5 / 1 / 3 / 1 / 22 | 0 / 0 / 1 / 0 / 52 | 29.7 (37) | 0 |
| e-combined-gone | second | 80 | 71% [61, 80] (57/80) | 19 | 16 | 3 | 85% | 1 / 23 / 15 / 22 / 18 / 13 | 1 / 4 / 9 / 3 / 6 | 28.1 (40) | 0 |

The second player's search rows are two batches added up (seeds 12000-12039 and 12040-12139 for
e-combined, 12000-12039 and 12040-12079 for e-combined-gone); the turn-level columns are from the batch
that starts at 12040.

### Confirm: seeds 12500-12999, run once, nothing changed after

| rule set | player | runs | wins (95%) | FF | FC | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:novice | 200 | 0% [0, 2] | 82 | 38 | 44 | 38% | 5 / 80 / 54 / 58 / 89 / - | 15 / 62 / 57 / 66 / 0 | 46.7 (1604) | 1 |
| e-combined | novice:first-game | 500 | 53% [49, 58] (266) | 31 | 20 | 11 | 71% | 12 / 24 / 21 / 31 / 11 / 49 | 1 / 8 / 20 / 0 / 205 | 27.5 (44) | 0 |
| e-combined | novice:novice | 500 | 78% [74, 81] (390) | 16 | 7 | 9 | 77% | 4 / 14 / 5 / 8 / 2 / 25 | 1 / 1 / 0 / 0 / 108 | 25.8 (40) | 0 |
| e-combined | novice:regular | 500 | 83% [79, 86] (415) | 19 | 3 | 16 | 70% | 1 / 8 / 2 / 3 / 1 / 22 | 0 / 0 / 0 / 0 / 85 | 28.1 (42) | 0 |
| e-combined | novice:careful | 500 | 85% [82, 88] (427) | 10 | 2 | 8 | 65% | 0 / 5 / 1 / 3 / 1 / 18 | 0 / 0 / 0 / 0 / 73 | 29.7 (40) | 0 |
| e-combined | second | 100 | 58% [48, 67] (58) | 16 | 20 | -4 | 85% | 1 / 26 / 21 / 20 / 20 / 21 | 1 / 8 / 12 / 6 / 15 | 30.8 (42) | 0 |
| e-combined-gone | novice:first-game | 500 | 51% [46, 55] (253) | 30 | 21 | 9 | 71% | 12 / 23 / 21 / 32 / 13 / 52 | 3 / 11 / 8 / 0 / 225 | 26.2 (40) | 0 |
| e-combined-gone | novice:novice | 500 | 79% [75, 82] (394) | 11 | 7 | 4 | 78% | 4 / 13 / 4 / 7 / 3 / 23 | 1 / 0 / 0 / 0 / 105 | 25.3 (37) | 0 |
| e-combined-gone | novice:regular | 500 | 81% [77, 84] (403) | 11 | 3 | 8 | 70% | 1 / 7 / 1 / 3 / 1 / 24 | 0 / 0 / 0 / 0 / 97 | 27.7 (36) | 0 |
| e-combined-gone | novice:careful | 500 | 85% [82, 88] (427) | 6 | 2 | 4 | 65% | 0 / 5 / 1 / 2 / 1 / 18 | 0 / 0 / 0 / 0 / 73 | 29.5 (37) | 0 |
| e-combined-gone | second | 100 | 79% [70, 86] (79) | 10 | 16 | -6 | 86% | 1 / 24 / 17 / 16 / 13 / 13 | 0 / 4 / 5 / 0 / 12 | 28.4 (34) | 0 |

Confirm against search. The novice level came out 5 points higher on confirm (78% against 73%); the two
intervals overlap by three points. The other three levels agree within a point or two. The second player
under e-combined came out lower, 58% against 66%, inside both intervals; under e-combined-gone higher, 79%
against 71%, also inside. Nothing was re-tuned.

`compare.ts` on the confirm seeds, novice, against today's rules:

| | rule set | runs | win rate (95%) | P(Flee after Flee) | P(Flee after Clear) | ratio | both act (95%) | turns/run |
|---|---|---|---|---|---|---|---|---|
| before | baseline | 200 (1 unfinished) | 0.0% [0.0%, 1.9%] | 81.5% (4718/5786) | 37.8% (1253/3315) | 2.16 | 37.9% | 46.7 |
| after 1 | e-combined | 500 | 78.0% [74.2%, 81.4%] | 16.0% [13.7%, 18.6%] (136/849) | 6.9% [6.4%, 7.4%] (797/11556) | 2.32 | 77.4% | 25.8 |
| after 2 | e-combined-gone | 500 | 78.8% [75.0%, 82.2%] | 11.4% [9.3%, 13.8%] (88/773) | 6.7% [6.3%, 7.2%] (765/11367) | 1.69 | 77.6% | 25.3 |

## 4. The targets, on the confirm seeds

| target | e-combined | e-combined-gone |
|---|---|---|
| 1. novice wins over 50% | **passes**: 78% [74, 81] | **passes**: 79% [75, 82] |
| 1a. the aim of 55 to 75% | **missed by 3 points**: 78% (73% on search) | **missed by 4**: 79% (76% on search) |
| 2. FF within 15 points of FC and under 50% | **passes**: 16% against 7%, 9 points | **passes**: 11% against 7%, 4 points |
| 2, as `compare.ts` marks it by default (FF / FC at most 1.25) | **fails**: 2.32 | **fails**: 1.69 |
| 3. both act on over 50% of turns | **passes**: 77% | **passes**: 78% |
| 4. no unfinished run, no free Flee loop | **passes**: 0 unfinished in 2,100 confirm runs, longest 44 turns | **passes**: 0 unfinished, longest 40 |
| 5. not a walkover | **passes on the win rate, weak on the floors**: under 85%, but the novice Flees 2 to 8% of turns on floors 3 to 5; the pressure is Floor 2 (14%) and the Roof (25%) | the same: 3 to 7%, 13%, 23% |
| second player wins over 50% | **passes on the point, not on the interval**: 58% [48, 67] | **passes**: 79% [70, 86] |
| second player at 55% or more of 100 | **passes**: 58 | **passes**: 79 |
| second player wins at least as often as the novice | **fails**: 58% against 78% | **passes**: 79% against 79% |
| first-game level (secondary) | 53% [49, 58]: over half on the point, not on the interval | 51% [46, 55] |
| careful level under about 85 to 88% (secondary) | 85% [82, 88] | 85% [82, 88] |
| few and small changes (secondary) | a-numbers plus one rule, with Floor 5 and the Roof lower than a-numbers | one more rule on top |

Said plainly:

- Both files pass targets 1 to 4 and the second player's 55%. e-combined's second-player pass is narrow:
  58 of 100, with a lower bound of 48. e-combined-gone's is not narrow.
- The novice is 3 to 4 points over the 55 to 75 aim on confirm. The search figure was 73%; the Roof at 10
  and 10 would have been 58% on search (section 5), and nothing was moved after the confirm.
- The chain passes the 15-point band and fails the 1.25 ratio, as every rule set in this search has. With
  FC at 7% the ratio asks for FF under 9%.
- A novice pair is not pressed between Floor 2 and the Roof. The game is decided by one stab at 9 and 9:
  all but 2 of the 110 novice losses on confirm are on the Roof. The second player is pressed on every
  floor (20 to 26% Flees on floors 2 to 5). The first-game level is pressed too (21 to 31%).
- "Both players Exhaust 30" is one stab in all but name, and not quite in name: of 500 novice search runs
  139 missed the first stab, 30 of those pairs had more than 30 cards each and tried again, and 6 won.

## 5. Tipping points

One thing moved at a time from e-combined. Novice level `novice`, 300 runs, seeds 12000-12299; e-combined
itself is 72% on those 300 (73% on all 500). Second player, 40 runs, seeds 12040-12079, where e-combined
itself wins 65% (26 of 40). The file's own value in bold.

**The Roof's number, with Exhaust 30.**

| The Supreme Commander | novice wins | Roof Flee share | FF / FC | second wins (40) |
|---|---|---|---|---|
| 11 and 11 | 43% [38, 49] | 62% | 19 / 8 | |
| 10 and 10 | 58% [52, 63] | 48% | 18 / 8 | 50% |
| **9 and 9** | 72% [67, 77] | 32% | 16 / 7 | 65% |
| 8 and 8 | 83% [78, 87] | 21% | 15 / 6 | |

**The Roof's Flee line, at 9 and 9.** The second player is the same at every value from 10 up.

| Both players Exhaust | 5 (printed) | 10 | 15 | 20 | 25 | **30** | 60 |
|---|---|---|---|---|---|---|---|
| novice wins | 100% | 97% | 90% | 87% | 77% | 72% | 73% |
| FF / FC | 15 / 7 | 16 / 7 | 17 / 7 | 17 / 7 | 19 / 7 | 16 / 7 | 14 / 7 |

At a-numbers' thresholds, with the hand rule and the Roof at 10 and 10, all four levels (200 runs):
Exhaust 20, first-game 47%, novice 79%, regular 82%, careful 88%; Exhaust 25, 38 / 70 / 73 / 80; Exhaust
30, 37 / 64 / 63 / 73.

**Floor 5.**

| Floor 5 | novice wins | Floor 5 Flee share | FF / FC | second wins (40) |
|---|---|---|---|---|
| x0.5 | 76% | 20% | 25 / 10 | |
| rooms x0.5, Comrade Black x0.35 | 74% | 8% | 14 / 8 | 50% |
| x0.4 (a-numbers) | 79% | 4% | 15 / 7 | 55% |
| **x0.35** | 72% | 2% | 16 / 7 | 65% |
| x0.3 | 75% | 2% | 16 / 7 | |

Keeping Floor 5's asks at or above Floor 4's means Floor 5 rooms at x0.5 (8 to 10 of one stat, 8 and 8,
9 and 9, against Floor 4's 7 to 10 and 7 and 7). It costs the novice nothing. It costs the second player
15 points on these 40 seeds (50% against 65%), and with the Roof at 10 and 10 and Comrade Black at 10 and
6 it won 38% of 40 on seeds 12000-12039. The file does not keep it.

**Floors 2 to 4.**

| change | novice wins | Flee share on that floor | FF / FC | second wins (40) |
|---|---|---|---|---|
| Floor 2 as printed | 71% | 50% | 46 / 14 | |
| Floor 2 x0.9 | 73% | 30% | 27 / 10 | 50% |
| **Floor 2 x0.8** | 72% | 14% | 16 / 7 | 65% |
| Floor 3 x0.8 | 80% | 8% | 17 / 8 | |
| Floor 4 x0.8 | 76% | 17% | 22 / 9 | 57% |
| Floor 4 x0.6 | 77% | 3% | 16 / 6 | about 4 points more (71% against 67% of 100, Roof 9 and 9) |
| floors 2-4 at d-chain's x0.9, x0.9, x0.8 | 68% | 30 / 25 / 20 | 32 / 16 | |

Floor 2 as printed leaves the win rate alone and breaks the chain: 46% after a Flee against 14%.

**The rules.**

| change | novice wins | FF / FC | second wins (40) |
|---|---|---|---|
| **e-combined** | 72% | 16 / 7 | 65% |
| hand kept on a Flee (today's rule) | 78% | 31 / 8 | 73% |
| hand discarded, Bad Stuff stays in hand | 78% | 24 / 7 | |
| empty Bad Stuff pool gives nothing (today's rule) | 72%, no unfinished run | 15 / 7 | |
| Heavy Exhausts 0 | 83% | 14 / 6 | 65% of 100 at a-numbers' Floor 5 and the Roof at 10 and 10, against 48% |

The hand rule is what passes the chain: without it the gap is 23 points. It does not raise the win rate
here, because the Roof is one stab either way.

## 6. The lettered alternatives

Each on top of e-combined. Novice 300 runs (seeds 12000-12299), second 40 runs (seeds 12040-12079).

| | alternative | novice wins | FF / FC | Flee share 2 / 3 / 4 / 5 / Roof | turns | second wins |
|---|---|---|---|---|---|---|
| | e-combined | 72% [67, 77] | 16 / 7 | 14 / 4 / 7 / 2 / 32 | 26.4 | 65% |
| a | a Fled Room leaves the floor (`fledRoom: removed`): e-combined-gone | 76% [71, 80] | 11 / 7 | 13 / 5 / 8 / 3 / 27 | 25.5 | 68% (79% of 100 on confirm) |
| b | the team chooses the Stairwell after 2 rooms Cleared (`stairwell: chosen`, `stairwellAfterCleared: 2`) | 75% [70, 80] | 15 / 8 | 15 / 5 / 9 / 3 / 27 | 25.7 | 60% |
| a + b | both | 75% [69, 79] | 9 / 8 | 13 / 5 / 9 / 3 / 27 | 25.0 | not run |
| c1 | no Stairwell can be Fled, one stab each, Stairwell shuffled in as today; the Roof's Flee line as printed | 58% [53, 64] | 18 / 6 | 13 / 4 / 9 / 3 / 24 | 32.5 | 57% |
| c2 | c1 with the chosen Stairwell, no gate | 56% [51, 62] | 16 / 6 | 12 / 3 / 8 / 3 / 27 | 30.7 | 53% |
| c3 | b-stairwell-noflee as committed, plus the hand rule | 74% [68, 80] of 200 | 21 / 7 | 14 / 8 / 5 / 14 / 16 | 30.1 | 72% of 140 |

- **a** is the alternative file. For the novice it trims the chain and nothing else. For the second player
  it is worth 3 points on 40 search runs and 21 on the 100 confirm runs.
- **b** changes nothing measurable for either player at these thresholds.
- **c1, c2**: one stab at every boss with e-combined's numbers. The novice's losses move to Sexy Blob (30
  of 300 runs) and Comrade Black (25): 14 of one stat and 9 and 6 are too much for one stab. Both players
  stay over 50% on the point; neither is clear of it.
- **c3** passes every target on the search seeds (novice 74%, 14 points of chain, second 72%) and is the
  designer's own #344 with one line added. Its first-game level wins 27% of 200, and 42 of those 200 runs
  end at Floor 1's boss. It was not confirmed: the brief allowed one alternative file, and the first-game
  figure decided it.

## 7. Questions for the designer

**A. "When you Flee, discard your hand."** As d-chain's question A. Here: with it 16 / 7, without it
31 / 8, win rate the same.

**B. One stab at the Roof.** (a) "Both players Exhaust 30", as here: novice 72%. (b) Exhaust 25: 77%.
(c) Exhaust 20: 87%. (d) the printed Exhaust 5: 100%, and the second player then gets a second try.
There is no switch for "the Roof alone cannot be Fled, and a miss loses the run"; `stairwellFlee:
forbidden` covers every Stairwell and `roofFlee` can only exempt the Roof. That switch would say (a) in
the designer's own words from #344. It was not built.

**C. The Roof's number.** Section 5: 43 / 58 / 72 / 83% at 11 / 10 / 9 / 8.

**D. Floor 5 asking less than Floor 4.** Section 5. Is the second player's thin deck a line of play the
game should carry? If not, Floor 5 rooms can go back to x0.5 at no cost to the novice.

**E. Where a Fled Room goes.** Alternative a.

**F. Heavy.** Not proposed. It is the keyword behind most of the second player's floor losses (section 2).

## 8. Three seeds to replay (e-combined, novice at level novice)

- **12007, a typical win.** 28 turns. One Flee, at Comrade Black with 5 and 9 against 9 and 6; back the
  next turn, then the Roof on the first stab with 10 and 11.
- **12050, a typical loss.** 25 turns, one Flee on Floor 1, no trouble on floors 2 to 5, then 7 and 8
  against 9 and 9 on the Roof and Gray is Down to the Exhaust 30.
- **12073, the closest finish.** Misses the Roof with 3 and 3, both characters survive the Exhaust 30 with
  8 and 6 cards left, and the next hand makes exactly 9 and 9.

```
T="app/node_modules/.bin/tsx --tsconfig app/tsconfig.json"
$T app/src/cli/lab/batch.ts --ruleset e-combined --player novice --seeds 1 --from 12073 --jobs 1 --out runs/lab/e-combined-12073 --save-runs 1
```

## 9. Not done

- No engine change. The one request is the Roof-only no-Flee switch in question B.
- The `strong` player was not run.
- The alternatives in section 6 other than a were measured on search seeds only.
- The second player's tipping points are 40 runs each (an interval of about 15 points either side); only
  e-combined, e-combined-gone and the a-numbers-thresholds variants in section 2 have 100 or more.
- #361's Good Stuff pool was not laid over this set.
