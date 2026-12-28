# d-chain and d-chain-gone: the evidence

Direction D of the rule-set search: the Flee chain. Everything here is a machine proposal; nothing is ruled.
Players: the `novice` at its four levels and the independent `second`. Search seeds 19000-19499, confirm seeds
19500-19999, each rule set confirmed once. Numbers are per cent unless they say otherwise; "FF" is P(Flee | the
turn before was a Flee) and "FC" is P(Flee | the turn before was a Clear).

## 1. Why a Flee follows a Flee today

Today's rules (R46, C71), 300 novice runs (150 at the other levels), seeds from 19000. The "one step" columns
play the turn after each Flee again from an edited copy of the same table and count how often it is a Flee;
the run itself carries on unedited, so every column is over the same tables.

| rules | level | FF | FC | hand thrown in | hand thrown in, Bad Stuff kept | Flee's costs given back | no Bad Stuff in hand | Fled room not revealed | floor as built | all of hand + costs + floor |
|---|---|---|---|---|---|---|---|---|---|---|
| today | first-game | 79 | 47 | 72 | 78 | 77 | 74 | 78 | 71 | 60 |
| today | novice | 72 | 39 | 62 | 67 | 70 | 69 | 68 | 57 | 48 |
| today | regular | 73 | 29 | 62 | 65 | 71 | 71 | 65 | 51 | 44 |
| today | careful | 75 | 21 | 67 | 70 | 73 | 73 | 70 | 56 | 49 |
| floors 2-3 x0.8, 4 x0.7, 5 x0.5, Roof x0.4, hand kept | novice | 61 | 13 | 46 | 51 | 58 | 57 | 58 | 49 | 39 |
| the same, hand discarded on a Flee | novice | 42 | 12 | 42 | 42 | 41 | 42 | 42 | 37 | 37 |
| d-chain | novice | 34 | 21 | 34 | 34 | 36 | 34 | 31 | 23 | 26 |

The five causes, sized for the novice on today's rules (a 33-point gap between 72 and 39):

1. **The frozen hand: about 10 points today, about 15 once runs can be won.** 78% of Flees have nothing
   played, and the hand at the next room is 83% the same cards (27% after a Clear). Throwing the hand in
   takes FF from 72 to 62 in one step. Where the thresholds let runs be won (fifth row) it takes 61 to 46,
   and on floors 3, 4 and 5 there from 38, 22 and 63 to 16, 10 and 40.
2. **Flee costs: 2 to 3 points.** Giving back every card Exhausted and every Bad Stuff gained by the Flee
   moves FF from 72 to 70. Bad Stuff matters more than the Exhausts: with the hand thrown in but Bad Stuff
   kept, the one-step figure is 67, not 62, and under d-chain the turn after a Flee is a Flee 26% of the time
   with no Bad Stuff in hand, 42% with one or two, 66% with three or more.
3. **The same rooms coming back: about 4 points for the room itself, about 15 for what is left of the
   floor.** A floor is 7 cards and 3 are revealed, so a Fled room is seen again within two turns: 64% of
   turns after a Flee are in a room Fled before on that floor, and those are Flees 85% of the time against
   48% in a room not Fled yet. Keeping the Fled room out of the next reveal moves FF only from 72 to 68,
   because the other rooms left are the hard ones too. Putting the floor's Cleared rooms back (not a rule,
   a measure of how picked-over the floor is) moves it to 57.
4. **A floor the deck cannot beat: the rest, about 9 points, and nearly all of floor 5.** With hand, costs
   and floor all reset the turn after a Flee is still a Flee 48% of the time against 39% after a Clear. By
   floor, FF against FC is 69/47, 68/40, 67/48 on floors 2 to 4 and 89/87 on floor 5: on floor 5 there is no
   chain, only a wall. By deck strength (the team's usual output over the room's smallest ask): under 0.6,
   99 against 98; 1.0 to 1.3, 65 against 43; over 1.3, 59 against 26. The chain is longest where the team
   is strong enough that the hand and the room, not the numbers, decide.
