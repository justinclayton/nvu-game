# Why agent playtesters win where the bots lose: the holding gap

A check for the rules lab. Three source-blind agent playtesters each won their run with 0 or 1 Flee
(`blind-playtests/`), on rule sets where `novice:careful` wins about one run in ten and the stronger
bots win none. This page says what the agents did that the bots do not, describes a new player
(`holder`) built to play that way, and gives its numbers.

- **Script.** `design/lab/checks/holding-gap.ts`, run from `app/` with
  `node_modules/.bin/tsx --tsconfig tsconfig.json ../design/lab/checks/holding-gap.ts <mode>`. Modes:
  `agents` (replay the three recorded runs), `bots <ruleset> <player> <from> <count>`,
  `agree <player>`.
- **Seeds.** 21000 to 21499 for looking and tuning; 21500 to 21699 once, at the end, for confirmation.
- **Player.** `app/src/sim/players/holder/`, registered in the lab as `holder` (levels `fast`,
  `default`, `best`). No existing player, card, rule or rule set was changed.

## The short answer

The agents treat a card that reads `Holding: +3` as a standing stat. They take every Good Stuff card
offered, keep the held-stat cards in hand for the rest of the run, and from Floor 3 stop taking Level
Ups. By Floor 3 or 4 their two hands hold about 3 to 5 such cards, worth up to 10 Oomph and 10
Scramble before a card is played. The bots own the same cards and pay them away as costs, play them, or lose
them to a Flee.

`holder` plays the agents' way with honest information. On the three rule sets the agents were given:

| Rule set | agent | `holder`, confirmation seeds | best earlier bot |
| --- | --- | --- | --- |
| `d-chain` | won, 1 Flee | 189/200 (94.5%) | - |
| `a-numbers` | won, 0 Flees | 200/200 (100%) | - |
| `p-roof-half` | won, 0 Flees | 93/200 (46.5%) | `novice:careful` 5/50; `second` 0/50; `strong:fast` 0/50 |

So the gap closes on `d-chain` and `a-numbers` and about halfway on `p-roof-half`, where `holder`
still Flees on a third of Floor 5 turns and half of Roof turns and the agent did not Flee at all. One
agent run is one run: it cannot say whether an agent wins `p-roof-half` 60% or 95% of the time.

## Diagnosis: what the agents do, by floor

Columns, per run and per floor unless a share: `Holding owned` is held-stat cards in hands, decks and
discards; `Holding in hand` and `held O / S` are read at the start of each Play phase; `Clear before any
play` is the share of turns where the room's Clear line was already met by held stats; `paid as cost`
and `discarded` count held-stat cards; `GS taken/offered` counts Good Stuff spreads.

### agent p-roof-half-770004: Victory, turn 34

| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 7.0 | 0% | 0.1 | 0.1 | 0.4 / 0.0 | 0% | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 1.0/1.0 | 1.0/1.0 | 13.0/13.0 | 82% |
| 2 | 1 | 7.0 | 0% | 1.3 | 1.3 | 3.0 / 0.9 | 0% | 4.7 | 0.0 | 0.0 | 0.0 | 0.0 | 5.0/5.0 | 1.0/2.0 | 11.0/13.0 | 92% |
| 3 | 1 | 7.0 | 0% | 3.7 | 3.4 | 5.6 / 7.0 | 0% | 3.0 | 0.0 | 0.0 | 0.0 | 0.0 | 7.0/7.0 | 3.0/3.0 | 6.0/10.0 | 69% |
| 4 | 1 | 6.0 | 0% | 6.7 | 4.7 | 10.0 / 6.5 | 33% | 2.8 | 1.0 | 1.0 | 0.0 | 0.0 | 7.0/7.0 | 2.0/2.0 | 1.0/10.0 | 82% |
| 5 | 1 | 6.0 | 0% | 6.8 | 3.8 | 8.0 / 6.0 | 17% | 3.3 | 0.0 | 0.0 | 0.0 | 3.0 | 6.0/6.0 | 3.0/3.0 | 2.0/9.0 | 80% |
| 6 | 1 | 1.0 | 0% | 9.0 | 0.0 | 0.0 / 0.0 | 0% | 7.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0/0.0 | 0.0/0.0 | 0.0/0.0 | 100% |

