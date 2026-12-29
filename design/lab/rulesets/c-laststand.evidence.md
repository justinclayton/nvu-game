# Evidence for `c-laststand` and `c-laststand-out`

Two rule sets built around the archive's last stand (ticket 17 as amended) and
Down-for-the-floor (ticket 14, Answer of 2026-08-29). Nothing here is ruled.
Search seeds 17000–17999, confirm seeds 18000–18999 (run once, after the files
were fixed). Players: `novice` at four levels, and the independent `second`.
Intervals are Wilson 95%.

- **`c-laststand`** (the pick): last stand, Bad Stuff fix, thresholds floors
  2–3 ×0.8, floor 4 ×0.7, floor 5 ×0.5, Roof ×0.4.
- **`c-laststand-out`** (the alternative): the same, plus Down is out for the
  floor and the survivor takes both shares of a punishment.

## What the two rule sets do (confirm, seeds 18000+)

| rule set | player | runs | win % | ended on floor (6 = Roof) | Flee share by floor 1 / 2 / 3 / 4 / 5 / Roof | P(Flee\|Flee) | P(Flee\|Clear) | both act | turns/run (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice | 400 | 0.0 [0.0, 1.0] | 2:19 3:149 4:113 5:119 | 6 / 73 / 55 / 59 / 88 / – | 77.1 | 39.6 | 41.8 | 41.3 (1293) | 0 |
| c-laststand | first-game | 400 | 26.2 [22.2, 30.8] | 2:5 3:38 4:20 5:72 6:265 | 15 / 33 / 37 / 37 / 52 / 92 | 59.1 | 32.2 | 56.4 | 37.3 (62) | 0 |
| c-laststand | **novice** | 400 | **63.5 [58.7, 68.1]** | 3:4 5:14 6:382 | 6 / 21 / 13 / 11 / 28 / 82 | 57.2 | 14.3 | 68.2 | 33.7 (53) | 0 |
| c-laststand | regular | 400 | 69.5 [64.8, 73.8] | 2:1 3:2 5:9 6:388 | 1 / 12 / 4 / 5 / 22 / 80 | 64.0 | 8.1 | 67.7 | 33.6 (50) | 0 |
| c-laststand | careful | 400 | 86.2 [82.5, 89.3] | 5:2 6:398 | 0 / 6 / 2 / 4 / 17 / 70 | 57.9 | 5.9 | 67.8 | 34.3 (55) | 0 |
| c-laststand | second | 100 | 43.0 [33.7, 52.8] | 3:4 4:10 5:38 6:48 | 1 / 29 / 23 / 15 / 31 / 36 | 21.3 | 21.8 | 83.8 | 30.3 (45) | 0 |
| c-laststand-out | first-game | 400 | 30.5 [26.2, 35.2] | 2:4 3:28 4:23 5:69 6:276 | 15 / 34 / 38 / 39 / 54 / 92 | 61.2 | 32.5 | 55.2 | 39.1 (69) | 0 |
| c-laststand-out | **novice** | 400 | **66.2 [61.5, 70.7]** | 3:3 5:11 6:386 | 6 / 21 / 13 / 11 / 29 / 83 | 58.2 | 14.4 | 68.1 | 34.0 (56) | 0 |
| c-laststand-out | regular | 400 | 70.0 [65.3, 74.3] | 2:1 3:2 5:7 6:390 | 1 / 12 / 4 / 5 / 22 / 81 | 65.5 | 8.1 | 67.4 | 33.9 (55) | 0 |
| c-laststand-out | careful | 400 | 87.2 [83.6, 90.2] | 5:1 6:399 | 0 / 6 / 2 / 4 / 17 / 71 | 58.7 | 5.9 | 67.8 | 34.4 (55) | 0 |
| c-laststand-out | second | 100 | 54.0 [44.3, 63.4] | 2:2 3:5 4:11 5:22 6:60 | 1 / 31 / 25 / 21 / 34 / 43 | 29.5 | 23.0 | 79.7 | 30.7 (42) | 0 |

Search (seeds 17000+) for comparison: `c-laststand` novice 59.5 [52.6, 66.1]
(200 runs), first-game 31.0, regular 75.0, careful 86.0, second 55.0
[39.8, 69.3] (40 runs); `c-laststand-out` novice 61.0 [54.1, 67.5], second
62.5 [47.0, 75.8] (40 runs). Confirm agrees with search for the novice. For
the second player the confirm figure (43.0) is 12 points under the search
figure, inside the search run's own wide interval: 40 runs was too few, and
the search figure was the optimistic end.

`compare.ts`, baseline against `c-laststand`, novice, confirm seeds: win rate
+63.5 points [+58.6, +68.1]; P(Flee after Flee) −19.9 points [−21.8, −17.9];
both act +26.4 points [+25.3, +27.5]; Flee chain ratio 1.95 → 4.00 (the ratio
rises because Flees after a Clear fell faster than Flees after a Flee).

## Targets, plainly

| target | `c-laststand` | `c-laststand-out` |
|---|---|---|
| 1. novice wins over 50% | **pass**: 63.5 [58.7, 68.1] | **pass**: 66.2 [61.5, 70.7] |
| 2. a Flee does not start a chain | **fail** for the novice: 57.2% after a Flee, 14.3% after a Clear. Off the Roof it is 43% against 12%. **Pass** for the second player: 21.3% against 21.8% | **fail** for the novice (58.2 / 14.4); second 29.5 / 23.0 |
| 3. both act on most turns | **pass**: novice 68.2%, second 83.8% | **pass**: 68.1%, 79.7% |
| 4. no stalled runs, no degenerate line | no stall in 2,100 confirm runs, or in about 4,000 search runs with last stand and Down ending the run. The second player empties its own hand into last stand on purpose (below) | **fail**: a stall exists (question F); none in the 1,700 confirm runs |
| 5. not a walkover | **pass**: novice 63.5; Flee share over 10% on every floor from 2 up | **pass** |
| second player wins at least as often as the novice | **fail**: 43.0 [33.7, 52.8] against 63.5 | **fail**, less badly: 54.0 [44.3, 63.4] against 66.2 |

The Roof is one room that comes straight back when Fled, so on the Roof every
turn after a Flee faces the same card: 85% of the novice's Roof turns after a
Flee are Flees. No threshold in the band fixes target 2: Roof 10/10 brings
P(Flee|Flee) to 45% and the novice's win rate to 91.5%.

## The numbers: tipping points

Novice at level `novice`, 200 runs each, seeds 17000–17199, measured with the
switches of `c-laststand-out` (at the chosen point `c-laststand` differs by 1.5
points). Each row moves one factor and keeps the others at the chosen values
(in bold).

| what moves | win % |
|---|---|
| floors 2–3: ×1.0 / ×0.9 / **×0.8** / ×0.7 | 40.0 / 64.5 / **61.0** / 61.0 |
| floor 4: ×1.0 / ×0.9 / ×0.8 / **×0.7** / ×0.6 | 35.0 / 58.0 / 56.5 / **61.0** / 68.0 |
| floor 5: ×0.7 / ×0.6 / **×0.5** / ×0.4 | 18.5 / 57.0 / **61.0** / 66.0 |
| Roof, The Supreme Commander: 15/15 / 14/14 / **12/12** / 11/11 / 10/10 | 20.5 / 30.0 / **61.0** / 77.5 / 91.5 |

- Floors 2–3 at ×0.9 win as often as at ×0.8; ×0.8 was kept because the Flee
  share on floors 2–3 is 18% and 10% there, against 41% and 32% at ×0.9.
- Floor 5 at ×0.5 rather than ×0.6 is for the second player: at ×0.6 it wins
  50.0% of 40 and 13 of its runs end on floor 5; at ×0.5, 62.5% of 40 and 8.
- With today's thresholds no switch wins a single run: 0 of 100 for each of 21
  combinations of the switches below.

## The questions, lettered, with the evidence per reading

Unless a row says otherwise: thresholds floors 2–3 ×0.8, floor 4 ×0.7, floor 5
×0.6, Roof ×0.4, Bad Stuff fix on; novice 200 runs, second 40 runs, seeds
17000+. With 200 runs a difference under about 10 points is noise; with 40,
under about 20.

**A. "When a character's deck is empty": which piles?** (ticket 17, amended
2026-08-25, against today's Empty Deck reshuffle)

| reading | novice win % | second win % | last stands per run (novice / second) |
|---|---|---|---|
| a. no last stand (today) | 49.0 | 20.0 | – |
| b. deck and discard pile both empty, Exhaust read as today | 54.0 | 35.0 | 0.8 / 9.6 |
| c. deck pile empty, Exhaust read as today | 52.5 | 42.5 | 5.7 / 20.2 |
| b with "any Exhaust owed is Down" | 50.0 | 15.0 | 0.6 / 7.1 |
| c with "any Exhaust owed is Down" | **24.0** | **2.5** | 4.3 / 17.4 |

Under c a character is in last stand every time the deck pile runs out, from
floor 1 on, and a Flee on that turn is a Down. Read with the ruling's own
Exhaust clause it halves the novice's win rate. The pick is b.

**B. "Down when something would Exhaust a card from their empty deck": any
Exhaust, or only when out of cards?** At the final thresholds, with Down-for-
the-floor: as written (any Exhaust) novice 57.0, second 47.5; as today
(Exhaust from hand) novice 61.0, second 62.5. Same direction in every pair
measured, never outside noise for the novice. The pick is "as today": the
second player loses 15 to 20 points under the other reading.

**C. What shuffles back on a Clear: the play zone, or hand and play zone?**
Novice 54.0 either way. Second 35.0 (play zone) against 12.5 (hand and play
zone). The pick is the play zone only.

**D. The exit cost** (ticket 07: 2 cards).

| exit cost | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| novice win % | 53.0 | 54.5 | 54.0 | 54.0 |
| second win % | 35.0 | – | 35.0 | 22.5 |
| second: cards Exhausted / shuffled back per survived last stand | 0 / 2.8 | – | 1.6 / 1.0 | 1.9 / 0.4 |

The novice cannot tell the costs apart. No cost, 0 included, turned last
stand into a way to win for either player. The pick keeps 2.

**E. Down ends the run, or is out for the floor; and whose share does the
survivor take?**

| reading | novice win % | second win % | floors with one character out that were then cleared (novice / second) |
|---|---|---|---|
| a. run lost (today), no last stand | 49.0 | 20.0 | – |
| b. out for the floor, no last stand | 50.0 | 22.5 | 2 of 102 / 4 of 35 |
| a with last stand | 54.0 | 35.0 | – |
| b with last stand, the Down share skipped | 55.5 | 50.0 | 8 of 97 / 40 of 60 |
| b with last stand, the survivor takes both shares | 57.0 | 50.0 | 8 of 94 / 41 of 61 |

Confirm, `c-laststand-out`: novice 11 of 146 such floors cleared (8%), second
95 of 141 (67%); 43 of the second player's 54 wins had a character out at
some point, 11 of the novice's 265.

**F. A stall under Down-for-the-floor.** A lone survivor who holds Hit 'n Run
(and under "both shares", Second Wind as well) puts back each turn the cards a
`Flee: Exhaust 1` room takes, and can Flee it for ever. Seen twice in about
10,000 novice runs with Down-for-the-floor (seed 17011 with reading A-c and the share
skipped; seed 17157 with exactly the switches of `c-laststand-out` and floors
2–3 at ×0.9), never in 7,500 runs without it. It wins nothing; the run never
ends. Options: a. leave Down as the end of the run (`c-laststand`); b. rule
that a lone survivor cannot Flee twice running; c. change the two cards. No
engine switch exists for b or c, and none was written.

**G. The Bad Stuff stall** (machine-found: a Flee that only hands out Bad
Stuff is free once the pool is empty). Under today's rules seed 17131 never
ends: 1,197 turns Fleeing Regular Monster 2 on floor 2. At the final
thresholds (novice, 200 runs, switches of `c-laststand-out`):

| reading | win % | longest run (turns) | unfinished |
|---|---|---|---|
| a. nothing (today) | 60.0 | 62 | 0 |
| b. Exhaust 1 for each Bad Stuff not to be had | 61.0 | 54 | 0 |
| c. reshuffle the Scrapped Bad Stuff | 63.5 | 65 | 0 |
| d. both | 59.5 | 61 | 0 |

No reading changes the win rate. The pick is b: one sentence, and the only
one that closes the stall by construction without undoing "nothing ever
leaves the Scrapyard".

## The two warnings in the tickets, checked

**Ticket 17: "reaching zero deliberately becomes a play".** Confirm,
`c-laststand`:

| | novice (400 runs) | second (100 runs) |
|---|---|---|
| last stands begun, per run | 0.67 | 8.36 |
| begun during Play, by the character's own plays | 46% | 95% |
| begun in a turn that ended in a Clear | 27% | 91% |
| survived | 20% | 77.5% |
| Down by Fleeing in last stand | 139 | 49 |
| wins that passed through a last stand | 46 of 254 | 43 of 43 |
| cards Exhausted as exit cost / shuffled back, per survival | 1.6 / 0.4 | 1.5 / 0.7 |

The second player does what the ticket feared: it plays its hand out on rooms
it is about to clear, eight times a run. The exit cost holds: each survival
costs it 1.5 cards and returns 0.7, and its win rate did not rise when the
cost was 0. The novice does not do it at all: three in four of its last
stands end the same turn in a Flee and a Down.

**Ticket 14: "every room punishment falls on the survivor ... that death
spiral".** For the novice it is a death spiral: a floor with one character
out is cleared 2% of the time without last stand and 8% with it, and Down-
for-the-floor is worth 0 to 3 points of win rate. For the second player the
survivor is in last stand almost at once, plays free, and clears the floor
67% of the time.

## How much rests on how the players handle last stand

- The novice's result rests on the thresholds. Without last stand, at the
  final thresholds, it wins 53.5% [46.6, 60.3] of 200; with it 59.5%
  [52.6, 66.1]. Last stand is worth about 6 points to it, inside the noise.
- The second player's result rests on last stand. At the final thresholds it
  wins 37.5% of 40 without it, 55.0% of 40 with it (43.0% of 100 on confirm),
  and 62.5% of 40 with Down-for-the-floor as well (54.0% of 100 on confirm).
- Neither player was written for last stand. The novice does not know that a
  Flee in last stand is a Down, which is 95% of its Downs in that state; a
  pair at a table would. The second player finds the free plays by search,
  not by intent. A player who plans for last stand is not measured here.

## Seeds worth replaying (`c-laststand`, novice)

`tsx --tsconfig app/tsconfig.json app/src/cli/lab/batch.ts --ruleset c-laststand --player novice --seeds 1 --from <seed> --jobs 1 --save-runs 1 --out <dir>`

- **18108**, a typical win: 32 turns (the median), no last stand, The Supreme
  Commander beaten on the second try.
- **18116**, a typical loss: 35 turns, reaches the Roof healthy, Flees the
  Commander six times, and Gray goes Down Fleeing in last stand on the seventh.
- **18228**, the closest finish: six Flees on the Roof, both characters enter
  last stand, and their free hands make exactly 12/12.