5. **The free Flee: rare for the novice, a stall when it happens.** 3% of novice Flees cost nothing (the
   Bad Stuff pool empty, a Flee line of Bad Stuff only), 19% of first-game Flees. The turn after a free
   Flee is a Flee 87% of the time (97% at first-game). In 500 search runs on today's rules one first-game
   run and one regular run did not finish (1,544 and 1,635 turns).

## 2. The candidates, measured

All at d-chain's numbers (floors 2-3 x0.9, floor 4 x0.8, floor 5 x0.5, Roof 10/10, Roof Flee line Exhaust 15,
empty Bad Stuff pool Exhausts 1), novice, 300 runs, seeds 19000-19299.

| rule | wins | FF | FC | gap | Flee share floors 2 / 3 / 4 / 5 / Roof | turns (max) |
|---|---|---|---|---|---|---|
| hand kept (today's rule) | 54 | 51 | 22 | 29 | 38 / 33 / 30 / 31 / 58 | 33.8 (67) |
| **A(a) When you Flee, discard your hand** (d-chain) | 74 | 35 | 20 | 15 | 31 / 24 / 22 / 22 / 48 | 32.8 (58) |
| B(b) the same, Bad Stuff stays in hand | 67 | 44 | 20 | 24 | 36 / 25 / 25 / 26 / 53 | 33.2 (57) |
| F(b) a Fled Room leaves the floor, hand kept | 62 | 47 | 20 | 27 | 30 / 29 / 28 / 30 / 49 | 30.1 (50) |
| A(a) + F(b) | 80 | 27 | 18 | 9 | 23 / 22 / 17 / 19 / 40 | 29.2 (42) |
| A(a) + Bad Stuff may pay costs | 80 | 28 | 14 | 14 | 28 / 20 / 10 / 11 / 37 | 30.5 (43) |
| A(a) + reveal 4 rooms | 72 | 34 | 20 | 14 | 29 / 24 / 20 / 23 / 47 | 31.9 (56) |
| A(a) + hand size 6 | 98 | 15 | 6 | 9 | 16 / 6 / 3 / 4 / 14 | 28.0 (42) |

Not built: "each player may discard any cards after a Flee" (A(c)). The novice is calibrated to hold cards it
cannot use (`cycleSense` 0 at first-game and novice), so offered the choice it declines, and the rule
measures as "hand kept"; a pair who always took it measures as A(a). "The first Flee on a floor costs
nothing" and scaled Flee costs were not built either: the Flee's costs are 2 to 3 points of the chain.

The same rules alone on today's numbers (300 runs) do not make the game winnable and barely move the chain,
because cause 4 is in the way: today (500 runs) FF 71 / FC 39 / 0 wins; hand discarded 67 / 38 / 0; Fled Room leaves
75 / 36 / 0; Bad Stuff pays 70 / 34 / 0; all three 67 / 34 / 0.

## 3. The tipping points

One number moved at a time from d-chain, novice, 300 runs, seeds 19000-19299. d-chain's own value in bold.

| what | value | wins | FF | FC | Flee share on that floor |
|---|---|---|---|---|---|
| floors 2-3 | x1.0 | 59 | 44 | 27 | 46 / 39 |
| | **x0.9** | 74 | 35 | 20 | 31 / 24 |
| | x0.8 | 78 | 26 | 14 | 13 / 8 |
| floor 4 | x1.0 | 47 | 47 | 27 | 51 |
| | x0.9 | 64 | 39 | 23 | 35 |
| | **x0.8** | 74 | 35 | 20 | 22 |
| | x0.7 | 80 | 33 | 17 | 11 |
| floor 5 | x0.7 | 26 | 57 | 28 | 66 |
| | x0.6 | 59 | 45 | 24 | 45 |
| | **x0.5** | 74 | 35 | 20 | 22 |
| | x0.4 | 77 | 33 | 17 | 5 |
| Roof (30/30 printed) | 15/15 | 8 | 42 | 22 | 96 |
| | 12/12 | 43 | 38 | 21 | 76 |
| | 11/11 | 59 | 36 | 21 | 64 |
| | **10/10** | 74 | 35 | 20 | 48 |
| | 9/9 | 83 | 34 | 19 | 33 |
| Roof Flee line | Exhaust 5 (printed) | 90 | 35 | 20 | 48 |
| | Exhaust 10 | 83 | 35 | 20 | 48 |
| | Exhaust 12 | 78 | 35 | 20 | 50 |
| | **Exhaust 15** | 74 | 35 | 20 | 48 |
| | Exhaust 20 | 69 | 34 | 20 | 47 |

Every threshold x0.8, x0.7, x0.6, x0.5 with no rule change (100 runs): 0, 0, 1 and 15 wins. Floor 5 and the
Roof are the wall; floors 2 to 4 need little.

For d-chain-gone (floors 2-4 one factor): floors 2-4 x1.0, 49 wins, FF 48, FC 29; **x0.9**, 71, 34, 21.
Floor 5 x0.6: 59 wins, FF 45. Roof 11/11: 55 wins. Roof Flee line Exhaust 10: 82 wins.

## 4. The rule sets, search and confirm

### Search: seeds 19000-19499

| rule set | player | runs | wins (95%) | P(Flee after Flee) | P(Flee after Clear) | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:first-game | 500 | 0% [0%, 1%] | 79% | 49% | 30 | 39% | 16 / 77 / 73 / 77 / 90 / - | 75 / 275 / 124 / 26 / 0 | 35.7 (1544) | 1 |
| baseline | novice:novice | 500 | 0% [0%, 1%] | 71% | 39% | 32 | 48% | 5 / 59 / 52 / 59 / 89 / 100 | 23 / 178 / 137 / 158 / 4 | 37.7 (179) | 0 |
| baseline | novice:regular | 500 | 0% [0%, 1%] | 80% | 27% | 53 | 45% | 1 / 67 / 33 / 50 / 88 / 100 | 8 / 91 / 135 / 258 / 8 | 47.6 (1635) | 1 |
| baseline | novice:careful | 500 | 0% [0%, 1%] | 75% | 22% | 53 | 57% | 0 / 32 / 22 / 39 / 87 / 100 | 8 / 69 / 91 / 320 / 12 | 42.1 (70) | 0 |
| baseline | second | 40 | 0% [0%, 9%] | 55% | 27% | 28 | 76% | 0 / 28 / 34 / 41 / 83 / - | 1 / 3 / 14 / 22 / 0 | 31.4 (41) | 0 |
| d-chain | novice:first-game | 500 | 28% [24%, 32%] | 52% | 40% | 12 | 58% | 13 / 43 / 52 / 51 / 47 / 73 | 13 / 112 / 75 / 38 / 262 | 34.6 (74) | 0 |
| d-chain | novice:novice | 500 | 74% [70%, 78%] | 33% | 20% | 14 | 74% | 5 / 30 / 23 / 21 / 22 / 48 | 4 / 21 / 4 / 5 / 466 | 32.8 (58) | 0 |
| d-chain | novice:regular | 500 | 85% [81%, 88%] | 25% | 11% | 14 | 77% | 1 / 18 / 11 / 11 / 14 / 41 | 1 / 8 / 1 / 0 / 490 | 32.6 (56) | 0 |
| d-chain | novice:careful | 500 | 90% [87%, 92%] | 22% | 8% | 13 | 74% | 0 / 13 / 7 / 9 / 11 / 35 | 0 / 2 / 2 / 0 / 496 | 33.6 (49) | 0 |
| d-chain | second | 40 | 40% [26%, 55%] | 29% | 25% | 4 | 84% | 0 / 29 / 28 / 27 / 38 / 6 | 0 / 6 / 8 / 9 / 17 | 31.6 (45) | 0 |
| d-chain-gone | novice:first-game | 500 | 19% [16%, 23%] | 60% | 41% | 19 | 56% | 13 / 36 / 52 / 69 / 52 / 75 | 11 / 109 / 158 / 22 / 200 | 29.6 (53) | 0 |
| d-chain-gone | novice:novice | 500 | 71% [67%, 75%] | 34% | 21% | 14 | 75% | 5 / 24 / 22 / 33 / 21 / 48 | 2 / 23 / 21 / 2 / 452 | 30.2 (44) | 0 |
| d-chain-gone | novice:regular | 500 | 86% [83%, 89%] | 24% | 12% | 12 | 78% | 1 / 15 / 9 / 19 / 13 / 36 | 1 / 3 / 8 / 0 / 488 | 31.3 (43) | 0 |
| d-chain-gone | novice:careful | 500 | 90% [87%, 92%] | 23% | 9% | 13 | 75% | 0 / 12 / 6 / 15 / 10 / 34 | 0 / 2 / 3 / 0 / 495 | 32.5 (44) | 0 |
| d-chain-gone | second | 40 | 48% [33%, 63%] | 33% | 23% | 10 | 82% | 0 / 23 / 27 / 28 / 43 / 14 | 0 / 1 / 8 / 9 / 22 | 30.0 (39) | 0 |

### Confirm: seeds 19500-19999, run once

| rule set | player | runs | wins (95%) | P(Flee after Flee) | P(Flee after Clear) | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:novice | 500 | 0% [0%, 1%] | 78% | 37% | 41 | 42% | 4 / 74 / 53 / 59 / 88 / 100 | 24 / 179 / 141 / 154 / 2 | 42.1 (1511) | 1 |
| baseline | second | 40 | 0% [0%, 9%] | 49% | 27% | 22 | 78% | 1 / 26 / 35 / 39 / 80 / - | 0 / 6 / 18 / 16 / 0 | 29.6 (43) | 0 |
| d-chain | novice:first-game | 500 | 28% [24%, 32%] | 54% | 40% | 14 | 58% | 13 / 44 / 55 / 50 / 47 / 71 | 18 / 139 / 61 / 31 / 251 | 34.0 (66) | 0 |
| d-chain | novice:novice | 500 | 71% [67%, 75%] | 34% | 20% | 14 | 75% | 3 / 28 / 24 / 21 / 23 / 51 | 3 / 28 / 5 / 3 / 461 | 32.5 (61) | 0 |
| d-chain | novice:regular | 500 | 86% [83%, 89%] | 26% | 11% | 14 | 76% | 1 / 18 / 10 / 11 / 14 / 40 | 0 / 8 / 0 / 0 / 492 | 32.8 (53) | 0 |
| d-chain | novice:careful | 500 | 89% [86%, 91%] | 23% | 9% | 15 | 74% | 0 / 14 / 8 / 9 / 12 / 32 | 2 / 12 / 2 / 1 / 483 | 33.5 (53) | 0 |
| d-chain | second | 100 | 29% [21%, 39%] | 33% | 24% | 9 | 82% | 1 / 26 / 28 / 23 / 46 / 19 | 2 / 15 / 11 / 36 / 36 | 31.3 (45) | 0 |
| d-chain-gone | novice:first-game | 500 | 22% [19%, 26%] | 60% | 41% | 18 | 56% | 13 / 37 / 53 / 68 / 52 / 72 | 11 / 106 / 149 / 19 / 215 | 29.9 (52) | 0 |
| d-chain-gone | novice:novice | 500 | 69% [65%, 73%] | 35% | 21% | 14 | 75% | 3 / 24 / 20 / 35 / 22 / 49 | 3 / 14 / 29 / 2 / 452 | 30.2 (42) | 0 |
| d-chain-gone | novice:regular | 500 | 84% [80%, 87%] | 26% | 12% | 13 | 77% | 1 / 16 / 9 / 20 / 13 / 41 | 0 / 3 / 7 / 1 / 489 | 31.6 (45) | 0 |
| d-chain-gone | novice:careful | 500 | 87% [84%, 90%] | 25% | 10% | 15 | 74% | 0 / 13 / 6 / 16 / 12 / 34 | 1 / 2 / 5 / 0 / 492 | 32.7 (43) | 0 |
| d-chain-gone | second | 100 | 32% [24%, 42%] | 34% | 23% | 11 | 83% | 0 / 24 / 28 / 35 / 39 / 32 | 1 / 10 / 31 / 11 / 47 | 27.1 (41) | 0 |

The lab's own before/after table for the novice on the confirm seeds (`compare.ts`, against today's rules):