Good Stuff spreads by room: F1 Gross Thing x1; F2 Automated Defense Turret x2; F2 Overgrown Hydroponics Bay x3; F3 Mercenaries x3; F3 Crumbling Armory x2; F3 Slimy Bio-Hazard Containment x2; F4 Regular Monster 4 x3; F4 Sexy Blob x4; F5 The Authorities x4; F5 Double Dark Hallway of Death x2

### agent d-chain-770001: Victory, turn 31

| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 7.0 | 0% | 0.0 | 0.0 | 0.0 / 0.0 | 0% | 2.9 | 0.0 | 0.0 | 0.0 | 0.0 | 1.0/1.0 | 0.0/0.0 | 13.0/13.0 | 91% |
| 2 | 1 | 8.0 | 13% | 0.8 | 0.4 | 0.4 / 0.8 | 0% | 3.3 | 0.0 | 0.0 | 1.0 | 0.0 | 4.0/4.0 | 2.0/3.0 | 13.0/13.0 | 92% |
| 3 | 1 | 7.0 | 0% | 3.1 | 2.9 | 4.7 / 3.9 | 0% | 3.0 | 0.0 | 0.0 | 0.0 | 0.0 | 9.0/9.0 | 3.0/4.0 | 8.0/10.0 | 77% |
| 4 | 1 | 5.0 | 0% | 5.0 | 2.8 | 1.2 / 7.2 | 0% | 3.2 | 0.0 | 1.0 | 0.0 | 0.0 | 6.0/6.0 | 1.0/3.0 | 1.0/8.0 | 78% |
| 5 | 1 | 3.0 | 0% | 6.0 | 1.3 | 2.0 / 2.0 | 0% | 3.7 | 0.0 | 1.0 | 0.0 | 1.0 | 0.0/0.0 | 0.0/0.0 | 0.0/6.0 | 100% |
| 6 | 1 | 1.0 | 0% | 6.0 | 1.0 | 0.0 / 3.0 | 0% | 4.0 | 0.0 | 0.0 | 0.0 | 1.0 | 0.0/0.0 | 0.0/0.0 | 0.0/0.0 | 100% |

Good Stuff spreads by room: F1 Gross Thing x1; F2 Automated Defense Turret x2; F2 Overgrown Hydroponics Bay x2; F3 Crumbling Armory x4; F3 Scrap Pile x3; F3 Slimy Bio-Hazard Containment x2; F4 Regular Monster 4 x2; F4 Sexy Blob x4

### agent a-numbers-770002: Victory, turn 28

| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 7.0 | 0% | 0.0 | 0.0 | 0.0 / 0.0 | 0% | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 1.0/1.0 | 0.0/0.0 | 13.0/13.0 | 91% |
| 2 | 1 | 7.0 | 0% | 1.7 | 1.7 | 2.6 / 3.4 | 29% | 2.4 | 0.0 | 0.0 | 0.0 | 0.0 | 4.0/4.0 | 4.0/4.0 | 10.0/13.0 | 92% |
| 3 | 1 | 6.0 | 0% | 6.3 | 5.0 | 9.0 / 6.0 | 50% | 1.5 | 0.0 | 0.0 | 0.0 | 0.0 | 8.0/8.0 | 4.0/4.0 | 3.0/10.0 | 73% |
| 4 | 1 | 3.0 | 0% | 8.3 | 4.3 | 6.0 / 10.0 | 67% | 2.0 | 0.0 | 0.0 | 0.0 | 0.0 | 6.0/6.0 | 2.0/2.0 | 0.0/8.0 | 100% |
| 5 | 1 | 4.0 | 0% | 10.8 | 4.5 | 6.0 / 7.5 | 50% | 1.3 | 0.0 | 0.0 | 0.0 | 0.0 | 6.0/6.0 | 1.0/1.0 | 0.0/7.0 | 100% |
| 6 | 1 | 1.0 | 0% | 11.0 | 1.0 | 0.0 / 3.0 | 0% | 5.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0/0.0 | 0.0/0.0 | 0.0/0.0 | 100% |

Good Stuff spreads by room: F1 Gross Thing x1; F2 Automated Defense Turret x2; F2 Overgrown Hydroponics Bay x2; F3 Mercenaries x2; F3 Crumbling Armory x4; F3 Scrap Pile x2; F4 Regular Monster 4 x2; F4 Sexy Blob x4; F5 Double Dark Hallway of Death x2; F5 The Authorities x4

What the three have in common:

