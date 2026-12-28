# a-numbers: the evidence

Direction A of the rule-set search: change printed numbers only. The one rule
option is the fix for the Bad Stuff stall. Everything here is a machine
proposal; the designer rules.

Players: `novice` at its four levels (the target is level `novice`) and the
independent `second` player. Search seeds 13000 to 13999, confirm seeds 14000
to 14999. Intervals are 95% Wilson intervals.

## 1. Where runs die today, and why

Today's game, novice level `novice`, seeds 13000 to 13199 (0 wins in 200).
"Hands make" is the most the two opening hands of a turn could put down by
printed stats, paying costs from the same hands (card text not counted).

| floor | runs that got there | runs that ended there | turns spent | Flee share | hands make: Oomph alone | Scramble alone | both stats together | turns the hands could meet any line | a Flee with nothing played (share of Flees) | P(Flee after Flee) | P(Flee after Clear) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 200 | 0 | 4.2 | 5% | 9.6 | 6.7 | 15.6 | 96% | 86% | 23% | 4% |
| 2 | 200 | 10 | 9.1 | 58% | 11.2 | 6.3 | 16.5 | 41% | 72% | 67% | 46% |
| 3 | 190 | 78 | 10.2 | 52% | 12.6 | 9.3 | 19.0 | 39% | 77% | 67% | 38% |
| 4 | 112 | 65 | 13.8 | 60% | 12.8 | 10.2 | 19.7 | 34% | 74% | 69% | 49% |
| 5 | 47 | 47 | 17.1 | 88% | 13.8 | 11.1 | 20.7 | 11% | 91% | 87% | 92% |

What the cards ask against that:

| floor | printed asks | what the hands make |
|---|---|---|
| 1 | 4 and 4, or 5 of one stat; Stairwell 8 | 9.6 Oomph or 6.7 Scramble |
| 2 | Scramble 8, 10, 11, 12 on four of six rooms; Stairwell Oomph 12 or 7 and 7 | 6.3 Scramble |
| 3 | 14 to 15 of one stat, or 10 and 10; Stairwell 10 and 10 or Oomph 18 | 12.6 Oomph, 9.3 Scramble, 19 together |
| 4 | 10 to 15 of one stat, 10 and 10, 8 and 12; Stairwell 20 of one stat | 12.8 Oomph, 10.2 Scramble |
| 5 | 15 and 15, 18 and 18, 20 of one stat; Stairwell 25 and 16 | 20.7 together |
| Roof | 30 and 30 | about 21 together |

Three findings:

1. **The decks do not grow; the tower does.** From Floor 3 on the two hands
   make about 21 across both stats (Oomph 13 to 15, Scramble 10 to 11), and
   that figure is flat to the Roof. Level Ups make the deck longer (12 cards
   at the start, about 25 by Floor 5), not stronger per hand. The cards ask
   8 on Floor 1 and 60 on the Roof.
2. **Floor 2 is a Scramble wall.** Gray's starter hand makes 6 to 7 Scramble.
   Regular Monster 2 (Ambush, Scramble 10 or 8 and 8) is entered 3.2 times a
   run and Fled 79% of the time; Overgrown Hydroponics Bay (Scramble 11) is
   Fled 87%, Dark Room 80%.
3. **A Flee is nearly always a held hand.** 72% to 91% of Flees are Flees
   with nothing played, so the same ten cards meet the next room. That is the
   chain, and it is why Red goes Down in 178 of 200 runs: the Flee lines eat
   the deck while the hand never changes.

## 2. The change list

One overlay, `a-numbers.yaml`: five lines and one rule option.

| what | change | source |
|---|---|---|
| Floor 1 | nothing | |
| Floor 2, every threshold | x0.8, rounded to nearest | machine proposal |
| Floors 3 and 4, every threshold | x0.7, rounded to nearest | machine proposal |
| Floor 5, every threshold | x0.4, rounded to nearest | machine proposal |
| The Roof | Oomph 30 and Scramble 30 becomes 11 and 11 (x0.35) | machine proposal |
| Bad Stuff owed from an empty pool | `Exhaust 1` for each (`badStuffPoolEmpty: exhaust1`) | machine proposal |

No Flee line, starter card, reward card or Stuff card changes. Thresholds
alone were enough to pass the win-rate target, so card stats were left alone.

