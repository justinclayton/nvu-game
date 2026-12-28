# Held-out check of the rule-set search

An independent check: the checker built and tuned nothing, and ran each rule set as committed
(commit 10a6739f) on seeds no builder has seen.

- **Seeds.** 400 distinct random integers between 1,000,000 and 2,000,000,000, drawn once with
  `crypto.randomInt`. The list is kept outside the repo and is not in any file here. The builders used
  1-500, 5001-5060, 10000-19999 and 770001-770010; none of those can be in the list.
- **Paired.** Every rule set and every player ran the same list: the four novice levels on all 400, the
  `second` player on the first 100, `strong:fast` on the first 40 (the four e-* sets only). 12,560 runs in
  41 batches, all with `batch.ts --seed-file ... --blind`. No batch failed.
- **Columns.** Wins with a 95% Wilson interval. FF is P(Flee | the turn before was a Flee), FC is
  P(Flee | the turn before was a Clear), in per cent. The last column asks whether the held-out win rate
  falls inside the builders' own 95% interval (given in brackets).
- **Summaries.** Each batch's `summary.json` is in `held-out/<ruleset>-<player>.json`. Each says
  `"seeds": "blind"` and none holds a seed.

## Which rule sets pass

Targets: the novice level wins over 50% with the interval's lower bound over 50%; FF under 50% and within
15 points of FC; both act on over 50% of turns; no unfinished run; the second player wins over 50%.

Pass every target on held-out seeds under both the novice and the second player:

- **e-combined**
- **e-combined-gone**
- **e-stairwell**

For all three the second player's lower bound is over 50% as well (52%, 66%, 70%). e-combined's is the
narrow one: 62 of 100, lower bound 52.2%.

Do not pass:

- **e-noflee**: fails the chain target by 0.3 of a point (FF 21.0, FC 5.7, gap 15.3 against 15). Everything
  else passes, the second player included (75% [66, 82]). The miss is smaller than the noise in FF
  (interval 18.0 to 24.4), so this is a rule set sitting on the line, not one clearly over it.
- **d-chain**: fails the chain target by 0.2 of a point (gap 15.2) and the second player clearly (35% [26, 45]).
- **a-numbers**: fails the chain target for the novice (FF 51.9, gap 42.7). The second player passes.
- **b-stairwell-noflee**: fails the chain target for the novice (FF 48.0, gap 41.2). The second player passes.
- **baseline**: fails everything but "no unfinished run".

## Against the targets

| rule set | novice wins > 50%, lower bound > 50% | FF < 50% and within 15 of FC (novice) | both act > 50% (novice) | 0 unfinished (every player run) | second wins > 50% | second's lower bound > 50%? | second: chain, both act, unfinished |
|---|---|---|---|---|---|---|---|
| e-combined | pass: 78% [73, 82] | pass: FF 14.6, FC 6.7, gap 7.9 | pass: 77% | pass: 0 in 6 batches | pass: 62% [52, 71] | yes | pass: FF 15.6, FC 20.2, both act 84%, 0 unfinished |
| e-combined-gone | pass: 80% [76, 83] | pass: FF 10.2, FC 6.6, gap 3.6 | pass: 77% | pass: 0 in 6 batches | pass: 75% [66, 82] | yes | pass: FF 15.9, FC 15.0, both act 87%, 0 unfinished |
| e-stairwell | pass: 77% [73, 81] | pass: FF 10.7, FC 7.1, gap 3.6 | pass: 78% | pass: 0 in 6 batches | pass: 79% [70, 86] | yes | pass: FF 10.1, FC 14.6, both act 88%, 0 unfinished |
| e-noflee | pass: 73% [69, 77] | **fail**: FF 21.0, FC 5.7, gap 15.3 | pass: 79% | pass: 0 in 6 batches | pass: 75% [66, 82] | yes | pass: FF 15.5, FC 20.6, both act 87%, 0 unfinished |
| d-chain | pass: 75% [71, 79] | **fail**: FF 34.3, FC 19.1, gap 15.2 | pass: 74% | pass: 0 in 5 batches | **fail**: 35% [26, 45] | **no** | pass: FF 28.8, FC 24.8, both act 81%, 0 unfinished |
| a-numbers | pass: 76% [71, 79] | **fail**: FF 51.9, FC 9.2, gap 42.7 | pass: 72% | pass: 0 in 5 batches | pass: 62% [52, 71] | yes | pass: FF 20.1, FC 20.4, both act 83%, 0 unfinished |
| b-stairwell-noflee | pass: 68% [63, 72] | **fail**: FF 48.0, FC 6.8, gap 41.2 | pass: 75% | pass: 0 in 5 batches | pass: 82% [73, 88] | yes | pass: FF 18.6, FC 19.7, both act 85%, 0 unfinished |
| baseline | **fail**: 0% [0, 1] | **fail**: FF 76.2, FC 38.0, gap 38.3 | **fail**: 44% | pass: 0 in 2 batches | **fail**: 0% [0, 4] | **no** | **fail**: FF 50.1, FC 28.3, both act 77%, 0 unfinished |