- **Floors 1 and 2 are farmed.** All 7 rooms of each floor are entered (7 turns), with 82 to 92% of
  lines met on a Clear, and every Level Up taken (13 of 13 on Floor 1).
- **Every Good Stuff spread is taken**: 26, 20 and 25 cards over the run.
- **Level Ups stop.** 6 to 8 of 10 on Floor 3 (3 of 10 in the a-numbers run), then 0 to 2 of 6 to 10
  on Floors 4 and 5. The deck stays small, so the same held-stat cards come back.
- **Held-stat cards stay in hand.** Over a whole run 0 to 1 is played and 0 to 2 paid as a cost.
- **Late turns are short.** 1.3 to 3.7 cards played a turn on Floors 4 and 5; in the a-numbers run
  half to two thirds of those turns were a Clear before any card was played.

## The same table for the bots

`p-roof-half`, seeds 21000 to 21049.

### novice:careful on p-roof-half, seeds 21000+50: 5/50 won, 0.7 s/run

| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 50 | 5.0 | 0% | 0.0 | 0.0 | 0.0 / 0.1 | 0% | 2.5 | 0.0 | 0.1 | 0.0 | 0.0 | 0.2/0.2 | 0.1/0.1 | 9.1/9.1 | 77% |
| 2 | 50 | 7.9 | 32% | 0.3 | 0.2 | 0.3 / 0.3 | 0% | 2.3 | 0.0 | 0.4 | 0.3 | 0.0 | 1.9/1.9 | 0.8/1.1 | 9.5/9.5 | 76% |
| 3 | 50 | 8.3 | 18% | 2.6 | 1.5 | 2.3 / 2.1 | 0% | 3.3 | 0.4 | 3.6 | 1.8 | 0.8 | 7.2/7.2 | 3.3/4.0 | 10.3/10.3 | 70% |
| 4 | 47 | 10.5 | 35% | 3.6 | 1.3 | 2.1 / 1.7 | 0% | 2.7 | 0.4 | 2.9 | 3.7 | 1.1 | 4.1/4.1 | 1.6/2.1 | 10.9/10.9 | 63% |
| 5 | 38 | 13.0 | 66% | 4.4 | 1.3 | 2.0 / 1.7 | 0% | 1.5 | 0.3 | 2.3 | 8.9 | 3.8 | 2.6/2.6 | 0.9/1.2 | 5.2/5.2 | 70% |
| 6 | 14 | 4.9 | 93% | 4.1 | 0.9 | 1.5 / 1.1 | 0% | 1.4 | 0.1 | 0.4 | 3.3 | 3.4 | 0.0/0.0 | 0.0/0.0 | 0.0/0.0 | 100% |

Good Stuff spreads per run, top rooms: Sexy Blob 2.9; Crumbling Armory 2.6; Scrap Pile 1.8; Mercenaries 1.8; The Authorities 1.1; Slimy Bio-Hazard Containment 1.1; Automated Defense Turret 1.0; Regular Monster 4 1.0

### second on p-roof-half, seeds 21000+50: 0/50 won, 2.3 s/run

| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 50 | 5.2 | 2% | 0.3 | 0.2 | 0.1 / 0.4 | 1% | 4.4 | 0.6 | 0.1 | 0.0 | 0.1 | 1.4/1.4 | 0.5/0.9 | 8.0/8.6 | 89% |
| 2 | 50 | 7.5 | 31% | 0.7 | 0.4 | 0.4 / 0.9 | 0% | 3.9 | 1.7 | 0.8 | 0.3 | 0.2 | 2.0/2.8 | 0.5/1.4 | 7.1/8.4 | 82% |
| 3 | 48 | 7.3 | 29% | 1.1 | 0.6 | 0.7 / 1.3 | 0% | 4.8 | 3.0 | 1.3 | 0.6 | 0.4 | 3.5/6.2 | 0.9/3.1 | 5.7/7.4 | 71% |
| 4 | 44 | 8.3 | 45% | 1.1 | 0.6 | 0.8 / 1.4 | 0% | 3.8 | 2.7 | 1.9 | 0.6 | 0.7 | 1.5/2.2 | 0.5/1.3 | 5.8/7.4 | 72% |
| 5 | 24 | 9.8 | 70% | 1.6 | 1.0 | 1.1 / 2.3 | 0% | 1.8 | 2.5 | 1.0 | 4.3 | 2.1 | 0.9/1.6 | 0.3/0.7 | 3.8/4.9 | 64% |