What the cards then print: Floor 2 asks Scramble 6 to 10 (Stairwell Oomph 10
or 6 and 6); Floor 3 asks 10 to 11 of one stat or 7 and 7 (Stairwell 7 and 7
or Oomph 13); Floor 4 asks 7 to 11 of one stat or 7 and 7 (Stairwell 14 of
one stat); Floor 5 asks 6 to 8 of one stat or 6 and 6, 7 and 7 (Stairwell
Oomph 10 and Scramble 6); the Roof 11 and 11. Floor 5 ends up asking less
than Floor 4 in print. Its rooms carry Heavy, Draining, Toxic, Corrosive and
Lockstep Dim, and most ask for both stats at once; that is what those
keywords cost.

## 3. Before and after

### Search seeds

| rule set | player | seeds | win rate | reached Roof | Flee share by floor (1 2 3 4 5 Roof) | P(Flee after Flee) | P(Flee after Clear) | both act | turns (mean, max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:first-game | 13000+200 | 0.0% [0, 2] (0/200) | 0% | 17 69 74 76 90 | 74% | 51% | 43% | 32, 88 | 0 |
| baseline | novice:novice | 13000+1000 | 0.0% [0, 0] (0/1000) | 0% | 4 73 53 60 88 | 77% | 39% | 42% | 42, 1645 | 3 |
| baseline | novice:regular | 13000+200 | 0.0% [0, 2] (0/200) | 2% | 1 82 33 49 88 100 | 86% | 28% | 36% | 60, 1644 | 1 |
| baseline | novice:careful | 13000+200 | 0.0% [0, 2] (0/200) | 4% | 0 36 22 38 87 100 | 74% | 23% | 57% | 43, 98 | 0 |
| baseline | second | 13000+20 | 0.0% [0, 16] (0/20) | 0% | 0 28 33 49 85 | 57% | 28% | 75% | 31, 43 | 0 |
| a-numbers | novice:first-game | 13000+400 | 43.2% [38, 48] (173/400) | 86% | 16 31 26 39 22 88 | 55% | 25% | 63% | 32, 61 | 0 |
| a-numbers | novice:novice | 13000+1000 | 74.6% [72, 77] (746/1000) | 99% | 4 19 6 12 5 73 | 52% | 10% | 73% | 28, 54 | 0 |
| a-numbers | novice:regular | 13000+400 | 83.0% [79, 86] (332/400) | 100% | 1 12 1 5 3 67 | 58% | 5% | 69% | 29, 45 | 0 |
| a-numbers | novice:careful | 13000+400 | 90.0% [87, 93] (360/400) | 100% | 0 6 1 4 2 58 | 51% | 4% | 65% | 31, 43 | 0 |
| a-numbers | second | 13000+100 | 75.0% [66, 82] (75/100) | 83% | 2 28 18 17 22 33 | 22% | 19% | 85% | 33, 45 | 0 |

Today's rows include unfinished (stalled) runs: 3 of the 1,000 novice runs
ran to the command budget Fleeing on Floor 2, which is most of that row's
Floor 2 Flee share and its 1,645-turn maximum.

### Confirm seeds (run once, after the numbers were fixed)

| rule set | player | seeds | win rate | reached Roof | Flee share by floor (1 2 3 4 5 Roof) | P(Flee after Flee) | P(Flee after Clear) | both act | turns (mean, max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:first-game | 14000+400 | 0.0% [0, 1] (0/400) | 0% | 14 82 74 76 89 | 82% | 49% | 36% | 38, 1628 | 2 |
| baseline | novice:novice | 14000+400 | 0.0% [0, 1] (0/400) | 0% | 4 74 53 57 88 | 78% | 37% | 42% | 43, 1379 | 1 |
| baseline | novice:regular | 14000+400 | 0.0% [0, 1] (0/400) | 0% | 1 78 29 47 88 100 | 84% | 27% | 40% | 55, 1647 | 3 |
| baseline | novice:careful | 14000+400 | 0.0% [0, 1] (0/400) | 2% | 0 65 23 40 88 100 | 82% | 23% | 49% | 50, 1452 | 2 |
| baseline | second | 14000+100 | 0.0% [0, 4] (0/100) | 0% | 1 29 31 41 80 | 49% | 28% | 78% | 30, 45 | 0 |
| a-numbers | novice:first-game | 14000+400 | 41.2% [37, 46] (165/400) | 87% | 14 35 27 38 22 89 | 58% | 25% | 62% | 33, 67 | 0 |
| a-numbers | novice:novice | 14000+400 | 74.0% [69, 78] (296/400) | 100% | 4 18 6 10 6 73 | 52% | 9% | 73% | 28, 57 | 0 |
| a-numbers | novice:regular | 14000+400 | 85.2% [81, 88] (341/400) | 100% | 1 9 1 4 3 64 | 55% | 5% | 70% | 29, 44 | 0 |
| a-numbers | novice:careful | 14000+400 | 91.5% [88, 94] (366/400) | 100% | 0 6 1 3 2 57 | 51% | 3% | 65% | 30, 46 | 0 |
| a-numbers | second | 14000+100 | 62.0% [52, 71] (62/100) | 74% | 1 25 20 21 25 40 | 22% | 21% | 84% | 33, 42 | 0 |

The novice confirms: 74.6% on search, 74.0% on confirm. The `second` player
does not: 75% [66, 82] on search, 62% [52, 71] on confirm. The intervals
overlap by a few points and the gap is 13 points; the numbers were not
re-tuned. On confirm the second player wins less often than the novice.

`compare.ts`, baseline against a-numbers, confirm seeds, novice:

| | rule set | player | runs | win rate (95%) | change | P(Flee after Flee) | P(Flee after Clear) | ratio | change in P(Flee after Flee) | both act (95%) | change | turns/run |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | baseline @12a166cea566 | novice:novice | 400 (0 aborted, 1 unfinished) | 0.0% [0.0%, 1.0%] (0/400) |  | 78.2% [77.4%, 79.0%] (7843/10030) | 37.3% [36.1%, 38.4%] (2559/6869) | 2.10 |  | 42.5% [41.7%, 43.2%] (7348/17299) |  | 43.4 |
| after | a-numbers @2b2a5ac3b7e5 | novice:novice | 400 | 74.0% [69.5%, 78.1%] (296/400) | +74.0 pt [+69.4, +78.1] | 52.1% [49.7%, 54.5%] (855/1640) | 9.4% [8.8%, 10.0%] (864/9232) | 5.57 | -26.1 pt [-28.6, -23.5] | 72.9% [72.1%, 73.8%] (8222/11272) | +30.5 pt [+29.4, +31.6] | 28.2 |

| | rule set | win rate over 50.0% | Flee chain ratio at most 1.25 | both act on over 50.0% of turns | all three |
|---|---|---|---|---|---|
| before | baseline @12a166cea566 | not met | not met | not met | no |
| after | a-numbers @2b2a5ac3b7e5 | confirmed | not met | confirmed | no |

- Intervals are Wilson 95% score intervals; a change is this row minus the first, with Newcombe's interval for the difference.
- "confirmed" means the whole interval is past the mark, "indicated" that only the point estimate is.
- Turn-level shares count turns, and turns of one run are not independent, so their intervals are narrower than the truth.
- The Flee chain mark (1.25) and the both-act mark (50.0%) are parameters: the designer sets them.

`compare.ts`, baseline against a-numbers, confirm seeds, second:

| | rule set | player | runs | win rate (95%) | change | P(Flee after Flee) | P(Flee after Clear) | ratio | change in P(Flee after Flee) | both act (95%) | change | turns/run |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | baseline @12a166cea566 | second | 100 | 0.0% [0.0%, 3.7%] (0/100) |  | 49.2% [45.9%, 52.4%] (445/905) | 28.0% [26.1%, 30.1%] (560/1997) | 1.75 |  | 78.3% [76.8%, 79.7%] (2350/3002) |  | 30.1 |
| after | a-numbers @2b2a5ac3b7e5 | second | 100 | 62.0% [52.2%, 70.9%] (62/100) | +62.0 pt [+51.5, +70.9] | 22.4% [19.3%, 25.8%] (140/625) | 20.6% [19.1%, 22.2%] (521/2529) | 1.09 | -26.8 pt [-31.3, -22.0] | 83.6% [82.3%, 84.8%] (2720/3254) | +5.3 pt [+3.4, +7.3] | 32.6 |

| | rule set | win rate over 50.0% | Flee chain ratio at most 1.25 | both act on over 50.0% of turns | all three |
|---|---|---|---|---|---|
| before | baseline @12a166cea566 | not met | not met | confirmed | no |
| after | a-numbers @2b2a5ac3b7e5 | confirmed | met | confirmed | yes |

- Intervals are Wilson 95% score intervals; a change is this row minus the first, with Newcombe's interval for the difference.
- "confirmed" means the whole interval is past the mark, "indicated" that only the point estimate is.
- Turn-level shares count turns, and turns of one run are not independent, so their intervals are narrower than the truth.
- The Flee chain mark (1.25) and the both-act mark (50.0%) are parameters: the designer sets them.

## 4. Tipping points

Novice level `novice`, seeds 13000 to 13399 (400 runs), one number moved at a
time from the proposed set. Flee share is by floor: 1 2 3 4 5 Roof.

**The Roof (the proposed set prints 11 and 11).** The Roof alone sets the win rate.

| Roof asks | win rate | Roof Flee share | P(Flee after Flee) |
|---|---|---|---|
| 15 and 15 | 12.5% [10, 16] | 98% | 73% |
| 13 and 13 | 41.2% [37, 46] | 90% | 65% |
| 12 and 12 | 55.8% [51, 61] | 84% | 60% |
| **11 and 11** | 72.8% [68, 77] | 74% | 53% |
| 10 and 10 | 84.8% [81, 88] | 60% | 46% |
| 9 and 9 | 93.8% [91, 96] | 41% | 39% |

**Floor 5 (proposed x0.4).**

| Floor 5 factor | win rate | Floor 5 Flee share | runs ending on Floor 5 |
|---|---|---|---|
| x0.6 | 55.8% [51, 61] | 61% | 103 of 400 |
| x0.5 | 75.0% [71, 79] | 30% | 8 |
| x0.45 | 69.8% [65, 74] | 13% | 0 |
| **x0.4** | 72.8% [68, 77] | 6% | 0 |
| x0.35 | 74.0% [69, 78] | 5% | 0 |

The novice does as well at x0.5 as at x0.4. The factor is x0.4 for the second
player: on seeds 13000 to 13039 it lost 6 of 20 runs on Floor 5 at x0.45 and
5 to 7 of 40 at x0.4. In the runs read turn by turn the cause was Comrade
Black (Heavy) left as the last card of the floor: a 10-card deck, nothing
played, Fled turn after turn.

**Floors 2 to 4 together (proposed x0.8, x0.7, x0.7).**

| Floors 2-4 factor | win rate | Flee share 2 3 4 | runs ending on Floors 2-4 | unfinished |
|---|---|---|---|---|
| x1 (as printed) | 16.8% [13, 21] | 78 54 60 | 299 of 400 | 2 |
| x0.9 | 47.2% [42, 52] | 39 35 46 | 142 | 0 |
| x0.8 | 72.8% [68, 77] | 20 14 27 | 18 | 0 |
| **x0.8, x0.7, x0.7** | 72.8% [68, 77] | 20 7 13 | 6 | 0 |
| x0.7 | 72.0% [67, 76] | 14 7 12 | 2 | 0 |
| x0.6 | 75.8% [71, 80] | 6 2 4 | 1 | 0 |

The tipping point is between x0.9 and x0.8; below x0.8 the win rate is flat.
Floors 3 and 4 are x0.7 and not x0.8 for the second player: at x0.8 across
Floors 2 to 4 it won 21 of 40 (seeds 13000 to 13039) and lost 12 runs on
Floor 4; at x0.8, x0.7, x0.7 it won 30 of 40.

**The whole ladder moved together.**

| every factor times | win rate | Flee share 1 2 3 4 5 Roof | unfinished |
|---|---|---|---|
| 1.25 | 23.8% [20, 28] | 5 78 32 46 34 92 | 2 |
| 1.1 | 57.0% [52, 62] | 5 61 15 21 14 83 | 1 |
| **1** | 72.8% [68, 77] | 5 20 7 13 6 74 | 0 |
| 0.9 | 93.8% [91, 96] | 5 15 2 7 2 39 | 0 |

**The Roof's Flee line (not in the proposed set).** Seeds 13000 to 13199, 200
runs, Floor 5 at x0.45, Roof 10 and 10. A dearer Roof Flee with a lower Roof
threshold shortens the chain for the novice but costs the second player, whose
deck is about 10 cards: with Floor 5 at x0.4, Roof 10 and 10 and `Both players
Exhaust 15` it won 20 of 40 (seeds 13000 to 13039), against 30 of 40 with the
proposed set.

| Roof Flee line | novice win rate | Roof Flee share | P(Flee after Flee) |
|---|---|---|---|
| Both players Exhaust 5 (printed) | 89.0% [84, 93] | 56% | 43% |
| Exhaust 8 | 83.0% [77, 88] | 53% | 41% |
| Exhaust 12 | 77.5% [71, 83] | 50% | 39% |
| Exhaust 15 | 75.5% [69, 81] | 48% | 37% |
| Exhaust 20 | 73.5% [67, 79] | 46% | 36% |

## 5. The targets

| target | result | |
|---|---|---|
| 1. novice wins over 50% | **pass** | 74.6% search, 74.0% confirm; inside the 55 to 75 aim |
| 2. a Flee does not start a chain | **fail for the novice** | novice: P(Flee after Flee) 52%, P(Flee after Clear) 10%, 42 points apart where the band is 15. The `second` player, which does not hold a dead hand, is inside the band: 22% against 19% on search, 22% against 21% on confirm |
| 3. both characters play on most turns | **pass** | 73% (42% today) |
| 4. no degenerate line | **pass with the Bad Stuff fix** | 0 unfinished in every batch; without the fix the greedy bot stalls in 19 of 100 runs |
| 5. not a walkover | **pass for the novice, not for a careful pair** | novice 74%; level `careful` wins 90 to 92%; Flee share 19% on Floor 2, 12% on Floor 4, 73% on the Roof |
| holds under `second` | **search yes, confirm no** | 75% search, 62% confirm against the novice's 74% |

Why target 2 fails, and why numbers cannot fix it. With the proposed set the
whole game is decided on the Roof: 99% of novice runs reach it, and every
loss but 2 in 200 is there. The Roof is one Relentless card, so every Flee is
followed by the same room. The opening hands meet 11 and 11 on 13% of Roof
turns; the Roof is won by trying again (half the wins are first-try, the rest
take 2 to 7 turns), and 80% of Roof turns after a Flee are Flees. Off the
Roof the chain is still there: within Floors 1 to 5, 34% after a Flee against
7% after a Clear. In both places the cause is the one in section 1: two
Flees in three have nothing played, so the same hand faces the next room.
Lower numbers make Flees rarer; they do not make the next turn after a Flee
any different. The lowest P(Flee after Flee) found by numbers alone was 28%
against 6% after a Clear (Floors 2 to 5 at x0.7, x0.6, x0.6, x0.4, Roof 9 and
9 with `Both players Exhaust 20`; the novice then wins 83%, 200 runs): still
22 points apart.

Also true of this set: the tower no longer gets taller. Floors 2 to 5 and the
Roof all ask for about what one pair of hands makes. Keeping a tower that
grows would mean decks that grow, which is reward-card stats (56 cards), not
tried here because thresholds alone met the win-rate target.

## 6. The Bad Stuff stall: one value per letter

`badStuffPoolEmpty`, all four values. "Unfinished" is a run stopped at the
5,000-command budget.

| | value | today's cards, greedy bot (100 runs) | today's cards, novice (200 runs) | a-numbers thresholds, greedy bot (100) | a-numbers thresholds, novice (400) |
|---|---|---|---|---|---|
| A | `nothing` (today) | 14 unfinished, mean 197 turns, longest 1629 | 0 unfinished, longest 87 | 19 unfinished, longest 1636 | 72.8%, longest 48 |
| B | `exhaust1` | 0 unfinished, longest 59 | 0, longest 61 | 0 unfinished, longest 77 | 72.8%, longest 54 |
| C | `reshuffleScrapped` | 14 unfinished, longest 1635 | 0, longest 633 | not run | 73.5%, longest 48 |
| D | `reshuffleThenExhaust1` | 0 unfinished, longest 62 | 0, longest 69 | not run | 73.5%, longest 51 |

The stall also shows without the greedy bot. On today's game and the confirm
seeds the novice leaves 2, 1, 3 and 2 runs of 400 unfinished at levels
`first-game`, `novice`, `regular` and `careful` (the longest 1,647 turns);
under a-numbers every batch finishes.

C does not close it: Bad Stuff that is never played sits in the hands, not
in the Scrapyard, so there is nothing to reshuffle and the Flee is free again.
B and D both close it and do not move the novice's win rate. The proposed set
takes B because it is one sentence and leaves "nothing ever leaves the
Scrapyard" alone.

## 7. Issue #361's draft Good Stuff pool

`gs361.yaml` alone (today's thresholds), seeds 13000 to 13199: no wins at any
level, with or without it. Runs get a little further with it (more of them
end on Floor 5 and fewer on Floor 3) and none wins.

| rule set | player | seeds | win rate | reached Roof | Flee share by floor (1 2 3 4 5 Roof) | P(Flee after Flee) | P(Flee after Clear) | both act | turns (mean, max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:first-game | 13000+200 | 0.0% [0, 2] (0/200) | 0% | 17 69 74 76 90 | 74% | 51% | 43% | 32, 88 | 0 |
| gs361 | novice:first-game | 13000+200 | 0.0% [0, 2] (0/200) | 0% | 15 69 76 77 87 | 76% | 51% | 43% | 32, 66 | 0 |
| baseline | novice:novice | 13000+200 | 0.0% [0, 2] (0/200) | 0% | 5 58 52 60 88 | 71% | 38% | 49% | 35, 87 | 0 |
| gs361 | novice:novice | 13000+200 | 0.0% [0, 2] (0/200) | 1% | 5 59 52 57 88 100 | 73% | 37% | 47% | 38, 88 | 0 |
| baseline | novice:regular | 13000+200 | 0.0% [0, 2] (0/200) | 2% | 1 82 33 49 88 100 | 86% | 28% | 36% | 60, 1644 | 1 |
| gs361 | novice:regular | 13000+200 | 0.0% [0, 2] (0/200) | 0% | 1 69 32 45 88 100 | 80% | 28% | 44% | 49, 1239 | 1 |
| baseline | novice:careful | 13000+200 | 0.0% [0, 2] (0/200) | 4% | 0 36 22 38 87 100 | 74% | 23% | 57% | 43, 98 | 0 |
| gs361 | novice:careful | 13000+200 | 0.0% [0, 2] (0/200) | 2% | 0 38 22 35 86 100 | 74% | 23% | 54% | 43, 113 | 0 |

On top of a-numbers (`a-numbers-gs361.yaml`):

| rule set | player | seeds | win rate | reached Roof | Flee share by floor (1 2 3 4 5 Roof) | P(Flee after Flee) | P(Flee after Clear) | both act | turns (mean, max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|
| a-numbers | novice:novice | 13000+1000 | 74.6% [72, 77] (746/1000) | 99% | 4 19 6 12 5 73 | 52% | 10% | 73% | 28, 54 | 0 |
| a-numbers-gs361 | novice:novice | 13000+1000 | 78.2% [76, 81] (782/1000) | 99% | 4 19 6 9 5 69 | 51% | 9% | 72% | 28, 52 | 0 |
| a-numbers | novice:first-game | 13000+400 | 43.2% [38, 48] (173/400) | 86% | 16 31 26 39 22 88 | 55% | 25% | 63% | 32, 61 | 0 |
| a-numbers-gs361 | novice:first-game | 13000+400 | 49.0% [44, 54] (196/400) | 88% | 14 33 26 38 23 85 | 56% | 24% | 62% | 33, 72 | 0 |
| a-numbers | novice:regular | 13000+400 | 83.0% [79, 86] (332/400) | 100% | 1 12 1 5 3 67 | 58% | 5% | 69% | 29, 45 | 0 |
| a-numbers-gs361 | novice:regular | 13000+400 | 88.8% [85, 91] (355/400) | 100% | 1 12 1 4 4 58 | 52% | 5% | 66% | 29, 49 | 0 |
| a-numbers | novice:careful | 13000+400 | 90.0% [87, 93] (360/400) | 100% | 0 6 1 4 2 58 | 51% | 4% | 65% | 31, 43 | 0 |
| a-numbers-gs361 | novice:careful | 13000+400 | 92.0% [89, 94] (368/400) | 100% | 0 6 0 3 4 54 | 51% | 3% | 63% | 30, 48 | 0 |
| a-numbers | second | 13000+100 | 75.0% [66, 82] (75/100) | 83% | 2 28 18 17 22 33 | 22% | 19% | 85% | 33, 45 | 0 |
| a-numbers-gs361 | second | 13000+100 | 73.0% [64, 81] (73/100) | 77% | 0 27 17 18 22 13 | 18% | 18% | 84% | 32, 43 | 0 |

Confirm seeds:

| rule set | player | seeds | win rate | reached Roof | Flee share by floor (1 2 3 4 5 Roof) | P(Flee after Flee) | P(Flee after Clear) | both act | turns (mean, max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|
| a-numbers-gs361 | novice:first-game | 14000+400 | 50.2% [45, 55] (201/400) | 90% | 14 28 25 37 22 85 | 55% | 24% | 63% | 32, 55 | 0 |
| a-numbers-gs361 | novice:novice | 14000+400 | 78.0% [74, 82] (312/400) | 99% | 5 16 4 9 6 70 | 53% | 8% | 71% | 28, 44 | 0 |
| a-numbers-gs361 | novice:regular | 14000+400 | 85.5% [82, 89] (342/400) | 100% | 1 11 1 3 5 64 | 57% | 5% | 67% | 29, 51 | 0 |
| a-numbers-gs361 | novice:careful | 14000+400 | 92.8% [90, 95] (371/400) | 100% | 0 7 1 3 3 49 | 47% | 3% | 62% | 31, 43 | 0 |
| a-numbers-gs361 | second | 14000+100 | 74.0% [65, 82] (74/100) | 86% | 2 26 20 18 21 31 | 22% | 19% | 84% | 33, 42 | 0 |

The draft pool is worth about 4 points to the novice (74.6% to 78.2% on
search, 74.0% to 78.0% on confirm) and 6 to 9 points at level `first-game`.

The lettered rows of `gs361.yaml`, each measured on top of a-numbers-gs361,
novice level `novice`, seeds 13000 to 13999 (1,000 runs each):

| row | variant | win rate | both act | Roof Flee share |
|---|---|---|---|---|
| | a-numbers, today's pool | 74.6% [72, 77] | 73% | 73% |
| | a-numbers-gs361 as written (A, B, C not applied; D at cost 1) | 78.2% [76, 81] | 72% | 69% |
| D | Cutting Torch as Woah x1 but still cost 2 | 79.1% [76, 82] | 72% | 70% |
| C | Duct Tape & Wire cut as well | 76.2% [73, 79] | 70% | 72% |
| A, B | Power Glove and Springy Boots cut as well (the cards that took Pry Bar's and Coil Of Cable's place) | 84.4% [82, 87] | 78% | 63% |
| A, B, C | all three cut | 74.7% [72, 77] | 76% | 72% |

- **D.** Cost 1 or cost 2 on a single Woah Cutting Torch makes no measurable
  difference (78.2% against 79.1%).
- **A, B.** Cutting Power Glove and Springy Boots is the largest effect in the
  table: plus 6 points, and both characters play on 78% of turns against 72%.
  They are 10 of the pool's cards, and each is worth as much held as played.
- **C.** Cutting Duct Tape & Wire costs about 2 points alone (inside the
  noise) and, with A and B cut too, takes back all of their gain: it is the
  pool's plain Scramble card, and Scramble is the stat the decks are short of.
- **E.** Not measured: "unchanged" was read as no override.

## 8. What was asked of the engine and not built

One request, not implemented, a machine proposal: a Flee-line clause that
changes the hand, for example "Both players discard their hand" (or "discard
N cards from your hand"). The card grammar (`tools/cards.mjs`) reads only
Exhaust, Bad Stuff, Good Stuff, Level Up and Scrap clauses, so no printed
line can do it today. It is the one printed change that goes at the cause of
the chain found in sections 1 and 5.

## 9. Three runs to replay

Rule set `a-numbers`, player `novice` (level `novice`).

- **13111, a typical win.** 28 turns. One Flee on the Roof with nothing
  played, then 13 and 12 against 11 and 11.
- **13052, a typical loss.** Reaches the Roof, holds the same hand through
  three Flees with nothing played, then puts down 9 and 8 and the run ends.
- **13061, the closest finish.** Wins on the fifth Roof turn, 13 and 12, with
  Red down to 3 cards.
