# d-chain-gone: the evidence

The alternative to d-chain: the same rule, "When you Flee, discard your hand", and a second one, "A Room you
Flee leaves the floor", with floors 2-4 on one factor (x0.9). The diagnosis, the candidates, the tipping
points, the lettered questions and what passes are in [d-chain.evidence.md](d-chain.evidence.md); this file
holds d-chain-gone's own rows. Machine proposal; nothing is ruled.

## Confirm: seeds 19500-19999, run once

| rule set | player | runs | wins (95%) | P(Flee after Flee) | P(Flee after Clear) | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:novice | 500 | 0% [0%, 1%] | 78% | 37% | 41 | 42% | 4 / 74 / 53 / 59 / 88 / 100 | 24 / 179 / 141 / 154 / 2 | 42.1 (1511) | 1 |
| baseline | second | 40 | 0% [0%, 9%] | 49% | 27% | 22 | 78% | 1 / 26 / 35 / 39 / 80 / - | 0 / 6 / 18 / 16 / 0 | 29.6 (43) | 0 |
| d-chain-gone | novice:first-game | 500 | 22% [19%, 26%] | 60% | 41% | 18 | 56% | 13 / 37 / 53 / 68 / 52 / 72 | 11 / 106 / 149 / 19 / 215 | 29.9 (52) | 0 |
| d-chain-gone | novice:novice | 500 | 69% [65%, 73%] | 35% | 21% | 14 | 75% | 3 / 24 / 20 / 35 / 22 / 49 | 3 / 14 / 29 / 2 / 452 | 30.2 (42) | 0 |
| d-chain-gone | novice:regular | 500 | 84% [80%, 87%] | 26% | 12% | 13 | 77% | 1 / 16 / 9 / 20 / 13 / 41 | 0 / 3 / 7 / 1 / 489 | 31.6 (45) | 0 |
| d-chain-gone | novice:careful | 500 | 87% [84%, 90%] | 25% | 10% | 15 | 74% | 0 / 13 / 6 / 16 / 12 / 34 | 1 / 2 / 5 / 0 / 492 | 32.7 (43) | 0 |
| d-chain-gone | second | 100 | 32% [24%, 42%] | 34% | 23% | 11 | 83% | 0 / 24 / 28 / 35 / 39 / 32 | 1 / 10 / 31 / 11 / 47 | 27.1 (41) | 0 |

## Search: seeds 19000-19499

| rule set | player | runs | wins (95%) | P(Flee after Flee) | P(Flee after Clear) | gap | both act | Flee share by floor 1-5, Roof | ended on floor 2/3/4/5/Roof | turns mean (max) | unfinished |
|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | novice:first-game | 500 | 0% [0%, 1%] | 79% | 49% | 30 | 39% | 16 / 77 / 73 / 77 / 90 / - | 75 / 275 / 124 / 26 / 0 | 35.7 (1544) | 1 |
| baseline | novice:novice | 500 | 0% [0%, 1%] | 71% | 39% | 32 | 48% | 5 / 59 / 52 / 59 / 89 / 100 | 23 / 178 / 137 / 158 / 4 | 37.7 (179) | 0 |
| baseline | novice:regular | 500 | 0% [0%, 1%] | 80% | 27% | 53 | 45% | 1 / 67 / 33 / 50 / 88 / 100 | 8 / 91 / 135 / 258 / 8 | 47.6 (1635) | 1 |
| baseline | novice:careful | 500 | 0% [0%, 1%] | 75% | 22% | 53 | 57% | 0 / 32 / 22 / 39 / 87 / 100 | 8 / 69 / 91 / 320 / 12 | 42.1 (70) | 0 |
| baseline | second | 40 | 0% [0%, 9%] | 55% | 27% | 28 | 76% | 0 / 28 / 34 / 41 / 83 / - | 1 / 3 / 14 / 22 / 0 | 31.4 (41) | 0 |
| d-chain-gone | novice:first-game | 500 | 19% [16%, 23%] | 60% | 41% | 19 | 56% | 13 / 36 / 52 / 69 / 52 / 75 | 11 / 109 / 158 / 22 / 200 | 29.6 (53) | 0 |
| d-chain-gone | novice:novice | 500 | 71% [67%, 75%] | 34% | 21% | 14 | 75% | 5 / 24 / 22 / 33 / 21 / 48 | 2 / 23 / 21 / 2 / 452 | 30.2 (44) | 0 |
| d-chain-gone | novice:regular | 500 | 86% [83%, 89%] | 24% | 12% | 12 | 78% | 1 / 15 / 9 / 19 / 13 / 36 | 1 / 3 / 8 / 0 / 488 | 31.3 (43) | 0 |
| d-chain-gone | novice:careful | 500 | 90% [87%, 92%] | 23% | 9% | 13 | 75% | 0 / 12 / 6 / 15 / 10 / 34 | 0 / 2 / 3 / 0 / 495 | 32.5 (44) | 0 |
| d-chain-gone | second | 40 | 48% [33%, 63%] | 33% | 23% | 10 | 82% | 0 / 23 / 27 / 28 / 43 / 14 | 0 / 1 / 8 / 9 / 22 | 30.0 (39) | 0 |

## What the second rule does (novice, 300 runs, seeds 19000-19299, d-chain's numbers)

| rule | wins | P(Flee after Flee) | P(Flee after Clear) | turns per run |
|---|---|---|---|---|
| hand kept, Fled room to the bottom (today's rules) | 54% | 51% | 22% | 33.8 |
| hand kept, Fled Room leaves | 62% | 47% | 20% | 30.1 |
| hand discarded, Fled room to the bottom (d-chain) | 74% | 35% | 20% | 32.8 |
| hand discarded, Fled Room leaves | 80% | 27% | 18% | 29.2 |

d-chain-gone spends that margin on floor 4, which stays at x0.9 instead of x0.8. On the confirm seeds it
measures the same as d-chain (69% wins, 35% against 21%), so the second rule buys one threshold factor, not
a shorter chain. Its cost: about 2 turns a run, the rewards of the rooms Fled, and floor 4 is where its
losses are (29 of 500 novice runs end there, against 5 under d-chain).

## Tipping points (novice, 300 runs, seeds 19000-19299)

| what | value | wins | P(Flee after Flee) | P(Flee after Clear) |
|---|---|---|---|---|
| floors 2-4 | x1.0 | 49% | 48% | 29% |
| | **x0.9** | 71% | 34% | 21% |
| floor 5 | x0.6 | 59% | 45% | 24% |
| | **x0.5** | 71% | 34% | 21% |
| Roof | 11/11 | 55% | 36% | 21% |
| | **10/10** | 71% | 34% | 21% |
| Roof Flee line | Exhaust 10 | 82% | 34% | 21% |
| | **Exhaust 15** | 71% | 34% | 21% |