| | rule set | player | runs | win rate (95%) | change | P(Flee after Flee) | P(Flee after Clear) | ratio | change in P(Flee after Flee) | both act (95%) | change | turns/run |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | baseline @12a166cea566 | novice:novice | 500 (0 aborted, 1 unfinished) | 0.0% [0.0%, 0.8%] (0/500) |  | 78.5% [77.7%, 79.2%] (9559/12183) | 37.2% [36.2%, 38.3%] (3093/8304) | 2.11 |  | 41.8% [41.1%, 42.5%] (8770/20987) |  | 42.1 |
| after 1 | d-chain @f7306b685c6d | novice:novice | 500 | 71.2% [67.1%, 75.0%] (356/500) | +71.2 pt [+67.0, +75.0] | 34.0% [32.4%, 35.6%] (1184/3483) | 19.7% [19.0%, 20.4%] (2413/12245) | 1.73 | -44.5 pt [-46.2, -42.7] | 74.6% [73.9%, 75.2%] (12101/16228) | +32.8 pt [+31.8, +33.7] | 32.5 |
| after 2 | d-chain-gone @2caa90c01c74 | novice:novice | 500 | 69.4% [65.2%, 73.3%] (347/500) | +69.4 pt [+65.2, +73.3] | 34.9% [33.3%, 36.5%] (1192/3417) | 21.0% [20.3%, 21.8%] (2350/11187) | 1.66 | -43.6 pt [-45.3, -41.8] | 74.6% [73.9%, 75.3%] (11275/15104) | +32.9 pt [+31.9, +33.8] | 30.2 |