Good Stuff spreads per run, top rooms: Crumbling Armory 2.8; Automated Defense Turret 1.7; Sexy Blob 1.4; Scrap Pile 1.3; Mercenaries 1.2; Overgrown Hydroponics Bay 1.1; Slimy Bio-Hazard Containment 0.8; Puzzle Room 0.8

### strong:fast on p-roof-half, seeds 21000+50: 0/50 won, 0.8 s/run

| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 50 | 4.8 | 29% | 0.3 | 0.3 | 0.3 / 0.6 | 0% | 2.3 | 0.1 | 0.1 | 0.2 | 0.1 | 1.5/1.5 | 0.8/0.9 | 2.5/3.8 | 69% |
| 2 | 50 | 11.1 | 63% | 0.7 | 0.4 | 0.4 / 0.8 | 1% | 1.7 | 0.4 | 0.3 | 0.8 | 0.2 | 1.3/1.4 | 0.5/0.6 | 4.4/5.0 | 57% |
| 3 | 42 | 8.7 | 74% | 0.8 | 0.4 | 0.7 / 0.6 | 0% | 1.6 | 0.5 | 0.2 | 0.8 | 1.1 | 1.6/1.7 | 0.7/1.0 | 3.1/3.6 | 53% |
| 4 | 26 | 11.1 | 68% | 1.5 | 0.7 | 1.0 / 1.3 | 0% | 1.9 | 0.8 | 0.7 | 1.6 | 2.3 | 1.5/1.8 | 0.6/0.8 | 4.5/5.1 | 58% |
| 5 | 11 | 14.0 | 82% | 1.9 | 0.9 | 1.5 / 1.5 | 1% | 0.8 | 0.5 | 0.4 | 4.3 | 5.3 | 1.1/1.3 | 0.3/0.4 | 3.0/3.5 | 57% |
| 6 | 1 | 2.0 | 100% | 3.0 | 1.5 | 0.0 / 4.5 | 0% | 2.5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0/0.0 | 0.0/0.0 | 0.0/0.0 | - |

Good Stuff spreads per run, top rooms: Gross Thing 0.9; Automated Defense Turret 0.8; Crumbling Armory 0.7; Sexy Blob 0.7; Puzzle Room 0.7; Overgrown Hydroponics Bay 0.5; Mercenaries 0.4; Scrap Pile 0.3

### holder on p-roof-half, seeds 21000+50: 21/50 won, 1.3 s/run

| Floor | runs | turns/run | Flee share | Holding owned | Holding in hand | held O / S | Clear before any play | cards played/turn | Holding played | paid as cost | discarded | Exhausted | GS taken/offered | Holding GS taken/offered | LU taken/offered | lines met on a Clear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 50 | 7.0 | 0% | 0.9 | 0.9 | 1.2 / 1.5 | 2% | 2.7 | 0.0 | 0.0 | 0.0 | 0.0 | 2.2/2.2 | 1.2/1.2 | 10.3/11.0 | 85% |
| 2 | 50 | 6.7 | 7% | 2.0 | 1.7 | 2.7 / 3.0 | 10% | 3.5 | 0.2 | 0.5 | 0.2 | 0.1 | 2.8/3.2 | 1.6/1.6 | 6.7/9.7 | 77% |
| 3 | 50 | 5.6 | 3% | 4.6 | 3.9 | 6.4 / 6.6 | 15% | 3.3 | 0.3 | 0.9 | 0.2 | 0.4 | 5.2/6.4 | 3.4/3.4 | 3.0/8.0 | 70% |
| 4 | 50 | 7.0 | 11% | 5.9 | 4.1 | 6.9 / 6.9 | 20% | 2.9 | 1.4 | 1.8 | 2.0 | 0.5 | 1.9/3.6 | 1.7/1.7 | 4.5/10.2 | 67% |
| 5 | 47 | 7.8 | 33% | 7.0 | 4.7 | 7.9 / 7.6 | 15% | 2.3 | 1.8 | 2.6 | 8.5 | 2.8 | 2.3/3.4 | 0.9/0.9 | 3.3/8.8 | 78% |
| 6 | 32 | 1.8 | 64% | 7.3 | 3.0 | 4.8 / 4.8 | 0% | 3.0 | 0.7 | 0.7 | 2.3 | 1.8 | 0.0/0.0 | 0.0/0.0 | 0.0/0.0 | 100% |

