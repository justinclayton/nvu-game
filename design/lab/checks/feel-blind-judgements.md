# Feel meter, blind test: the notes' judgements on the held playtests

Written and committed before the feel meter, or any replay, was run on any of these playtests.

**Playtests used.** 15, 16, 17, 18, 19 and 20 from `design/playtests/` on this branch, and 21
(`21-seed-540526079`) from the head of PR 431 (`claude/playtest-20-seed-540526079` at `672e65f`),
which is not merged. Seven playtests.

**What was read.** Each note's opening paragraph, "How the run went" and "What the run showed".
Playtest 21 has no "What the run showed", so its whole note above the transcript was read (its four
designer notes included). Notes sections, candidate issues and transcripts were not read. Before
coding I had read the 03 to 14 fixture (`app/src/lab/feel/__fixtures__/playtest-judgements.ts`) and
`playtests.test.ts`, so I knew which meter numbers the builders compare with each line, but no
meter output for 15 to 21 existed or was seen.

**Coding.** The fixture's scheme, unchanged. Grades are ordinal within a line.

- **Flee chain** (`fleeSpiral`): 0 none or a lone Flee; 1 short and recovered from; 2 a run of
  Flees that ended the run; 3 the note itself calls it a loop or says one Flee led to the next.
- **Dead turns** (`deadTurns`): turns on which nothing either player could do would change the
  result, as a share of the run. 0 none; 1 a couple in a long run; 2 a run-ending handful; 3 about
  a third of the run; 4 half the run or more.
- **Both act** (`bothAct`): 0 one character could not take part; 1 most rooms fell to one hand
  alone; 2 mixed; 3 the note says the two played as a team.
- **Scramble** (`scramble`): 0 none; 1 a few moments; 2 a real stretch; 3 the note's headline.
- **Shape** (`shape`): 0 no pressure, or a cliff in the first floors; 1 one-sided (trivial, then a
  wall); 2 friction that built and was survivable; 3 danger arrived late and the run was decided
  there.

## Grades

| Playtest | Flee chain | Dead turns | Both act | Scramble | Shape |
| --- | --- | --- | --- | --- | --- |
| 15 | 3 | 3 | 2 | 1 | 1 |
| 16 | 2 | 4 | 2 | 2 | 1 |
| 17 | 3 | 4 | 2 | 1 | 1 |
| 18 | 3 | 4 | 2 | 2 | 2 |
| 19 | 2 | 3 | 1 | 1 | 1 |
| 20 | 3 | 2 | 1 | 1 | 3 |
| 21 | 0 | 0 | 2 | 0 | 0 |

## Reasons

### 15 (Defeat, turn 22, floor 3)

- Flee chain 3. "I fled eight turns in a row and the cost of each Flee was paid in the same cards
  that I would have needed to clear." The note says a Flee made the next clear less likely.
- Dead turns 3. "Every room asked for 15 of a stat, or 10 and 10, or 8 and 8 under Heavy. The hands
  I held could not reach any of them". Eight such turns of 22.
- Both act 2. "Security Turnstile (turn 2) fell to both of its single-stat challenges at once, so
  both players got a reward." Set against "Overdrive Exhausted Red's last deck card, which turned
  on Bull Rush's +3" (a Red-only stairwell). No statement of teamwork.
- Scramble 1. "The only turn on floor 3 that came close to a second clear was turn 22".
- Shape 1. "Floor 1 took seven turns and cleared well." then "The reveal decides the floor, and
  floor 3 had no door."

### 16 (Defeat, turn 35, floor 5)

- Flee chain 2. "From turn 21 on, all 15 turns were Flee turns but one, each costing 2 to 3 cards a
  side." A run of Flees that ended the run; the note does not call it a loop or say one Flee caused
  the next. Borderline 3: "Relentless put it back on top each time".
- Dead turns 4. "Floor 5 had no door I could open." Fourteen Flee turns on floor 5 and three on the
  Blob, of 35.
- Both act 2. "Red played two Pry Bars for 6; Gray played Zen Mode, I Know Kung Fu (5), Synergy
  Link and Hit 'n Run (1 Oomph) for 6". Most described clears use both hands; the note never says
  team, so not 3.
- Scramble 2. "The 20 Oomph was met with no spare point"; "On turn 17 I reached 19 of 20 Oomph";
  "Gears & Glitch fell on exactly Oomph 7 and Scramble 7".
- Shape 1. "Floor 4 took eight turns, and the stairwell was the whole floor." then "Floor 5 was
  lost over 15 turns." Flat, one hard step, then a wall. Borderline 2.

### 17 (Defeat, turn 30, floor 5)

- Flee chain 3. "Floor 5 is a closed loop." and "Because a fled room goes to the bottom, the deck
  of six rooms turned in a fixed loop."
- Dead turns 4. "On 12 of the 16 floor 5 turns I played no card at all." Fifteen Flee turns on
  floor 5, of 30.