"0 unfinished" counts unfinished and aborted runs in every batch run for the rule set. The last column
applies the chain, both-act and unfinished targets to the second player's own turns.

## Predictions that did not hold

Win rates outside the builders' interval:

- e-combined, `novice:careful`: 81% [76, 84] (322/400) against 85% [82, 88]. Lower than predicted.
- e-combined-gone, `novice:careful`: 79% [75, 83] (317/400) against 85% [82, 88]. Lower than predicted.
- e-combined-gone, `novice:first-game`: 57% [52, 62] (227/400) against 51% [46, 55]. Higher than predicted.
- b-stairwell-noflee, `second`: 82% [73, 88] (82/100) against 70% [60, 78]. Higher than predicted.

In each of the four the builders' point is also outside the held-out interval. None changes a target
verdict.

Turn figures outside the held-out interval, all by about a point:

- e-noflee, novice: FC 5.7% [5.3, 6.2] against the builders' 7%. This is what puts the gap at 15.3.
- b-stairwell-noflee, novice: FC 6.8% [6.3, 7.3] against 8%.
- baseline, novice: FF 76.2% [75.4, 77.1] against 78%.

Chain verdicts that differ from the builders' confirm seeds: d-chain's gap was 14 there (a pass) and is
15.2 here (a fail by 0.2). FF and FC themselves are inside the intervals (34.3 against 34, 19.1 against 20).

Everything else held: every novice-level win rate, every second-player win rate but b-stairwell-noflee's,
and FF, FC and both-act for e-combined, e-combined-gone and e-stairwell.

## Not predicted, worth seeing

- **`strong:fast` does worse than the novice on every e-* set** (40 runs each, wide intervals): e-combined
  70% [55, 82], e-combined-gone 63% [47, 76], e-stairwell 53% [37, 67], e-noflee 18% [9, 32]. Its FF is 36
  to 51 and both act on 50 to 56% of its turns. The targets do not name this player.
- **e-noflee and b-stairwell-noflee are hard on a first game**: `novice:first-game` wins 24% [20, 29] and
  20% [16, 24], against 52 to 57% on the other three e-* sets.