Good Stuff spreads per run, top rooms: Crumbling Armory 3.0; Sexy Blob 2.9; The Authorities 2.2; Overgrown Hydroponics Bay 1.7; Mercenaries 1.6; Automated Defense Turret 1.4; Scrap Pile 1.4; Puzzle Room 1.2

## Where the bots diverge, in code

**`novice` (`app/src/sim/players/novice/`).** It owns the cards (2.6 held-stat cards by Floor 3, 4.4 by
Floor 5) and has 1.3 to 1.5 of them in hand, for about 2 held Oomph and 2 held Scramble.

- `play.ts:43-49`, `keepWorth`: what to keep while paying a cost is priced from printed stats only:
  `const toward = printedToward(card, need);` then `0.2 * (card.oomph + card.scramble)`. Power Glove
  and Springy Boots print small numbers and Electric Surge Suit prints 0/0, so they are the first cards
  paid: 3.6 held-stat cards paid as a cost per run on Floor 3 alone. The file's header says "Nothing
  past the end of this turn is looked at."
- `value.ts:72`: a card left in hand is worth `b.hand * VALUES.kept * params.payCare`, with
  `kept: 0.5` (line 52), the same for a starter and a Power Glove.
- `pending.ts:35`, `cardAppeal`: `const stats = card.oomph + card.scramble + (card.conditionalStat ? 3 : 0);`
  A held bonus is not in it.
- `pending.ts:75`, `usualOutput`: `oomph += plays * mean((x) => x.oomph);` The pair's idea of what it
  can make leaves held stats out, so rooms it could Clear on held stats look too hard.
- `pending.ts:217-218`: a Level Up is always taken (`bestBy(pending.cards, ...)`, never the `null`
  choice): 10.9 of 10.9 on Floor 4. The deck grows and the held-stat cards come round less often.
- `pending.ts:129`: the Stairwell is entered as soon as it looks beatable
  (`appeal -= params.stairsCaution * 20 * (1 - bestChance)`): 5.0 turns on Floor 1 against the agents'
  7, and 0.2 Good Stuff on Floor 1 against 1.
- Each Flee then discards the hand: 8.9 held-stat cards discarded per run on Floor 5.

**`second` (`app/src/sim/players/second/evaluate.ts`).** `knapsack`, lines 151-154:
`if (holding > 0 && holding >= played) { playable.push({ use: 1, value: holding, share: chance }); return; }`
A held stat is counted as one turn's output that takes a hand slot, the same as a played card. It
plays its held-stat cards (3.0 per run on Floor 3) and declines Good Stuff (3.5 taken of 6.2 offered on
Floor 3; 0.9 of 3.1 held-stat spreads). It owns 1.1 held-stat cards where the agents own 3 to 6.

**`strong` (`app/src/sim/players/strong/`).**

- `model.ts:85`: `goodStuff: 0.5`. A Good Stuff card is half a Level Up to the planner.
- `model.ts:416`: a hand card is worth `w.hand * (cw.dead ? cw.worth * 0.5 : cw.rate - d.meanRate)`: its
  play rate against the deck's average. Nothing in the value counts stats that stand in hand.
- `values.ts:322-324`: "Playing a held card gives up its held line..." and then
  `Math.max(0, avg((m) => m.oomph) + Math.max(0, heldOomph))`: the held bonus is folded into what the
  card gives when played, so a Power Glove is a good card to play, not a stat to stand on.
- It Flees 29% of Floor 1 turns and takes 2.5 Level Ups there, so the run is lost before held stats
  matter.

## What `holder` does