| | rule set | win rate over 50.0% | Flee chain ratio at most 1.25 | both act on over 50.0% of turns | all three |
|---|---|---|---|---|---|
| before | baseline @12a166cea566 | not met | not met | not met | no |
| after 1 | d-chain @f7306b685c6d | confirmed | not met | confirmed | no |
| after 2 | d-chain-gone @2caa90c01c74 | confirmed | not met | confirmed | no |

- Intervals are Wilson 95% score intervals; a change is this row minus the first, with Newcombe's interval for the difference.
- "confirmed" means the whole interval is past the mark, "indicated" that only the point estimate is.
- Turn-level shares count turns, and turns of one run are not independent, so their intervals are narrower than the truth.
- The Flee chain mark (1.25) and the both-act mark (50.0%) are parameters: the designer sets them.

### What passes and what does not (confirm seeds, novice at level novice)

| target | d-chain | d-chain-gone |
|---|---|---|
| 1. novice wins over 50% | **passes**: 71% [67, 75] | **passes**: 69% [65, 73] |
| 2. FF close to FC, band "at most 15 points higher and under 50%" | **passes**: 34% against 20%, 14 points | **passes**: 35% against 21%, 14 points |
| 2, as `compare.ts` marks it by default (FF / FC at most 1.25) | **fails**: 1.73 | **fails**: 1.66 |
| 3. both act on over 50% of turns | **passes**: 75% | **passes**: 75% |
| 4. no stalled run, no free Flee loop | **passes**: 0 unfinished in 2,000 novice runs and 100 second runs; longest run 66 turns | **passes**: 0 unfinished; longest 52 |
| 5. not a walkover (novice 55-75%, Flees on every floor) | **passes**: 71%; Flee share 21-28% on floors 2-5, 51% on the Roof | **passes**: 69%; 20-35%, 49% |
| holds under `second` (wins at least as often as the novice) | **fails**: 29% [21, 39] against 71% | **fails**: 32% [24, 42] against 69% |