- Both act 2. "Gray played Quick Vault, two I Know Kung Fus, Hit 'n Run and Work The Angles. [...]
  Red played Cutting Torch and Brute Recycle for exactly Oomph 20." Set against "Gears & Glitch
  fell on Oomph 12: I Know Kung Fu, Momentum Shift and Overdrive."
- Scramble 1. "Red played Cutting Torch and Brute Recycle for exactly Oomph 20." One such moment;
  "Floor 1 took seven turns and went smoothly."
- Shape 1. "Floors 1 to 4 took 14 turns. Floor 5 took 16 turns and I cleared one room on it." and
  "Floor 5 was the wall."

### 18 (Defeat, turn 51, floor 5)

- Flee chain 3. "A stairwell that is Ambush and Relentless is a repeat wall, and the exit is luck."
  and "The same kind of loop was on floor 5 in playtests 16 and 17. Here it is on floor 4".
- Dead turns 4. "18 of 20 floor 5 turns had no clear." and "The Blob was entered on 6 of 12 floor 4
  turns and three more turns came from a second Ambush room." About half of 51 turns.
- Both act 2. "Outrun The Laser (Scramble 14) fell to In Step: Red played four cards, so In Step
  scored 8, with Pick The Lock and Tag Team for 14." Set against "Dark Room (Dim, Scramble 8) was
  out of reach for a Red with no Scramble and a Gray whose 1-card hand could not pay".
- Scramble 2. "The Blob finally fell on Oomph 20 on turn 31"; "Floor 4 took twelve turns and was
  the long one."
- Shape 2. "Floor 3 took eight turns. [...] Then came a stretch of Flees." and "Red went from 27
  live to 7 over those turns. The Ascend then healed both players to 36 and 34." Friction built
  over floors 3 and 4 and was survived, before "Floor 5 was the wall again." Borderline 1.

### 19 (Defeat, turn 44, floor 5)

- Flee chain 2. "15 of 17 turns were Flees." A run of Flees that ended the run; no loop is named.
- Dead turns 3. "Floor 5 is a long dead phase. 15 of 17 turns were Flees. Most had no card played."
  Fifteen of 44 turns, with Blob turns besides.
- Both act 1. "Scrap Pile and The Iron Sentinel then fell to two Gray cards each, and Red played
  nothing." and "Floors 3 and 4 had rooms where one or two cards finished the job."
- Scramble 1. "It also made many turns have little to decide." Set against "The Blob fell on turn
  27 on Oomph 21, after a chain of draws" and a miss "by 3 Scramble".
- Shape 1. "Floor 3 took six turns with no Flee" then "The end was visible for many turns before it
  came."

### 20 (Defeat, turn 41, the Roof)

- Flee chain 3. "Most of each Flee's Exhausts came blind from the deck, and each one made the next
  turn's hand worse." The note says one Flee led to the next. Borderline 2: only four Flees in the
  chain, and three more on floor 5 that were recovered from.
- Dead turns 2. "The Roof has one room, so every turn that does not win is a Flee for Exhaust 5
  each." and "The best pool I reached was Oomph 3, Scramble 12 before plays." against 30 and 30. A
  run-ending handful in 41 turns.
- Both act 1. "By this floor the held Good Stuff (Power Gloves, Springy Boots, Electric Surge Suit)
  met some rooms with no card played." and "Gray entered Comrade Black holding Oomph 9 and Scramble
  12 before any play".
- Scramble 1. "On turn 36 I went back to the Hallway only to draw [...] and the room fell at 27 and
  25." A puzzle on floor 5; no exact fits are reported.
- Shape 3. "Floors 1 to 5 took 37 turns (7, 7, 8, 7 and 8). The Roof took 4 turns, all Flees." and
  "The Roof is a three-turn clock for the thin deck."

### 21 (Defeat, turn 12, floor 3; the designer, web game, simplified mode)

- Flee chain 0. "Floor 1 took five turns and cleared every room it met". No Flee is reported.
- Dead turns 0. Same sentence; every room entered was cleared.
- Both act 2. "ending on The Sentry Drone with both challenges met" and "Gray's I'll Take That and
  Pack Mule moved Red cards into Gray's deck". The note is thin on this line; low confidence.
- Scramble 0. "The Iron Sentinel, which the team met at Oomph 40 and Scramble 24." Nothing close.
- Shape 0. "no, i just beat the stairwell, i shouldn't die getting end-of-floor rewards!" A run
  ended on floor 3 by a reward, with no pressure before it.

## Cautions written before the run

- Seven playtests, and six of the seven are the same kind of run (a long Defeat by Flees on a late
  floor). Flee chain has grades 0, 2 and 3 only, both act 1 and 2 only. Many ties.
- 21 is the lone 0 on four lines, so any positive correlation on those lines may rest on that one
  playtest. I will also report each line with 21 left out.
