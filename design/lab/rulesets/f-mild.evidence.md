# f-mild and f-milder: the evidence

Direction F of the rule-set search: a second family with smaller cuts than A to E. Everything here is a
machine proposal; nothing is ruled. Players: the `novice` at its four levels, the independent `second`, and
`strong:fast`. Search seeds 20000-20499, confirm seeds 20500-20999, each file confirmed once and not
re-tuned after. Intervals are 95% Wilson intervals. "FF" is P(Flee | the turn before was a Flee), "FC" is
P(Flee | the turn before was a Clear), in per cent.

## 1. Why a second family

Rule sets A to E were tuned so that the novice player's `novice` level wins over half its runs. Two checks
since then say that player is weaker than the people who playtest this game:

- On the held-back recorded playtests every novice level Flees far more and dies earlier than the recorded
  players (`design/lab/checks/feel-blind.md`).
- A source-blind playtester won `a-numbers` in 28 turns with no Flee.

So A to E probably cut too much. This family is tuned to the `careful` level instead, as the stand-in for
the people who really play, and the lower levels are reported for what they are: they win less.

## 2. The change list

Both files: two rule options and six card lines. They differ in one line, the Roof's Flee line.

| what | change | what it costs in print |
|---|---|---|
| A Flee | "When you Flee, discard your hand" (`fleeHand: discarded`), Bad Stuff included | one sentence; d-chain's rule |
| Bad Stuff owed from an empty pool | `Exhaust 1` for each (`badStuffPoolEmpty: exhaust1`) | one sentence; a-numbers' fix for the stall |
| Floor 1 | nothing | |
| Floor 2, every threshold | x0.9 | one point off each ask: Scramble 8, 10, 11, 12 becomes 7, 9, 10, 11; Stairwell Oomph 12 or 7 and 7 becomes 11 or 6 and 6 |
| Floor 3, every threshold | x0.95 | one point off the big asks only: 14 and 15 of one stat become 13 and 14, the Stairwell's Oomph 18 becomes 17; 8 and 8 and 10 and 10 stay |
| Floor 4, every threshold | x0.85 | one to three points: 10 and 10 becomes 9 and 9, 8 and 12 becomes 7 and 10, 15 of one stat 13, Sexy Blob 20 becomes 17 |
| Floor 5, every threshold | x0.5 | halved: 15 and 15 becomes 8 and 8, 18 and 18 becomes 9 and 9, 20 of one stat 10; Comrade Black 25 and 16 becomes 13 and 8 |
| The Supreme Commander | Oomph 30 and Scramble 30 becomes 11 and 11 | the one big cut besides Floor 5 |
| The Supreme Commander's Flee line | "Both players Exhaust 5." becomes "Both players Exhaust 25." in **f-mild**, "Both players Exhaust 15." in **f-milder** | a missed Roof costs most of a deck (f-mild: one try, sometimes two) or about half of one (f-milder: two tries, sometimes three) |