Confirm agrees with search inside the intervals for every novice level (d-chain novice 74% [70, 78] on search,
71% [67, 75] on confirm). The second player's search figure was 40 runs (40% and 48%); its 100 confirm runs
say 29% and 32%.

Said plainly:

- The chain is 14 points, not gone. By floor under d-chain (200 search runs) FF against FC is 38/29, 35/21,
  32/20, 29/19 on floors 2 to 5 and 46/48 on the Roof. Had there been no chain inside any floor, the mix of
  floors alone would give FF 24 against FC 21; the measured 34 is 10 points over that. What is left is the
  room (a room Fled before: 48% Flees; a new one: 21%) and Bad Stuff drawn into the new hand.
- By the ratio mark neither rule set passes, and none of the candidates in section 2 does: with FC near 20%
  a ratio of 1.25 asks for FF of 25%.
- The first-game level wins 28% (22% under d-chain-gone). Where a real new pair sits between first-game
  and novice is the designer's open question; these rule sets pass at novice and above only.
- The second player wins less than half as often as the novice. It is not the rule: on the same numbers
  with the hand kept it wins 28% of 40. No degenerate line showed (longest run 45 turns, FF 33 against
  FC 24). Question G.
- The win rate was brought into 55-75% with the Roof's Flee line (Exhaust 15), which is the one change here
  that makes a Flee worse, not better. With the printed Exhaust 5 the novice wins 90%.