- **The careful level is not the best level** on e-combined (81% against regular's 82%), e-combined-gone
  (79% against 83%) and e-noflee (80% against 83%). On e-stairwell it is (86%).
- e-stairwell's second player had not been measured: 79% [70, 86] (79/100).

## Not run

- Baseline ran only `novice:novice` (400) and `second` (100), as planned.
- `strong:fast` ran only on the four e-* sets, on the first 40 seeds (0.5 to 1.0 s a run, so no cut to 20).
- d-chain-gone, c-laststand, c-laststand-out, b-stairwell, a-numbers-gs361 and gs361 were not in the list
  and were not run.

## Per rule set

### e-combined @7a78f6e6d940

When you Flee, discard your hand; A's thresholds with Floor 5 x0.35; the Roof 9 and 9, one stab. Builders' figures: confirm seeds 12500-12999.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:first-game | 400 | 52% [47, 57] (207/400) | 30 | 20 | 72% | 27.6 | 47 | 0 | yes (53% [49, 58]) |
| novice:novice | 400 | 78% [73, 82] (311/400) | 15 | 7 | 77% | 25.7 | 39 | 0 | yes (78% [74, 81]) |
| novice:regular | 400 | 82% [78, 85] (327/400) | 12 | 3 | 71% | 27.8 | 37 | 0 | yes (83% [79, 86]) |
| novice:careful | 400 | 81% [76, 84] (322/400) | 11 | 3 | 65% | 29.7 | 37 | 0 | **no** (85% [82, 88]) |
| second | 100 | 62% [52, 71] (62/100) | 16 | 20 | 84% | 33.1 | 44 | 0 | yes (58% [48, 67]) |
| strong:fast | 40 | 70% [55, 82] (28/40) | 41 | 23 | 54% | 30.8 | 47 | 0 | no builders' figure |

Novice level, turn figures: FF 14.6% [12.1, 17.6] (93/637) against the builders' 16%: inside the held-out interval; FC 6.7% [6.2, 7.2] (617/9258) against the builders' 7%: inside the held-out interval; both act 77.4% [76.5, 78.2] (7965/10295) against the builders' 77%: inside the held-out interval.


### e-combined-gone @fa04a44f3841

e-combined, and a Fled Room leaves the floor. Builders' figures: confirm seeds 12500-12999.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:first-game | 400 | 57% [52, 62] (227/400) | 29 | 19 | 72% | 25.8 | 42 | 0 | **no** (51% [46, 55]) |
| novice:novice | 400 | 80% [76, 83] (319/400) | 10 | 7 | 77% | 25.1 | 35 | 0 | yes (79% [75, 82]) |
| novice:regular | 400 | 83% [78, 86] (330/400) | 10 | 3 | 72% | 27.4 | 37 | 0 | yes (81% [77, 84]) |
| novice:careful | 400 | 79% [75, 83] (317/400) | 13 | 2 | 64% | 29.4 | 36 | 0 | **no** (85% [82, 88]) |
| second | 100 | 75% [66, 82] (75/100) | 16 | 15 | 87% | 28.8 | 39 | 0 | yes (79% [70, 86]) |
| strong:fast | 40 | 63% [47, 76] (25/40) | 36 | 24 | 56% | 28.1 | 37 | 0 | no builders' figure |

Novice level, turn figures: FF 10.2% [8.0, 12.9] (60/590) against the builders' 11%: inside the held-out interval; FC 6.6% [6.1, 7.1] (595/9049) against the builders' 7%: inside the held-out interval; both act 77.2% [76.4, 78.1] (7755/10039) against the builders' 78%: inside the held-out interval.


### e-stairwell @d80c4a962abf

e-combined-gone, and the team chooses when to go to the Stairwell (after 2 rooms Cleared). Builders' figures: search seeds only, 300 runs; interval computed here from 225/300.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:first-game | 400 | 54% [49, 59] (216/400) | 29 | 21 | 73% | 26.0 | 45 | 0 | no builders' figure |
| novice:novice | 400 | 77% [73, 81] (309/400) | 11 | 7 | 78% | 25.1 | 33 | 0 | yes (75% [70, 80]) |
| novice:regular | 400 | 81% [77, 85] (324/400) | 8 | 4 | 70% | 27.0 | 36 | 0 | no builders' figure |
| novice:careful | 400 | 86% [82, 89] (342/400) | 6 | 3 | 64% | 29.0 | 36 | 0 | no builders' figure |
| second | 100 | 79% [70, 86] (79/100) | 10 | 15 | 88% | 29.4 | 40 | 0 | no builders' figure |
| strong:fast | 40 | 53% [37, 67] (21/40) | 38 | 21 | 53% | 29.4 | 37 | 0 | no builders' figure |

Novice level, turn figures: FF 10.7% [8.5, 13.4] (66/618) against the builders' 9%: inside the held-out interval; FC 7.1% [6.6, 7.6] (640/9030) against the builders' 8%: inside the held-out interval.


### e-noflee @c0c9a0a38d0a

#344 with the 23 Dec note (the Stairwell cannot be Fled), and when you Flee, discard your hand. Builders' figures: search seeds only, novice 200 runs; interval computed here from 148/200; the others had no interval.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:first-game | 400 | 24% [20, 29] (97/400) | 34 | 18 | 74% | 20.4 | 47 | 0 | no interval given (27%); their point is inside the held-out interval |
| novice:novice | 400 | 73% [69, 77] (293/400) | 21 | 6 | 79% | 28.3 | 41 | 0 | yes (74% [68, 80]) |
| novice:regular | 400 | 83% [79, 86] (332/400) | 19 | 4 | 71% | 32.9 | 43 | 0 | no builders' figure |
| novice:careful | 400 | 80% [76, 84] (321/400) | 26 | 3 | 66% | 34.9 | 45 | 0 | no builders' figure |
| second | 100 | 75% [66, 82] (75/100) | 15 | 21 | 87% | 30.9 | 40 | 0 | no interval given (72%); their point is inside the held-out interval |
| strong:fast | 40 | 18% [9, 32] (7/40) | 51 | 26 | 50% | 20.3 | 38 | 0 | no builders' figure |

Novice level, turn figures: FF 21.0% [18.0, 24.4] (129/614) against the builders' 21%: inside the held-out interval; FC 5.7% [5.3, 6.2] (586/10288) against the builders' 7%: **outside** the held-out interval.


### d-chain @f7306b685c6d

When you Flee, discard your hand; thresholds cut by floor (x0.9, x0.9, x0.8, x0.5, Roof x1/3). Builders' figures: confirm seeds 19500-19999.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:first-game | 400 | 30% [26, 35] (120/400) | 52 | 40 | 58% | 33.8 | 62 | 0 | yes (28% [24, 32]) |
| novice:novice | 400 | 75% [71, 79] (300/400) | 34 | 19 | 74% | 32.5 | 51 | 0 | yes (71% [67, 75]) |
| novice:regular | 400 | 87% [83, 90] (348/400) | 25 | 11 | 77% | 32.6 | 51 | 0 | yes (86% [83, 89]) |
| novice:careful | 400 | 89% [86, 92] (357/400) | 22 | 9 | 75% | 33.6 | 46 | 0 | yes (89% [86, 91]) |
| second | 100 | 35% [26, 45] (35/100) | 29 | 25 | 81% | 33.5 | 43 | 0 | yes (29% [21, 39]) |

Novice level, turn figures: FF 34.3% [32.5, 36.1] (939/2739) against the builders' 34%: inside the held-out interval; FC 19.1% [18.3, 19.9] (1884/9871) against the builders' 20%: inside the held-out interval.


### a-numbers @2b2a5ac3b7e5

Thresholds cut to what the decks make: Floor 2 x0.8, Floors 3-4 x0.7, Floor 5 x0.4, Roof 11 and 11. Builders' figures: confirm seeds 14000-14399.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:first-game | 400 | 46% [41, 50] (182/400) | 56 | 24 | 63% | 32.0 | 70 | 0 | yes (41% [37, 46]) |
| novice:novice | 400 | 76% [71, 79] (302/400) | 52 | 9 | 72% | 28.1 | 47 | 0 | yes (74% [69, 78]) |
| novice:regular | 400 | 83% [79, 87] (333/400) | 59 | 5 | 69% | 29.5 | 58 | 0 | yes (85% [81, 88]) |
| novice:careful | 400 | 91% [88, 94] (365/400) | 51 | 3 | 65% | 30.5 | 42 | 0 | yes (92% [88, 94]) |
| second | 100 | 62% [52, 71] (62/100) | 20 | 20 | 83% | 32.8 | 45 | 0 | yes (62% [52, 71]) |

Novice level, turn figures: FF 51.9% [49.5, 54.4] (829/1597) against the builders' 52%: inside the held-out interval; FC 9.2% [8.6, 9.8] (850/9251) against the builders' 9%: inside the held-out interval.


### b-stairwell-noflee @8ab719bb73e2

#344 with the 23 Dec note: choose when to face the Stairwell, and it cannot be Fled (one stab). Builders' figures: confirm seeds 16000-16399.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:first-game | 400 | 20% [16, 24] (78/400) | 51 | 19 | 70% | 19.6 | 52 | 0 | yes (21% [18, 26]) |
| novice:novice | 400 | 68% [63, 72] (272/400) | 48 | 7 | 75% | 29.1 | 53 | 0 | yes (64% [59, 69]) |
| novice:regular | 400 | 80% [75, 83] (318/400) | 50 | 4 | 68% | 33.5 | 52 | 0 | yes (77% [72, 81]) |
| novice:careful | 400 | 82% [78, 86] (329/400) | 51 | 3 | 64% | 35.5 | 52 | 0 | yes (79% [75, 83]) |
| second | 100 | 82% [73, 88] (82/100) | 19 | 20 | 85% | 31.2 | 40 | 0 | **no** (70% [60, 78]) |

Novice level, turn figures: FF 48.0% [45.0, 50.9] (521/1086) against the builders' 49%: inside the held-out interval; FC 6.8% [6.3, 7.3] (687/10135) against the builders' 8%: **outside** the held-out interval.


### baseline @12a166cea566

Today's rules and cards, unchanged. Builders' figures: confirm seeds 14000-14399.

| player | n | wins, 95% Wilson | FF | FC | both act | turns mean | turns max | unfinished | held-out wins inside the builders' interval? |
|---|---|---|---|---|---|---|---|---|---|
| novice:novice | 400 | 0% [0, 1] (0/400) | 76 | 38 | 44% | 41.2 | 1030 | 0 | yes (0% [0, 1]) |
| second | 100 | 0% [0, 4] (0/100) | 50 | 28 | 77% | 30.3 | 42 | 0 | yes (0% [0, 4]) |

Novice level, turn figures: FF 76.2% [75.4, 77.1] (7043/9239) against the builders' 78%: **outside** the held-out interval; FC 38.0% [36.8, 39.1] (2573/6779) against the builders' 37%: inside the held-out interval.