Files: `model.ts` (the value of a table), `turn.ts` (one turn's plays), `player.ts` (the choices),
`holder.test.ts`.

- **Honest information.** It reads hands, discards, exhaust piles, play zones, the rooms pile,
  revealed cards and pile counts. Before any look ahead it calls the strong player's `determinize`,
  which reshuffles every face-down pile from a seed built from visible information. Tests check that
  the command chosen and the model's value do not change when the hidden piles are permuted and the
  engine seed is changed.
- **Counts what stands in hand.** The value of a table includes the held Oomph and Scramble in the two
  hands (weight 3 per point), the held stats the next draw is expected to bring (from deck and discard
  as multisets), held stats owned elsewhere (0.8), and those in the exhaust pile (0.4, as Ascending
  brings them back). It also counts how many stat points the hands are short of the floor's cheapest
  way up.
- **Keeps held-stat cards.** A turn is planned two ways and the better kept: the strong player's
  search, and a direct list of "keep these, play those, pay with these" plans for each line of the
  room, each played out on the determinized table. Since a held card in hand is worth more than its
  play, plans that keep them win unless the line needs them. For `Exhaust X` it gives up Bad Stuff
  first and held-stat cards last.
- **Good Stuff and rooms.** Each room on offer and each reward is played ahead to the next turn in 2 to
  4 determinized copies and valued. A way up is entered only when no room on offer is worth at least 1
  point of value, or when the look ahead says the way up is sure.
- **Level Ups.** Taken only when the card adds at least 0.25 over declining: 10.3 of 11 on Floor 1,
  3.0 of 8.0 on Floor 3.
- **Speed.** 1.2 to 1.4 s a run at the default level on this machine with two jobs running.

Its own row above (`p-roof-half`, 21000 to 21049): 7.0 turns on Floor 1, 3.9 to 4.7 held-stat cards in
hand on Floors 3 to 5 for 6 to 8 held Oomph and Scramble each, every held-stat Good Stuff taken.

## Measurements

`holder` at the default level, `batch.ts --jobs 2`, 200 runs each. Won shows the 95% Wilson interval.
No run was unfinished or aborted.

Tuning seeds, 21000 to 21199. The weights were chosen on `p-roof-half` with seeds 21000 to 21399, so
that row is in-sample.

| Rule set | Won | Flee share by floor 1 / 2 / 3 / 4 / 5 / Roof, % | P(Flee after Flee) | P(Flee after Clear) | both act | turns | unfinished | s/run |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `baseline` | 0/200 (0.0%, 0 to 2) | 0 / 10 / 11 / 26 / 69 / 100 | 60% | 16% | 53% | 38.3 | 0 | 1.2 |
| `p-rule-only` | 0/200 (0.0%, 0 to 2) | 0 / 5 / 2 / 12 / 62 / 100 | 70% | 10% | 60% | 36.5 | 0 | 1.2 |
| `p-roof-half` | 112/200 (56.0%, 49 to 63) | 0 / 5 / 2 / 9 / 34 / 51 | 60% | 7% | 63% | 35.2 | 0 | 1.3 |
| `d-chain` | 194/200 (97.0%, 94 to 99) | 0 / 2 / 1 / 1 / 1 / 4 | 9% | 1% | 53% | 34.6 | 0 | 1.2 |
| `a-numbers` | 199/200 (99.5%, 97 to 100) | 0 / 2 / 1 / 1 / 1 / 6 | 13% | 1% | 46% | 35.7 | 0 | 1.4 |
| `e-combined` | 195/200 (97.5%, 94 to 99) | 0 / 1 / 0 / 0 / 0 / 2 | 4% | 0% | 46% | 35.3 | 0 | 1.3 |

Confirmation seeds, 21500 to 21699, run once after the player was fixed.

| Rule set | Won | Flee share by floor 1 / 2 / 3 / 4 / 5 / Roof, % | P(Flee after Flee) | P(Flee after Clear) | both act | turns | unfinished | s/run |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `baseline` | 0/200 (0.0%, 0 to 2) | 0 / 6 / 9 / 26 / 68 / 100 | 60% | 15% | 52% | 37.8 | 0 | 1.2 |
| `p-rule-only` | 0/200 (0.0%, 0 to 2) | 0 / 5 / 3 / 13 / 64 / 100 | 70% | 10% | 58% | 36.3 | 0 | 1.2 |
| `p-roof-half` | 93/200 (46.5%, 40 to 53) | 0 / 5 / 3 / 13 / 36 / 57 | 63% | 7% | 61% | 35.3 | 0 | 1.3 |
| `d-chain` | 189/200 (94.5%, 90 to 97) | 0 / 2 / 1 / 1 / 1 / 7 | 16% | 1% | 52% | 34.6 | 0 | 1.3 |
| `a-numbers` | 200/200 (100.0%, 98 to 100) | 0 / 1 / 1 / 0 / 1 / 7 | 8% | 1% | 45% | 35.7 | 0 | 1.4 |
| `e-combined` | 197/200 (98.5%, 96 to 99) | 0 / 1 / 0 / 0 / 1 / 2 | 3% | 1% | 44% | 35.5 | 0 | 1.2 |

- `p-roof-half` fell from 56.0% in-sample to 46.5% on new seeds. The intervals touch (49 to 63, 40 to
  53); read it as about half.
- Under today's rules and under the hand rule alone, `holder` wins nothing. It reaches Floor 5 in
  84 to 92% of runs and Flees on 62 to 69% of turns there.
- Where it loses on `p-roof-half`: of 200 tuning runs, 139 reached the Roof and 112 won; 53 died on
  Floor 5 and 8 on Floor 4. Runs with 0 to 2 Flees won 80 of 86; runs with 3 to 5 won 30 of 54; runs
  with 6 or more won 2 of 60. The chains start on Floor 5: 109 runs had a Flee there, and in 58 the
  first one was the Ambush room Monster 5-3 (12/12, Heavy), met with fresh hands after Ascending; in
  23 it was Monster 5-2 and in 10 Comrade Black (20/13, Heavy). The hand is then discarded, and once
  Comrade Black is the only room left it must be entered each turn: 202 of the 376 turns spent in
  that room were a Flee straight after a Flee.

## Roof ladder

Hand rule on, the Roof at five heights, 200 runs each on seeds 21000 to 21199. The overlay files were
temporary and are not in the repo; each is `p-rule-only` plus one `scale_thresholds` on `tier: roof`.

Every other number as printed. Roof 30/30 is `p-rule-only` itself, from the table above.

| Roof | Won | runs that reached the Roof | won of those |
| --- | --- | --- | --- |
| 30/30 | 0/200 (0.0%) | 9 | 0 |
| 25/25 | 1/200 (0.5%) | 10 | 1 |
| 20/20 | 2/200 (1.0%) | 18 | 2 |
| 18/18 | 8/200 (4.0%) | 22 | 8 |
| 15/15 | 20/200 (10.0%) | 26 | 20 |

The same batches in full:

| Rule set | Won | Flee share by floor 1 / 2 / 3 / 4 / 5 / Roof, % | P(Flee after Flee) | P(Flee after Clear) | both act | turns | unfinished | s/run |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Roof 25/25 | 1/200 (0.5%, 0 to 3) | 0 / 5 / 2 / 12 / 62 / 97 | 70% | 10% | 60% | 36.5 | 0 | 1.3 |
| Roof 20/20 | 2/200 (1.0%, 0 to 4) | 0 / 5 / 2 / 12 / 61 / 96 | 69% | 10% | 60% | 36.2 | 0 | 1.3 |
| Roof 18/18 | 8/200 (4.0%, 2 to 8) | 0 / 5 / 2 / 12 / 60 / 85 | 69% | 10% | 60% | 36.1 | 0 | 1.2 |
| Roof 15/15 | 20/200 (10.0%, 7 to 15) | 0 / 5 / 2 / 12 / 60 / 57 | 68% | 9% | 61% | 35.9 | 0 | 1.2 |

With printed numbers the Roof is not what stops `holder`: Floor 5 is. Nine in ten runs end there
whatever the Roof asks. So the same ladder was run with Floor 5 at x0.8, as in `p-roof-half` (not
asked for; added because the first ladder measures Floor 5):

| Roof, with Floor 5 x0.8 | Won | runs that reached the Roof | Flee share on the Roof |
| --- | --- | --- | --- |
| 30/30 | 0/200 (0.0%) | 89 | 100% |
| 25/25 | 3/200 (1.5%) | 90 | 99% |
| 20/20 | 26/200 (13.0%) | 108 | 91% |
| 18/18 | 46/200 (23.0%) | 122 | 84% |
| 15/15 (`p-roof-half`) | 112/200 (56.0%) | 139 | 51% |

`holder` cannot Clear a Roof of 25/25 or more. Between 20 and 15 its win rate goes from 13% to 56%.
It goes up later when the Roof is higher, so fewer runs reach it.

## Agreement with the three recorded runs

`holder` was asked for its own choice at each table the agent stood at; the agent's command was then
played. For turns, `holder` played its own Play phase from the agent's turn start.

| Decision | same | of | share |
| --- | --- | --- | --- |
| Good Stuff both took: the same card | 34 | 49 | 69% |
| Good Stuff: take or skip, the same | 49 | 71 | 69% |
| Level Up both took: the same card | 46 | 77 | 60% |
| Level Up the agent skipped: same | 40 | 62 | 65% |
| Level Up the agent took: same | 77 | 94 | 82% |
| Level Up: take or skip, the same | 117 | 156 | 75% |
| Stairwell on the table: go up or not, the same | 49 | 55 | 89% |
| held-stat cards: kept all turn, or spent, the same | 83 | 93 | 89% |
| same room entered | 53 | 82 | 65% |
| turn ends the same way (Clear or Flee) | 90 | 93 | 97% |

Per run:

### p-roof-half-770004: holder at the agent's decisions

cards played over 34 turns: agent 118, holder from the same turn starts 90

| Decision | same | of |
| --- | --- | --- |
| Good Stuff both took: the same card | 13 | 20 |
| Good Stuff: take or skip, the same | 20 | 26 |
| Level Up both took: the same card | 15 | 28 |
| Level Up the agent skipped: same | 16 | 22 |
| Level Up the agent took: same | 28 | 33 |
| Level Up: take or skip, the same | 44 | 55 |
| Stairwell on the table: go up or not, the same | 21 | 22 |
| held-stat cards: kept all turn, or spent, the same | 29 | 34 |
| same room entered | 20 | 30 |
| turn ends the same way (Clear or Flee) | 32 | 34 |

### d-chain-770001: holder at the agent's decisions

cards played over 31 turns: agent 98, holder from the same turn starts 96

| Decision | same | of |
| --- | --- | --- |
| Good Stuff both took: the same card | 7 | 14 |
| Good Stuff: take or skip, the same | 14 | 20 |
| Level Up both took: the same card | 18 | 29 |
| Level Up the agent skipped: same | 8 | 15 |
| Level Up the agent took: same | 29 | 35 |
| Level Up: take or skip, the same | 37 | 50 |
| Stairwell on the table: go up or not, the same | 16 | 18 |
| held-stat cards: kept all turn, or spent, the same | 27 | 31 |
| same room entered | 19 | 27 |
| turn ends the same way (Clear or Flee) | 30 | 31 |

### a-numbers-770002: holder at the agent's decisions

cards played over 28 turns: agent 60, holder from the same turn starts 60

| Decision | same | of |
| --- | --- | --- |
| Good Stuff both took: the same card | 14 | 15 |
| Good Stuff: take or skip, the same | 15 | 25 |
| Level Up both took: the same card | 13 | 20 |
| Level Up the agent skipped: same | 16 | 25 |
| Level Up the agent took: same | 20 | 26 |
| Level Up: take or skip, the same | 36 | 51 |
| Stairwell on the table: go up or not, the same | 12 | 15 |
| held-stat cards: kept all turn, or spent, the same | 27 | 28 |
| same room entered | 14 | 25 |
| turn ends the same way (Clear or Flee) | 28 | 28 |

- **Clear or Flee: 90 of 93.** From the agents' tables `holder` ends the turn the same way nearly
  always.
- **Held-stat cards: 83 of 93 turns.** The ten differences are turns where one side played or paid a
  held-stat card and the other kept all of them.
- **Level Ups: 117 of 156.** It takes 77 of the 94 the agents took and skips 40 of the 62 they
  skipped. Where both take, it is the same card 60% of the time.
- **Good Stuff: 49 of 71.** `holder` declined 22 Good Stuff cards the agents took. Forcing it to take
  every Good Stuff card was tried and did not help its win rate (100/200 against 108 to 112 of 200 on
  `p-roof-half`), so the difference is left in.
- **Rooms: 53 of 82** the same room; go up or stay, 49 of 55.

## What is not done, and what to doubt

- **`p-roof-half` is not matched.** The agent won with no Flee; `holder` wins about half. Its decks
  are thinner in Good Stuff: about 14 cards a run against the agents' 20 to 26, because it is offered
  fewer spreads (it meets fewer lines on a Clear on Floors 3 to 5) and declines some. What the agents
  do on Floor 5 that it does not was not found.
- **The agents are three runs.** Each rule set has one. The diagnosis tables for agents are one run a
  row.
- **Tuning was noisy.** Weights were picked from samples of 60 to 100 runs, where one standard error
  is 5 to 6 points. Several picks may be noise. Tried and left off: a penalty for a turn that ends in
  a Flee, more look-ahead copies for room choices, always taking Good Stuff, larger search budgets
  (26/30 at 8 s a run in one early sample, not repeated at size).
- **Speed** is a little over the 1 s asked for.
- **Agreement is one step deep.** After each decision the agent's command is played, so `holder` is
  only ever asked about tables an agent reached.
- **No rule set was tuned** and none of these numbers is a proposal.