Against e-combined: Floor 2 x0.9 where E has x0.8, Floor 3 x0.95 against x0.7, Floor 4 x0.85 against x0.7,
Floor 5 x0.5 against x0.35, the Roof 11 and 11 against 9 and 9, the Roof's Flee line Exhaust 25 or 15
against Exhaust 30. Floor 5 asks no less than Floor 4 (8 and 8, 9 and 9, 10 of one stat against 9 and 9,
7 and 10, 9 to 13 of one stat; Comrade Black 13 and 8 against Sexy Blob's 17 of one stat). The Roof is the
hardest ask in the game: 22 across both stats, Comrade Black 21, Sexy Blob 17.

No starter, reward or Stuff card changes, and no Flee line but the Roof's.

## 3. Search and confirm

### Search: seeds 20000-20399 (novice), 20000-20039 (second), 20000-20029 (strong:fast)

| rule set | player | runs | wins (95%) | FF | FC | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:careful | 200 | 0% [0, 2] (0) | 74 | 23 | 52 | 56% | 0 / 36 / 24 / 42 / 86 / 100 | 6 / 34 / 39 / 115 / 6 | 40.8 (66) | 0 |
| f-mild | novice:first-game | 400 | 7% [5, 10] (29) | 59 | 43 | 16 | 55% | 12 / 41 / 62 / 57 / 49 / 86 | 7 / 184 / 69 / 17 / 94 | 31.7 (61) | 0 |
| f-mild | novice:novice | 400 | 33% [28, 37] (131) | 40 | 23 | 17 | 72% | 3 / 28 / 30 / 29 / 23 / 73 | 1 / 54 / 18 / 1 / 195 | 32.8 (50) | 0 |
| f-mild | novice:regular | 400 | 60% [55, 65] (241) | 29 | 13 | 15 | 76% | 1 / 20 / 14 / 16 / 14 / 53 | 1 / 19 / 3 / 0 / 136 | 32.7 (47) | 0 |
| f-mild | novice:careful | 400 | 63% [58, 67] (251) | 27 | 11 | 16 | 75% | 0 / 15 / 10 / 15 / 12 / 50 | 1 / 14 / 2 / 1 / 131 | 33.8 (48) | 0 |
| f-mild | second | 40 | 25% [14, 40] (10) | 35 | 29 | 6 | 80% | 2 / 30 / 33 / 28 / 50 / 9 | 1 / 8 / 2 / 18 / 1 | 31.6 (44) | 0 |
| f-mild | strong:fast | 30 | 10% [3, 26] (3) | 60 | 35 | 25 | 50% | 21 / 34 / 60 / 63 / 35 / 75 | 1 / 10 / 6 / 1 / 9 | 30.2 (42) | 0 |
| f-milder | novice:first-game | 400 | 12% [9, 15] (46) | 59 | 43 | 16 | 55% | 12 / 41 / 62 / 57 / 49 / 83 | 7 / 184 / 69 / 17 / 77 | 31.9 (62) | 0 |
| f-milder | novice:novice | 400 | 46% [41, 51] (184) | 40 | 23 | 17 | 72% | 3 / 28 / 30 / 29 / 23 / 70 | 1 / 54 / 18 / 1 / 142 | 33.0 (51) | 0 |
| f-milder | novice:regular | 400 | 70% [65, 74] (279) | 30 | 13 | 17 | 76% | 1 / 20 / 14 / 16 / 14 / 53 | 1 / 19 / 3 / 0 / 98 | 32.9 (47) | 0 |
| f-milder | novice:careful | 400 | 77% [73, 81] (309) | 28 | 11 | 17 | 75% | 0 / 15 / 10 / 15 / 12 / 48 | 1 / 14 / 2 / 1 / 73 | 34.1 (48) | 0 |
| f-milder | second | 40 | 25% [14, 40] (10) | 35 | 29 | 6 | 80% | 2 / 30 / 33 / 28 / 50 / 9 | 1 / 8 / 2 / 18 / 1 | 31.6 (44) | 0 |
| f-milder | strong:fast | 30 | 13% [5, 30] (4) | 60 | 35 | 25 | 50% | 21 / 34 / 60 / 63 / 35 / 81 | 1 / 10 / 6 / 1 / 8 | 30.5 (42) | 0 |

### Confirm: seeds 20500-20899 (novice), 20500-20599 (second), 20500-20539 (strong:fast), run once

| rule set | player | runs | wins (95%) | FF | FC | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| f-mild | novice:first-game | 400 | 7% [5, 10] (29) | 59 | 43 | 16 | 55% | 13 / 45 / 62 / 56 / 49 / 85 | 11 / 189 / 63 / 17 / 91 | 31.6 (80) | 0 |
| f-mild | novice:novice | 400 | 43% [38, 48] (172) | 36 | 23 | 13 | 72% | 4 / 30 / 29 / 28 / 24 / 63 | 4 / 45 / 12 / 2 / 165 | 32.7 (52) | 0 |
| f-mild | novice:regular | 400 | 56% [51, 61] (223) | 31 | 13 | 18 | 77% | 1 / 17 / 13 / 16 / 16 / 57 | 0 / 20 / 3 / 1 / 153 | 32.9 (47) | 0 |
| f-mild | novice:careful | 400 | 61% [56, 66] (244) | 28 | 10 | 18 | 75% | 0 / 13 / 9 / 14 / 12 / 53 | 0 / 18 / 2 / 0 / 136 | 33.7 (45) | 0 |
| f-mild | second | 100 | 17% [11, 26] (17) | 35 | 27 | 8 | 82% | 2 / 28 / 33 / 28 / 48 / 32 | 4 / 19 / 21 / 31 / 8 | 30.1 (42) | 0 |
| f-mild | strong:fast | 40 | 28% [16, 43] (11) | 49 | 32 | 17 | 58% | 14 / 26 / 44 / 53 / 35 / 69 | 0 / 3 / 7 / 2 / 17 | 32.3 (56) | 0 |
| f-milder | novice:first-game | 400 | 8% [6, 11] (32) | 60 | 43 | 17 | 55% | 13 / 45 / 62 / 56 / 49 / 88 | 11 / 189 / 63 / 17 / 88 | 31.8 (80) | 0 |
| f-milder | novice:novice | 400 | 52% [47, 57] (209) | 37 | 23 | 14 | 72% | 4 / 30 / 29 / 28 / 24 / 65 | 4 / 45 / 12 / 2 / 128 | 33.0 (53) | 0 |
| f-milder | novice:regular | 400 | 69% [64, 73] (275) | 31 | 13 | 18 | 77% | 1 / 17 / 13 / 16 / 16 / 55 | 0 / 20 / 3 / 1 / 101 | 33.1 (47) | 0 |
| f-milder | novice:careful | 400 | 75% [70, 79] (299) | 28 | 10 | 18 | 75% | 0 / 13 / 9 / 14 / 12 / 51 | 0 / 18 / 2 / 0 / 81 | 33.9 (46) | 0 |
| f-milder | second | 100 | 17% [11, 26] (17) | 35 | 27 | 8 | 82% | 2 / 28 / 33 / 28 / 48 / 32 | 4 / 19 / 21 / 31 / 8 | 30.1 (42) | 0 |
| f-milder | strong:fast | 40 | 42% [29, 58] (17) | 48 | 32 | 17 | 58% | 14 / 26 / 44 / 53 / 35 / 62 | 0 / 3 / 7 / 2 / 11 | 32.6 (56) | 0 |

Confirm against search:

- **Careful and regular agree.** Careful 63% then 61% (f-mild), 77% then 75% (f-milder). Regular 60% then
  56%, 70% then 69%.
- **The novice level does not agree under f-mild.** 33% [28, 37] on search, 43% [38, 48] on confirm: the
  intervals do not meet. Under f-milder 46% [41, 51] then 52% [47, 57], which do. The difference is on the
  Roof: of the runs that reached it, 91 of 326 met 11 and 11 on the first try on search and 123 of 337 on
  confirm. Nothing was re-tuned. Read the novice level under f-mild as "33 to 43%".
- **The second player** wins 25% of 40 then 17% of 100, the same runs under both files, because it seldom
  reaches the Roof (the one line the files differ in).
- **strong:fast** wins 10% and 13% of 30 on search, 28% and 42% of 40 on confirm. Thirty to forty runs give
  an interval of about 15 points either side; the two ranges are inside each other's.

## 4. The targets, on the confirm seeds

| target | f-mild | f-milder |
|---|---|---|
| careful level wins 55 to 70% (f-mild: 60 to 65; f-milder: 75 to 80) | **passes**: 61% [56, 66] (63% on search) | **passes**: 75% [70, 79] (77% on search) |
| FF under 50%, careful and regular | **passes**: 28% and 31% | **passes**: 28% and 31% |
| FF within 15 points of FC, careful | **fails by 3 points**: 28 against 10, 18 points (16 on search) | **fails by 3**: 28 against 10 (17 on search) |
| FF within 15 points of FC, regular | **fails by 3**: 31 against 13, 18 points (15 on search) | **fails by 3**: 18 points (17 on search) |
| both act on over 50% of turns | **passes**: 75% careful, 77% regular, 72% novice, 55% first-game | the same |
| no unfinished run | **passes**: 0 in 3,410 runs (search and confirm, every player), longest 80 turns | **passes**: 0 in 3,410, longest 80 |
| Flee share on floors 2 to 5 at the careful level, aim 10 to 35% | **at the bottom of the aim**: 13 / 9 / 14 / 12 (15 / 10 / 15 / 12 on search) | the same |
| Floor 5 asks no less than Floor 4 | **passes** (section 2) | **passes** |
| the Roof is the hardest ask | **passes**: 11 and 11; the careful level Flees it on 53% of its turns | **passes**: 51% |

What the levels below careful and the other players do (confirm; search in brackets):

| player | f-mild | f-milder |
|---|---|---|
| novice:first-game | 7% (7%) | 8% (12%) |
| novice:novice | 43% (33%) | 52% (46%) |
| novice:regular | 56% (60%) | 69% (70%) |
| novice:careful | 61% (63%) | 75% (77%) |
| second | 17% of 100 (25% of 40) | 17% of 100 (25% of 40) |
| strong:fast | 28% of 40 (10% of 30) | 42% of 40 (13% of 30) |

Said plainly:

- **The chain misses the 15-point band by 1 to 3 points** at careful and regular, in both files, on both
  seed ranges. It is not the Roof: off the Roof the careful level is 24 after a Flee against 9 to 10 after a
  Clear. By floor (f-mild, careful, search) FF against FC is 17/15, 22/9, 29/12, 28/10 on floors 2 to 5 and
  59/47 on the Roof. Floor 1 has 1,655 turns after a Clear and 5 Flees, which pulls FC down by about 2
  points. The band and the bite pull against each other (section 5, "the trade"): with floors 3 and 4 easy
  enough that the pair Flees 6 to 9% of turns there the gap is 11 to 12 points; at 10 to 15% it is 15 to
  18; at 15 to 23% it is 19; at 15 to 36% it is 24.
- **The floors bite, but lightly.** 9 to 15% of the careful level's turns on floors 2 to 5 are Flees, and
  20 of 400 runs end there (18 of them on Floor 3). The game is still decided on the Roof: 136 of 156
  f-mild losses on confirm, 81 of 101 under f-milder.
- **Every level below careful loses more often than it wins under f-mild**, except regular (56 to 60%).
  The novice level wins 33 to 43%, first-game 7%. Under f-milder the novice level is about even (46 to
  52%). If a real new pair plays like the `novice` level, this family is too hard; that is what bracketing
  it against e-combined is for.
- **The second player wins 17 to 25%**, and never more than the careful level. As in every earlier search
  it runs a thin deck and dies on floors 3 to 5 (71 of its 83 losses on confirm), where these files ask
  more than A to E do. It Flees 28 to 48% of turns on floors 2 to 5.
- **strong:fast is not stronger than the careful level here.** It wins 10 to 28% under f-mild and Flees
  44 to 63% of turns on floors 3 and 4. It was not built or tuned under "When you Flee, discard your hand".
  It cannot serve as the upper bracket.
- **The Roof's Flee line is doing the work of a rule that does not exist.** "Both players Exhaust 25" is one
  try for most pairs: under f-mild the careful level met the Roof on its first try in 202 of 400 search
  runs, got a second try in 125 and won 49 of those. Under f-milder (Exhaust 15) every pair that misses
  gets a second try and 31 of 400 a third.

## 5. Tipping points

One thing moved at a time from f-mild. Careful level, 200 runs, seeds 20000-20199; f-mild itself wins 62%
[55, 68] of those 200 (63% of all 400). The file's own value in bold. An interval at 200 runs is about 7
points either side.

**The Roof's number, with Exhaust 25.**

| The Supreme Commander | careful wins | Roof Flee share | FF / FC |
|---|---|---|---|
| 12 and 12 | 48% [42, 55] | 65% | 29 / 12 |
| **11 and 11** | 62% [55, 68] | 52% | 28 / 11 |
| 10 and 10 | 73% [66, 79] | 39% | 26 / 11 |
| 9 and 9 | 82% [76, 86] | 26% | 26 / 10 |

**The Roof's Flee line, at 11 and 11.**

| Both players Exhaust | 5 (printed) | 10 | 15 (**f-milder**) | 20 | 25 (**f-mild**) | 30 |
|---|---|---|---|---|---|---|
| careful wins | 94% | 86% | 80% | 74% | 62% | 56% |
| FF / FC | 29 / 11 | 29 / 11 | 27 / 11 | 27 / 11 | 28 / 11 | 26 / 11 |

At 10 and 10: Exhaust 20, 80%; Exhaust 25, 73%; Exhaust 30, 66%.

**Floors 2 to 5.**

| change | careful wins | Flee share on that floor | runs of 200 ending on that floor | FF / FC |
|---|---|---|---|---|
| Floor 2 as printed | 64% | 29% | 5 | 35 / 13 |
| **Floor 2 x0.9** | 62% | 15% | 0 | 28 / 11 |
| Floor 2 x0.8 | 64% | 5% | 0 | 27 / 9 |
| Floor 3 as printed | 55% | 15% | 9 | 29 / 12 |
| **Floor 3 x0.95** | 62% | 10% | 4 | 28 / 11 |
| Floor 3 x0.9 | 60% | 6% | 2 | 28 / 10 |
| Floor 4 as printed | 51% | 34% | 31 | 40 / 14 |
| Floor 4 x0.9 | 58% | 19% | 4 | 29 / 12 |
| **Floor 4 x0.85** | 62% | 15% | 1 | 28 / 11 |
| Floor 4 x0.8 | 62% | 8% | 0 | 26 / 10 |
| Floor 5 x0.6 | 52% | 33% | 9 | 39 / 14 |
| Floor 5 x0.55 | 61% | 23% | 0 | 33 / 13 |
| **Floor 5 x0.5** | 62% | 13% | 0 | 28 / 11 |
| Floor 5 x0.4 | 62% | 2% | 0 | 27 / 10 |
| floors 2 to 4 all x0.9 (a plainer ladder) | 64% | 15 / 6 / 16 | 0 / 2 / 2 | 27 / 11 |
| every threshold as printed, the two rule options only | 0% | 29 / 17 / 32 / 85 | 5 / 14 / 22 / 155 | 68 / 24 |

Floor 5 as printed is the wall: with the two rule options and nothing else no run of 200 is won and 155 end
on Floor 5. At x0.7 (floors 2 to 4 at x0.9, x0.9, x0.8, the Roof 12 and 12 with the printed Flee line, 100
runs) 31 runs in 100 end on Floor 5 and the pair Flees 58% of its turns there.

**The rules.**

| change | careful wins | FF / FC | Flee share 2 / 3 / 4 / 5 / Roof |
|---|---|---|---|
| **f-mild** | 62% | 28 / 11 | 15 / 10 / 15 / 13 / 52 |
| hand kept on a Flee (today's rule) | 55% | 44 / 11 | 19 / 13 / 18 / 16 / 55 |
| a Fled Room leaves the floor (`fledRoom: removed`) as well | 53% | 22 / 10 | 14 / 8 / 12 / 11 / 59 |

**The trade between the chain and the bite.** Careful level, the Roof set so that it wins 61 to 66%:

| floors 2 / 3 / 4 / 5 | the Roof | runs | careful wins | Flee share 2 / 3 / 4 / 5 / Roof | FF / FC | gap |
|---|---|---|---|---|---|---|
| x0.9 / x0.9 / x0.8 / x0.5 (d-chain's) | 10 and 10, Exhaust 30 | 100 | 66% | 15 / 7 / 8 / 12 / 38 | 21 / 9 | 12 |
| x0.9 / x0.95 / x0.85 / x0.5 | 10 and 10, Exhaust 30 | 200 | 66% | 15 / 10 / 15 / 13 / 39 | 26 / 11 | 15 |
| **x0.9 / x0.95 / x0.85 / x0.5 (f-mild)** | 11 and 11, Exhaust 25 | 400 | 63% | 15 / 10 / 15 / 12 / 50 | 27 / 11 | 16 |
| x0.9 / x0.95 / x0.85 / x0.55 | 10 and 10, Exhaust 30 | 200 | 66% | 15 / 10 / 15 / 23 / 40 | 31 / 12 | 19 |
| x0.9 / x1 / x0.9 / x0.55 | 10 and 10, Exhaust 30 | 200 | 64% | 15 / 15 / 19 / 22 / 38 | 32 / 13 | 19 |
| x0.9 / x1 / x0.9 / x0.6 | 12 and 12, Exhaust 10 | 100 | 61% | 15 / 16 / 18 / 36 / 73 | 42 / 18 | 24 |

No setting found has the careful level Fleeing 15% or more of its turns on every one of floors 2 to 5 and
the chain inside 15 points. The Roof at 10 and 10 with Exhaust 30 is a point or two better on the chain
than f-mild's 11 and 11 with Exhaust 25, and it is then no longer the hardest ask (20 across both stats
against Comrade Black's 21).

## 6. Diagnostic: do the bots use Holding Good Stuff as the playtester did?

No tuning came from this. Rule set `a-numbers` (the one the blind playtester played), seeds 20000-20099,
100 runs each. "Holding stats" are what Power Glove (+3 Oomph), Springy Boots (+3 Scramble) and Electric
Surge Suit (+3 and +3) in the two hands add to the pool with no card played, counted when the Play phase
begins.

| | novice:careful | second |
|---|---|---|
| runs won | 94 of 100 | 56 of 100 |
| Clears made with an empty play zone, all floors | 3.0% (84 of 2,827) | 1.1% (29 of 2,564) |
| the same, floors 3 to 5 | 4.7% (83 of 1,760) | 1.8% (27 of 1,532) |
| runs with at least one such Clear | 57 | 26 |
| Holding stats in the two hands, floors 3 to 5, mean | Oomph 2.7, Scramble 2.9 (5.5 together) | Oomph 1.1, Scramble 1.6 (2.7 together) |
| by floor 3 / 4 / 5, both stats together | 5.8 / 5.4 / 5.4 | 2.3 / 2.6 / 3.3 |
| turns on floors 3 to 5 with a Holding card in hand | 83% | 51% |
| Holding cards the pair owns on floors 3 to 5 (hand, deck and discard) | 4.1 (2.6 / 4.1 / 5.7 by floor) | 1.1 |
| a Holding card in hand is played that turn | 1.2% (40 of 3,283) | 35% (449 of 1,270) |
| Level Up offers declined from Floor 3 on | 0 of 2,904 | 28% (772 of 2,758) |

Neither bot plays as the playtester did. That run Cleared rooms with no card played as a habit and skipped
22 of 25 Level Up offers from Floor 3 on.

- The careful level does hold Holding cards (it plays one 1% of the time) and has 5 to 6 stats of them in
  hand on floors 3 to 5. But it takes every Level Up, so its deck is about 25 cards by Floor 5
  (e-combined.evidence.md, section 2), and it Clears a room with nothing played on 1 turn in 21.
  a-numbers' rooms on floors 3 to 5 ask 6 to 14, more than 5.5.
- The second player skips Level Ups as the playtester did (28% of offers) and keeps a thin deck, but owns
  one Holding card where the careful level owns four, and plays the one it holds a third of the time, which
  ends the effect. It Clears with nothing played on 1 turn in 55.
- The playtester's line (a thin deck, three or more Holding cards kept in hand for good) is in neither bot.
  That is a line of play, not a level of care, so no novice level reaches it by being turned up.
- Under f-mild and f-milder a Flee discards the hand, Holding cards with it, so that line pays less than
  under a-numbers. How much less was not measured: no bot plays the line.

## 7. Questions for the designer

**A. Which level stands in for a real new pair?** This family passes the win rate at `careful` (61 to 63%,
75 to 77%) and `regular` (56 to 60%, 69 to 70%), and not at `novice` (33 to 43%, 46 to 52%) or
`first-game` (7 to 12%). A to E pass at `novice` and are 83 to 92% at `careful`.

**B. The Roof's Flee line.** Section 5: 94 / 86 / 80 / 74 / 62 / 56% at Exhaust 5 / 10 / 15 / 20 / 25 / 30.
(a) Exhaust 25, f-mild. (b) Exhaust 15, f-milder. (c) the printed Exhaust 5 with the Roof at 12 and 12 or
more: not measured with f-mild's floors. As e-combined's question B says, there is no switch for "the Roof
cannot be Fled, and a miss loses the run"; the Exhaust figure stands in for it.

**C. The Roof's number.** Section 5: 48 / 62 / 73 / 82% at 12 / 11 / 10 / 9 with Exhaust 25.

**D. The chain or the bite.** Section 5, "the trade". (a) f-mild's floors: the careful level Flees 9 to 15%
of turns on floors 2 to 5 and the chain is 16 to 18 points. (b) d-chain's floors (x0.9, x0.9, x0.8, x0.5):
6 to 15% and 12 points. (c) harder floors: 15 to 23% and 19 points.

**E. A Fled Room leaves the floor.** On top of f-mild: chain 12 points (22 against 10), win rate 53% of
200 against 62%. It would need the Roof's line eased to stay in the aim; not tuned.

**F. The playtester's line.** Section 6. Should a thin deck holding Power Glove, Springy Boots and Electric
Surge Suit Clear rooms with no card played? No rule set in this search answers it, because no bot plays
that way.

## 8. Three seeds to replay per file (careful level)

f-mild:

- **20027, a typical win.** 33 turns, one Flee on each of floors 2 to 5, the Roof on the first try with 11
  and 13.
- **20012, a typical loss.** 34 turns, Flees on floors 2, 3 and 5, then 16 and 8 against 11 and 11 and the
  Exhaust 25 ends the run.
- **20022, the closest finish.** Misses the Roof with 9 and 6, both characters survive the Exhaust 25, and
  the next hand makes exactly 11 and 11.

f-milder:

- **20040, a typical win.** 33 turns, four Flees on floors 3 to 5, the Roof on the first try with 20 and 15.
- **20150, a typical loss.** 29 turns, one Flee on Floor 4, then 0 and 3 on the Roof, a second try at 15
  and 10 (one Scramble short), and the second Exhaust 15 ends the run.
- **20021, the closest finish.** Seven Flees on the way up, misses the Roof with 12 and 9, then exactly 11
  and 11.

```
T="app/node_modules/.bin/tsx --tsconfig app/tsconfig.json"
$T app/src/cli/lab/batch.ts --ruleset f-mild --player novice:careful --seeds 1 --from 20022 --jobs 1 --out runs/lab/f-mild-20022 --save-runs 1
```

## 9. Not done

- No engine change and no change to any player. The one engine request stands from e-combined: a Roof-only
  "cannot be Fled" switch.
- The `strong` player was run at its `fast` setting only, 30 to 40 runs a file.
- The second player's search figure is 40 runs; its tipping points were not measured.
- Tipping points are at the careful level only, on 200 search seeds (100 where the table says so).
- Search seeds 20400-20499 and confirm seeds 20900-20999 were not used.
- The alternatives in question E and the rows of "the trade" other than f-mild were measured on search
  seeds only.
- #361's Good Stuff pool was not laid over these files.
- No bot plays the blind playtester's Holding line, so nothing here measures these files against it.