## 5. The questions, with the evidence per letter

**A. "When you Flee, discard your hand."** (a) every Flee: 74 wins, FF 35 against FC 20. (b) not at all: 54
wins, FF 51 against 22, at the same numbers. (c) "may discard": not measurable with this novice (section 2).

**B. Does the discard take Bad Stuff?** (a) yes: 74 wins, FF 35. (b) Bad Stuff stays in hand: 67 wins,
FF 44; at an earlier setting it also produced one 257-turn run. (a) makes Bad Stuff a card that goes round
with the deck instead of one that sits in the hand until it is paid off.

**C. The empty Bad Stuff pool, under A(a).** nothing (today): 73 wins, FF 35, longest run 54 turns.
exhaust1: 74, 35, 58. reshuffleScrapped: 74, 36, 63. reshuffleThenExhaust1: 74, 36, 58. No difference for
the novice, and no stall in any of them. Under d-chain the pool is empty at the start of 10% of Flee
turns. d-chain takes exhaust1 because under "nothing" a Flee line of Bad Stuff only would cost nothing and
bring a new hand as well.

**D. The Roof's Flee line.** Section 3: 90 / 83 / 78 / 74 / 69 wins at Exhaust 5 / 10 / 12 / 15 / 20, FF the
same at each.

**E. The thresholds.** Section 3.

**F. Where a Fled Room goes** (d-chain-gone only). (a) bottom of the Floor deck. (b) out of the floor: at
d-chain's numbers 80 wins, FF 27 against 18, runs 3.6 turns shorter; without the hand rule 62 wins, FF 47
against 20.

**G. The second player.** See the verdict: it wins less often than the novice under both rule sets. On
d-chain's numbers with the hand kept it wins 28% (11 of 40), so the rule is not what holds it back; with
three times its thinking effort it wins 55% (11 of 20). Its losses are on floors 3 to 5 with a thin deck,
and at Comrade Black (Oomph 13 and Scramble 8 under Heavy), which it Flees 43 times in 60. Is the second
player's line of play one the rule set should carry?

## 6. Three seeds to replay (d-chain, novice at level novice)

- **19032, a typical win.** 33 turns, 5 Flees spread over the floors, the Roof met on the first try.
- **19010, a typical loss.** Reaches the Roof (as 94 of the 128 losses do), plays nothing against 10/10
  twice, and the second Exhaust 15 puts a character Down.
- **19017, the closest finish.** Flees the Roof once at 6/7, comes back with 14 Oomph and 9 Scramble
  against 10/10: one Scramble short, and Down.

```
T="app/node_modules/.bin/tsx --tsconfig app/tsconfig.json"
$T app/src/cli/lab/batch.ts --ruleset d-chain --player novice --seeds 1 --from 19032 --jobs 1 --out runs/lab/d-chain-19032 --save-runs 1
```
