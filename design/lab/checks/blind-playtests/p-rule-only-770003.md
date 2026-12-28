# Blind playtest: rule set p-rule-only, seed 770003

- **When:** 2026-12-28.
- **Kit revision:** `R46.C71-v42`, played under the proposed rule set `p-rule-only` (hash `52a5d6a20101`).
- **How:** one agent playing both seats through `bin/nvu play`, source-blind. Read: `rulebook.md`, the playtest skill, `bin/nvu help`, `bin/nvu rules --ruleset p-rule-only`, `bin/nvu card`, and what the CLI printed. Nothing under `app/src`, `design/lab` (other than writing this folder), `design/playtests`, tests or sim code was read or listed. No sim or bot was run.
- **Seed:** 770003.
- **Outcome:** Victory on the Roof at turn 33, after three Flees in a row there.

The notes are the agent's, tagged `[agent]`. Nothing here is a ruling. Suspected bugs were checked against the rulebook, the rule set's printed text and the printed card faces only.

## The table asked for

| | |
|---|---|
| Outcome | Victory |
| Floor reached | The Roof (cleared) |
| Turns | 33 |
| Flees | 4 (turns 10, 30, 31, 32) |
| Turns where a Flee directly followed a Flee | 2 (turns 31 and 32) |
| Turns where both characters played at least one card | 28 of 33. On one of them (turn 21) Red's only play was a Bad Stuff card played to Scrap it; without it, 27. |
| Best Oomph and Scramble in one turn on the last floor, against what it asked | Oomph 45 and Scramble 39 on turn 33, against Oomph 30 and Scramble 30. The three failed tries made 11 and 19, 6 and 3, 4 and 7. |
| Feel | Floors 1 to 4: a walkover. Floor 5's first room: in over my head, in the good way. The Roof: a wall for three turns, then one hand that drew the whole deck. Detail below. |

### How the game felt, in plain observations

- Floors 1 to 4 took 26 turns with one Flee. From turn 9 the team held Power Gloves and Springy Boots that put 9 to 12 Oomph and 3 to 9 Scramble on the table before a card was played. Several rooms cleared with one or two cards (turn 22: one Crowbar cleared the Floor 3 stairwell; turn 25: one Crowbar cleared Ticking Time Bomb). That is a walkover.
- The one Flee in those floors (turn 10) came from an Ambush, not from a choice. I could count before playing that Scramble 8 was not payable. There was nothing to decide.
- Turn 27 (Monster 5-3, Ambush and Heavy, 15 and 15 from a fresh hand after an Ascend) was the only turn that felt like "in over your head, reacting to what is in front of you". I did not know it would clear until the eighth and last play.
- The Roof was a wall on turns 30 to 32, then cleared by 15 and 9 over on turn 33. Nothing in between. The clear did not come from getting closer each turn. It came from one opening hand holding Grav Harness and a draw card.

### How "when you Flee, discard your hand" felt

- For 29 turns it almost did not exist. I Fled once. That one time it took three Power Gloves out of hand, which stung. Gray's was back the next turn and Red's two within four, because the decks were small then.
- It makes a Flee turn empty. Once I can see the room will not clear, no card is worth playing: played or held, it goes to the discard pile. Turns 10, 31 and 32 had no play decisions about the room at all. On turn 32 I ended with four of Gray's five cards unplayed.
- At the Roof it was the whole game. Every try starts from five new cards. Under the rulebook I would expect to keep the Gloves, Boots and Harness in hand and build toward 30 and 30 over two or three turns. Under this rule the held cards from try one were a full deck away for tries two and three, and each failed try cost 5 Exhausts each. Red went from 24 cards to 9 in three Flees. One more Flee would have left Red with 4 cards, and the one after that would have ended the run.
- It moved the decisions on a Flee turn from the cards to the Flee's own Exhaust. The Exhaust lets me pick from hand, discard or the top of the deck. Since the hand and the discard pile are out of reach until the deck runs out, I used the three Roof Flees to Exhaust cards I would not see again anyway and to shape what the next reshuffle would hold. That is a real decision, but it is book-keeping about piles, not reacting to a room.
- It punishes the Holding cards hardest. They are the cards that reward not spending, and a Flee is the one time the rule takes everything unspent.
- Bad Stuff handed out by a Flee never sits in hand. It is discarded at the same Cleanup (turn 10, Panic) and turns up a deck later. Faceful Of Slime's own Cleanup effect ran first and put it on top of Red's deck, as the rule set's text says it should.

## How the run went

**Floor 1 (turns 1 to 7).** Every room asked 4 or 5 of a stat. I cleared all six Rooms before taking the stairwell, because each one paid a reward and nothing pushes you on. Red took Momentum Shift twice, Reckless Swing, Bull Rush and It Pays To Be Reckless. Gray took Synergy Link twice, Hit 'n Run twice, I Know Kung Fu and Quick Vault. Red picked up the first Power Glove from Gross Thing. The Sentry Drone fell to Oomph 11 and Scramble 9, meeting both challenges.

**Floor 2 (turns 8 to 15).** Automated Defense Turret gave both players a Power Glove, so three Gloves were in hand by turn 9. Maintenance paid four Level Ups for three cards under Cap. Turn 10 was the forced Flee: Regular Monster 2's Ambush hit a Gray hand of two Pivots, Pick The Lock, Kung Fu and a Glove, which can pay for Scramble 4 at most. All three Gloves went to the discard piles. Turn 12 the same Ambush came back and cleared on exactly 8 Scramble with Panic in hand, and the Level Up let Gray Scrap the Panic. Dark Room cleared at Scramble 12 on a long Gray chain fed by Red's Set 'Em Up. Gears & Glitch met both challenges.

**Floor 3 (turns 16 to 22).** Outrun The Laser asked Scramble 14 from a fresh hand and got 16 with Kung Fu drawing on every Scramble card. Crumbling Armory paid two Good Stuff each plus a Level Up each: Gray took Grav Harness there, which doubled every draw from then on. By turn 21 the held stats were Oomph 12 and Scramble 9. The Iron Sentinel was cleared with one Crowbar, and I held Oomph under 18 on purpose to avoid the Bad Stuff on its second challenge.

**Floor 4 (turns 23 to 26).** Four turns. Oasis of Doom for Scraps, an Ambush for Good Stuff, Ticking Time Bomb on one card, then the stairwell as soon as it showed, because by now a Level Up was worth almost nothing (see note 7) and only Good Stuff mattered. Sexy Blob met both challenges at 21 and 23.

**Floor 5 (turns 27 to 29).** Monster 5-3 Ambushed the fresh hands and Heavy Exhausted eight cards on the way to 15 and 17. The Authorities paid four Good Stuff and one Panic. Comrade Black showed on turn 29 while Gray held twelve cards, and went down at 25 and 20. I left four Floor 5 rooms unentered.

**The Roof (turns 30 to 33).** The Supreme Commander asks 30 and 30 and its Flee costs 5 Exhausts each. Try one: 11 and 19, with Gray's Harness arriving on the fourth play, too late to pay for anything. Try two: held Oomph 6 and Scramble 0, hopeless on sight; I used the turn to play Stitch-Em-Ups and Peek Red's deck. Try three: 4 and 7. Try four: Gray opened with Harness and Pocket Dynamo, had drawn the whole 9-card deck within six plays, then paid for Duct Tapes and Pivots with Hack the Doors and drew it back each time through Kung Fu. Red's Rhythm & Bruise counted eleven Gray plays for 22 Oomph. 45 and 39.

## Notes

Each note is quoted as written in the run, with its line in the replay transcript.

1. `[agent]` line 244: "Turn 7: flip with one room left entered The Sentry Drone at once, no choose step; matches the rulebook's 'if only one card is revealed you must enter it'. Power Glove's Holding +3 already shows in the stat pool before any card is played, which reads clearly."
   No issue. Both behaviours match the rulebook.

2. `[agent]` line 316: "Turn 8: chose to Scrap Pick The Lock for Gray meaning the copy in the discard pile; the CLI took the copy from Gray's hand (hand 4 to 3). There is no way to say which zone a same-named card comes from."
   A CLI gap for this prompt, not a rules matter. The Exhaust prompt later in the run does accept `choose hand <Name>` and `choose discard <Name>`. The Scrap prompt lists the same name twice and does not say that form is open. I did not test whether it is.

3. `[agent]` line 317: "Turn 8: both players get Good Stuff. The CLI showed Gray's 3 and asked Gray to choose before it showed Red's 3. The rulebook says both reveal their 3 before either chooses. Red's 3 again held a Power Glove after Gray kept one; I cannot tell from the print whether that is a second copy."
   **This note is wrong.** The transcript (lines 314 and 315) shows both reveals before either choice. I had cut the output and missed Red's line. What is true: the transcript records "Gray takes Power Glove into hand" before Red's pick, where the rulebook has both put their card into hand at the same time. I saw no case where that order changed anything.

4. `[agent]` line 381: "Turn 10: Ambush forced Regular Monster 2 (needs Scramble 8). Gray holds two Pivots, Pick, Kung Fu and a Power Glove: only Scramble 4 is payable, Red has none. So we Flee with Oomph 9 already on the table from three held Power Gloves, and the Flee rule throws all three Gloves into the discards. Nothing to decide this turn: playing cards changes nothing since the whole hand goes anyway. Felt like a punch from the Ambush, not from a choice of mine."
   The engine did what the rule set's text says. Question for the designer: is a Flee turn with no play decisions the intended feel? Under the rulebook I would at least choose what to keep.

5. `[agent]` line 800: "Turn 18-19: Hack the Doors showed Red's top three as 'It Pays To Be Reckless, Fast Follow, Overdrive' and I kept all three. Next turn Red drew Overdrive then It Pays To Be Reckless. So the look is not printed top-first, or keeping them reorders them. I could not tell which card was on top."
   and `[agent]` line 1190: "Turn 27: Scanner's look at Gray's deck printed 'Pack Mule, Duct Tape & Wire, Hack the Doors' and I kept all three. Heavy then Exhausted Duct Tape & Wire first, then Pack Mule. The printed order is not the pile order, so I cannot plan around a Peek I keep on top."
   Checked against `bin/nvu help`: a run started without `--ask-order` picks the order of cards going back to a deck at random. So this is the tool's default, not an engine fault. The rulebook lets the player choose that order, and on turn 27 the difference cost a Duct Tape & Wire I would have put third. The CLI does not say at the Peek prompt that the kept cards go back in a random order.

6. `[agent]` line 934: "Turn 22: The Iron Sentinel. Three Gloves and three Boots in hand put Oomph 12 and Scramble 9 on the table before a card is played. One free Crowbar clears the stairwell. I held Oomph under 18 on purpose: the second challenge gives a Level Up but also Bad Stuff, and the last few Level Ups offered nothing I wanted."
   Shape observation. A Floor 3 stairwell cleared by one free card.

7. `[agent]` line 1053: "Turn 24: fourth Level Up in a row where Gray is shown One Man's Junk, I'll Take That, Covering Fire and I skip. The pool has run down to cards I do not want, so a Level Up is now worth nothing to Gray; Good Stuff is the only reward that still matters."
   The transcript has 17 declined Level Ups, all from Floor 3 on. Cards not taken go to the bottom of a pool that is by then short, so the same few come back. From Floor 4 I chose rooms by whether they paid Good Stuff and treated Level Up rooms as empty. Red found one late pick worth taking (Rhythm & Bruise, turn 25), and it supplied 22 of the winning turn's 45 Oomph.

8. `[agent]` line 1220: "Turn 27: Monster 5-3, Ambush and Heavy, Oomph 15 and Scramble 15 from a fresh hand that showed 3 and 3. Got there on the last card (Riot Shield, 15 and 17) after nine plays and seven cards Exhausted by Heavy, three of them cards I had just Peeked and wanted. First turn in a long while where I did not know if it would clear until the draws came. This felt like the game the intro promises."
   The fresh hand after an Ascend is what made it tense. The held cards were all in the deck. The counts in the note are off by one each way: the transcript shows eight plays and eight Heavy Exhausts, and Heavy took two of the three Peeked cards while I drew the third.

9. `[agent]` line 1307: "Turn 29: Electric Surge Suit asked for its Exhaust in the middle of flip, and after I answered the CLI printed only the three room names, not their faces. I had to look Monster 5-2 up with the card verb to see what it asks."
   CLI friction.

10. `[agent]` line 1386: "Turn 30, the Roof: The Supreme Commander asks Oomph 30 and Scramble 30. Fresh five-card hands gave 9 and 9 held, and all-out play reached Oomph 11, Scramble 19. A Flee here costs 5 Exhausts each and, under this rule set, the whole hand, so every attempt at the Roof starts again from five new cards. Before this rule I would expect to build a hand over two or three turns."

11. `[agent]` line 1433: "Turn 31: second Roof attempt. Held stats are Oomph 6, Scramble 0, so 30 and 30 is out of reach before a card is played. Since the hand is thrown away on the Flee anyway, the turn is not about stats at all. The only real decisions are which 5 cards each player gives to the Flee's Exhaust and what the decks look like for the next try. It plays like book-keeping, not like a fight."

12. `[agent]` line 1492: "Turn 32: third Roof attempt, Oomph 4 and Scramble 7 after Gray's one draw card found no engine. Gray's Harness, Suit, Boots and both Quick Vaults were discarded by the first Flee and are still a full deck away. I ended the turn with four of Gray's five cards unplayed because playing them changes nothing."

13. `[agent]` line 1528: "Turn 33: fourth Roof attempt and the first with a real chance: Gray opens with Grav Harness and a Pocket Dynamo, Red with two Boots, Rhythm & Bruise, Tag Team and Fast Follow. Decks are down to 9 and 15 cards after three Flees. If this fails Red has 4 cards left."

14. `[agent]` line 1582: "Turn 33: it went off. Kung Fu plus Grav Harness drew Gray's whole deck, and paying with Hack the Doors and drawing it straight back let both Pivots and three Duct Tapes land. Rhythm & Bruise read 22 from Gray's eleven plays. Oomph 45, Scramble 39 against 30 and 30. After three turns of nothing, the whole game was decided by whether Harness and a draw card were in one five-card hand."
    Notes 10 to 14 together: the Roof under this rule is a series of independent five-card draws with a budget of about four tries. Two things about turn 33 are questions for the designer, not rulings:
    - With Kung Fu and an empty deck, a card paid as a cost goes to the discard pile and is drawn back by the same play's trigger. One Hack the Doors paid for four cards in a row. The rulebook's Empty Deck line allows it as far as I can read. Is that loop intended?
    - The three Roof Flees thinned the decks through the Flee's own Exhaust, and the thin deck is what let turn 33 draw everything. So the Flee penalty was also the setup. Is that intended?

## What the run showed

1. **The Flee rule did nothing for 29 turns and then was the whole Roof.** One Flee in five floors. At the Roof it turned a build-up into repeated five-card lotteries, with three dead turns before one that overshot by half.
2. **Floors 2 to 4 were a walkover because of held Good Stuff, and the rule does not touch that unless you Flee.** Power Glove and Springy Boots in number put most thresholds on the table for free. The only times the team played without them were the first room after an Ascend and the turn after a Flee. Those were the only tense turns.
3. **A Flee turn has no play decisions under this rule.** Whatever is unspent is lost, and whatever is spent is lost too, so the hand does not matter once the clear is out of reach. The decision moves to which cards to Exhaust.

This is one seed and one line of play. It says what happened here, not how often it happens.

## The CLI as a playtest tool

Friction, worst first:

1. A Peek whose cards are kept on top puts them back in a random order unless the run was started with `--ask-order`, and the prompt does not say so. I wrote two notes thinking the print order was wrong before I found the line in `help`. A blind playtest probably wants `--ask-order` on, or a line at the prompt.
2. `bin/nvu rules --ruleset p-rule-only` opens with "Probe: when you Flee, discard your hand; nothing else changes" and then lists two rule differences. The first is the Bad Stuff pool rule (an empty pool means Exhaust 1 instead). "Nothing else changes" does not match the text under it. That rule never came up in this run (the pool ended at 15).
3. Scrap and Level Up scrap prompts do not show how to tell two copies of a card apart by zone (note 2).
4. When a Start of Turn effect interrupts `flip`, the room faces are not printed after it resolves (note 9).
5. Every move reprints the full list of open moves. With twelve cards in hand that is twenty lines per call, and the line I wanted (what was drawn) is above it.
6. The both-get-Good-Stuff outcomes resolve the picks in an order I could not predict (turn 17: Red, Gray, Gray, Red). Each prompt names the player, so it is readable, only odd.
7. The Roof's `flip` hint still says "reveal the top 3 rooms".

What it got right: refusals name the candidates. The stat pool shows Holding effects before any play. Conditional cards print their current value ("Oomph 12 now"). `card --ruleset` and `rules --ruleset` made it possible to play a proposed rule set without reading a source file. The Exhaust prompt spells out hand, discard and deck choices in one line.

## Candidate issues

Engine against the rule set and rulebook:

- None found. Every move resolved as the rulebook and the rule set's two printed rules read to me.

Rulebook and rule set questions:

- Does the Flee's own Exhaust mean to let a player pick cards from the hand that the same Flee is about to discard? Under this rule set those picks are close to free.
- Is paying with a card and drawing it back in the same play (empty deck, Kung Fu) intended?
- The rule set's summary line says nothing else changes; its body changes the empty Bad Stuff pool too. Which is meant?
- Both players "put their chosen card into their hand at the same time": the transcript orders them. Harmless here.

Shape that holds whatever the tuning:

- A Flee turn has no play decisions under this rule.
- The last room becomes independent five-card tries with a budget set by the Flee's Exhaust 5. Three of four Roof turns were dead.
- 33 turns. 17 Level Ups declined from Floor 3 on. Floor 5 was three turns long because most of its rooms paid nothing I wanted.
- Nothing pushes the team up a floor, so every Floor 1 to 3 room was cleared for its reward first.

Card observations, for a later re-tune:

- Power Glove and Springy Boots (Holding +3) in multiples carried Floors 2 to 4. The Good Stuff pool offered them often: the team took five of each.
- Grav Harness with Quick Vault, Synergy Link and I Know Kung Fu draws a whole deck in one turn.
- Rhythm & Bruise read 22 Oomph on the winning turn.
- Riot Shield, Hack the Doors and Duct Tape & Wire were the Scramble that mattered. In Step was paid away as a cost nearly every time it was drawn.
- Bad Stuff was never a problem. Five were taken and all five were Scrapped: three by playing them, one through a Level Up and one through a room's Scrap outcome.

## Appendix

Output of `bin/nvu replay design/lab/checks/blind-playtests/p-rule-only-770003.json`, verbatim.

```
   1. Floor 1 is built: 7 rooms.
   2. Turn Start phase starts.
   3. Revealed: Ventilation Shaft, Security Turnstile, Puzzle Room.
   4. You are in: Security Turnstile.
   5. To the bottom of the Floor deck: Puzzle Room, Ventilation Shaft.
   6. Red draws Charge.
   7. Red draws Overdrive.
   8. Red draws Charge.
   9. Red draws Overdrive.
  10. Red draws Charge.
  11. Gray draws Peek Around Corner.
  12. Gray draws Duck Under.
  13. Gray draws Duck Under.
  14. Gray draws Pick The Lock.
  15. Gray draws Pick The Lock.
  16. Turn Start phase ends.
  17. Play phase starts.
  18. Red plays Overdrive.
  19. Overdrive triggers: Red Exhausts Charge.
  20. Red pays with Charge, Charge, discarding them.
  21. Red plays Charge.
  22. Gray pays with Duck Under, discarding it.
  23. Gray plays Peek Around Corner.
  24. Peek Around Corner triggers: Gray draws Duck Under.
  25. Gray pays with Duck Under, Duck Under, discarding them.
  26. Gray plays Pick The Lock.
  27. Play phase ends.
  28. Outcome phase starts.
  29. Scramble 5 met — Gray Levels Up.
  30. Oomph 5 met — Red Levels Up.
  31. Security Turnstile is Cleared.
  32. Security Turnstile triggers: Gray Levels Up and reveals Synergy Link, Quick Vault, Pivot.
  33. Gray takes Synergy Link for their Level Up.
  34. Duck Under is Scrapped.
  35. Security Turnstile triggers: Red Levels Up and reveals Momentum Shift, Brute Recycle, Break Through.
  36. Red takes Momentum Shift for their Level Up.
  37. Charge is Scrapped.
  38. Outcome phase ends.
  39. Cleanup phase starts.
  40. Red discards Overdrive from their play zone.
  41. Red discards Charge from their play zone.
  42. Gray discards Peek Around Corner from their play zone.
  43. Gray discards Pick The Lock from their play zone.
  44. Cleanup phase ends.
  45. — end of turn 1 —
  46. Turn Start phase starts.
  47. Revealed: Gross Thing, Tunnel of Rubble, Regular Room...OF DOOM.
  48. You are in: Tunnel of Rubble.
  49. To the bottom of the Floor deck: Gross Thing, Regular Room...OF DOOM.
  50. Red draws Lean In.
  51. Red draws Shove.
  52. Red draws Shove.
  53. Red draws Shove.
  54. Gray draws Work The Angles.
  55. Gray draws Pick The Lock.
  56. Gray draws Peek Around Corner.
  57. Gray draws Duck Under.
  58. Turn Start phase ends.
  59. Play phase starts.
  60. Red pays with Lean In, discarding it.
  61. Red plays Shove.
  62. Red pays with Shove, discarding it.
  63. Red plays Shove.
  64. Gray pays with Peek Around Corner, Duck Under, discarding them.
  65. Gray plays Pick The Lock.
  66. Play phase ends.
  67. Outcome phase starts.
  68. Oomph 4 and Scramble 4 met — Both players Level Up.
  69. Tunnel of Rubble is Cleared.
  70. Tunnel of Rubble triggers: Red Levels Up and reveals Set 'Em Up, Tag Team, Momentum Shift.
  71. Tunnel of Rubble triggers: Gray Levels Up and reveals Covering Fire, Hit 'n Run, I'll Take That.
  72. Red takes Momentum Shift for their Level Up.
  73. Lean In is Scrapped.
  74. Gray takes Hit 'n Run for their Level Up.
  75. Work The Angles is Scrapped.
  76. Outcome phase ends.
  77. Cleanup phase starts.
  78. Red discards Shove from their play zone.
  79. Red discards Shove from their play zone.
  80. Gray discards Pick The Lock from their play zone.
  81. Cleanup phase ends.
  82. — end of turn 2 —
  83. Turn Start phase starts.
  84. Revealed: The Sentry Drone, Puzzle Room, Ventilation Shaft.
  85. You are in: Ventilation Shaft.
  86. To the bottom of the Floor deck: Puzzle Room, The Sentry Drone.
  87. Red draws Overdrive.
  88. Red draws Shove.
  89. Red's deck is empty — the discard pile shuffles in to make a new one (8 cards).
  90. Red draws Momentum Shift.
  91. Red draws Shove.
  92. Gray draws Pick The Lock.
  93. Gray draws Pick The Lock.
  94. Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
  95. Gray draws Duck Under.
  96. Gray draws Synergy Link.
  97. Turn Start phase ends.
  98. Play phase starts.
  99. Red pays with Shove, discarding it.
 100. Red plays Momentum Shift.
 101. Momentum Shift triggers: Red draws Charge.
 102. Momentum Shift triggers: Red draws Charge.
 103. Momentum Shift triggers: Red Exhausts Shove.
 104. Gray pays with Pick The Lock, discarding it.
 105. Gray plays Synergy Link.
 106. Synergy Link triggers: Gray draws Peek Around Corner.
 107. Synergy Link triggers: Gray draws Peek Around Corner.
 108. Gray pays with Peek Around Corner, discarding it.
 109. Gray plays Peek Around Corner.
 110. Peek Around Corner triggers: Gray draws Duck Under.
 111. Play phase ends.
 112. Outcome phase starts.
 113. Oomph 4 and Scramble 4 met — Both players Level Up.
 114. Ventilation Shaft is Cleared.
 115. Ventilation Shaft triggers: Gray Levels Up and reveals I Know Kung Fu, Hack the Doors, In Step.
 116. Ventilation Shaft triggers: Red Levels Up and reveals Break Through, Reckless Swing, Brute Recycle.
 117. Gray takes I Know Kung Fu for their Level Up.
 118. Peek Around Corner is Scrapped.
 119. Red takes Reckless Swing for their Level Up.
 120. Shove is Scrapped.
 121. Outcome phase ends.
 122. Cleanup phase starts.
 123. Red discards Momentum Shift from their play zone.
 124. Gray discards Synergy Link from their play zone.
 125. Gray discards Peek Around Corner from their play zone.
 126. Cleanup phase ends.
 127. — end of turn 3 —
 128. Turn Start phase starts.
 129. Revealed: Gross Thing, Regular Room...OF DOOM, Puzzle Room.
 130. You are in: Puzzle Room.
 131. To the bottom of the Floor deck: Gross Thing, Regular Room...OF DOOM.
 132. Red draws Momentum Shift.
 133. Gray draws Hit 'n Run.
 134. Turn Start phase ends.
 135. Play phase starts.
 136. Gray pays with Duck Under, Duck Under, discarding them.
 137. Gray plays Pick The Lock.
 138. Red pays with Charge, discarding it.
 139. Red plays Momentum Shift.
 140. Momentum Shift triggers: Red draws Shove.
 141. Momentum Shift triggers: Red draws Shove.
 142. Momentum Shift triggers: Red Exhausts Charge.
 143. Gray pays with Pick The Lock, discarding it.
 144. Gray plays Hit 'n Run.
 145. Play phase ends.
 146. Outcome phase starts.
 147. Oomph 3 and Scramble 5 met — Both players Level Up.
 148. Puzzle Room is Cleared.
 149. Puzzle Room triggers: Red Levels Up and reveals Fast Follow, Rhythm & Bruise, Bull Rush.
 150. Puzzle Room triggers: Gray Levels Up and reveals Pack Mule, Hit 'n Run, Covering Fire.
 151. Red takes Bull Rush for their Level Up.
 152. Shove is Scrapped.
 153. Gray takes Hit 'n Run for their Level Up.
 154. Peek Around Corner is Scrapped.
 155. Outcome phase ends.
 156. Cleanup phase starts.
 157. Red discards Momentum Shift from their play zone.
 158. Gray discards Pick The Lock from their play zone.
 159. Gray discards Hit 'n Run from their play zone.
 160. Cleanup phase ends.
 161. — end of turn 4 —
 162. Turn Start phase starts.
 163. Revealed: The Sentry Drone, Gross Thing, Regular Room...OF DOOM.
 164. You are in: Regular Room...OF DOOM.
 165. To the bottom of the Floor deck: Gross Thing, The Sentry Drone.
 166. Red draws Overdrive.
 167. Red's deck is empty — the discard pile shuffles in to make a new one (5 cards).
 168. Red draws Momentum Shift.
 169. Gray draws Pick The Lock.
 170. Gray draws Duck Under.
 171. Gray draws Pick The Lock.
 172. Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
 173. Gray draws Duck Under.
 174. Gray draws Pick The Lock.
 175. Turn Start phase ends.
 176. Play phase starts.
 177. Gray pays with Duck Under, Duck Under, discarding them.
 178. Gray plays Pick The Lock.
 179. Red pays with Shove, discarding it.
 180. Red plays Momentum Shift.
 181. Momentum Shift triggers: Red draws Bull Rush.
 182. Momentum Shift triggers: Red draws Momentum Shift.
 183. Momentum Shift triggers: Red Exhausts Overdrive.
 184. Play phase ends.
 185. Outcome phase starts.
 186. Oomph 4 and Scramble 4 met — Both players Level Up.
 187. Regular Room...OF DOOM is Cleared.
 188. Regular Room...OF DOOM triggers: Red Levels Up and reveals Second Wind, It Pays To Be Reckless, Second Wind.
 189. Regular Room...OF DOOM triggers: Gray Levels Up and reveals Catch Your Breath, In Step, Quick Vault.
 190. Red takes It Pays To Be Reckless for their Level Up.
 191. Shove is Scrapped.
 192. Gray takes Quick Vault for their Level Up.
 193. Duck Under is Scrapped.
 194. Outcome phase ends.
 195. Cleanup phase starts.
 196. Red discards Momentum Shift from their play zone.
 197. Gray discards Pick The Lock from their play zone.
 198. Cleanup phase ends.
 199. — end of turn 5 —
 200. Turn Start phase starts.
 201. Revealed: Gross Thing, The Sentry Drone.
 202. You are in: Gross Thing.
 203. To the bottom of the Floor deck: The Sentry Drone.
 204. Red draws Charge.
 205. Gray draws Synergy Link.
 206. Gray draws Pick The Lock.
 207. Gray draws Hit 'n Run.
 208. Turn Start phase ends.
 209. Play phase starts.
 210. Red plays Overdrive.
 211. Overdrive triggers: Red Exhausts Reckless Swing.
 212. Gray pays with Pick The Lock, discarding it.
 213. Gray plays Synergy Link.
 214. Synergy Link triggers: Gray draws Hit 'n Run.
 215. Synergy Link triggers: Gray draws Duck Under.
 216. Gray pays with Pick The Lock, discarding it.
 217. Gray plays Hit 'n Run.
 218. Play phase ends.
 219. Outcome phase starts.
 220. Oomph 5 met — Red gets Good Stuff.
 221. Scramble 5 met — Gray Levels Up.
 222. Gross Thing is Cleared.
 223. Gross Thing triggers: Gray Levels Up and reveals Hack the Doors, Synergy Link, One Man's Junk.
 224. Gray takes Synergy Link for their Level Up.
 225. Duck Under is Scrapped.
 226. Gross Thing triggers: Red reveals Good Stuff: Riot Shield, Power Glove, Duct Tape & Wire.
 227. Red gets Power Glove.
 228. Red takes Power Glove into hand.
 229. Outcome phase ends.
 230. Cleanup phase starts.
 231. Red discards Overdrive from their play zone.
 232. Gray discards Synergy Link from their play zone.
 233. Gray discards Hit 'n Run from their play zone.
 234. Cleanup phase ends.
 235. — end of turn 6 —
 236. Turn Start phase starts.
 237. You are in: The Sentry Drone.
 238. Gray draws I Know Kung Fu.
 239. Gray draws Pick The Lock.
 240. Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
 241. Gray draws Synergy Link.
 242. Turn Start phase ends.
 243. Play phase starts.
 244. NOTE — Turn 7: flip with one room left entered The Sentry Drone at once, no choose step; matches the rulebook's 'if only one card is revealed you must enter it'. Power Glove's Holding +3 already shows in the stat pool before any card is played, which reads clearly.
 245. Red plays Overdrive.
 246. Overdrive triggers: Red's deck is empty — the discard pile shuffles in to make a new one (3 cards).
 247. Overdrive triggers: Red Exhausts Momentum Shift.
 248. Red pays with Charge, discarding it.
 249. Red plays Bull Rush.
 250. Gray pays with Hit 'n Run, discarding it.
 251. Gray plays Synergy Link.
 252. Synergy Link triggers: Gray draws Pick The Lock.
 253. Synergy Link triggers: Gray draws Hit 'n Run.
 254. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 255. Gray plays Pick The Lock.
 256. Play phase ends.
 257. Outcome phase starts.
 258. Oomph 8 met — Ascend, and both players Level Up.
 259. Scramble 8 met — Ascend, and both players may Scrap a card from their hand or discard pile.
 260. The Sentry Drone is Cleared.
 261. The Sentry Drone triggers: Red Levels Up and reveals Fast Follow, Bull Rush, Junk Launcher.
 262. The Sentry Drone triggers: Gray Levels Up and reveals Sharing Is Caring, Pivot, I'll Take That.
 263. Red takes Fast Follow for their Level Up.
 264. Charge is Scrapped.
 265. Gray takes Pivot for their Level Up.
 266. Pick The Lock is Scrapped.
 267. Outcome phase ends.
 268. Cleanup phase starts.
 269. Red discards Overdrive from their play zone.
 270. Red discards Bull Rush from their play zone.
 271. Gray discards Synergy Link from their play zone.
 272. Gray discards Pick The Lock from their play zone.
 273. Cleanup phase ends.
 274. — end of turn 7 —
 275. Floor 1 is clear.
 276. Red shuffles 11 cards back in.
 277. Gray shuffles 7 cards back in.
 278. Floor 2 is built: 7 rooms.
 279. Turn Start phase starts.
 280. Revealed: Overgrown Hydroponics Bay, Gears & Glitch, Automated Defense Turret.
 281. You are in: Automated Defense Turret.
 282. To the bottom of the Floor deck: Overgrown Hydroponics Bay, Gears & Glitch.
 283. Red draws Charge.
 284. Red draws Overdrive.
 285. Red draws Power Glove.
 286. Red draws Reckless Swing.
 287. Red draws It Pays To Be Reckless.
 288. Gray draws Pick The Lock.
 289. Gray draws Quick Vault.
 290. Gray draws Hit 'n Run.
 291. Gray draws Synergy Link.
 292. Gray draws Synergy Link.
 293. Turn Start phase ends.
 294. Play phase starts.
 295. Red plays Overdrive.
 296. Overdrive triggers: Red Exhausts Momentum Shift.
 297. Red plays It Pays To Be Reckless.
 298. It Pays To Be Reckless triggers: Red Exhausts Shove.
 299. Gray plays Quick Vault.
 300. Quick Vault triggers: Gray draws Hit 'n Run.
 301. Quick Vault triggers: Gray draws Pick The Lock.
 302. Gray pays with Pick The Lock, discarding it.
 303. Gray plays Synergy Link.
 304. Synergy Link triggers: Gray draws Pick The Lock.
 305. Synergy Link triggers: Gray draws Pivot.
 306. Gray pays with Pick The Lock, discarding it.
 307. Gray plays Hit 'n Run.
 308. Play phase ends.
 309. Outcome phase starts.
 310. Scramble 8 met — Both players get Good Stuff.
 311. Oomph 10 met — Both players may Scrap a card from their hand or discard pile.
 312. Automated Defense Turret is Cleared.
 313. Pick The Lock is Scrapped.
 314. Automated Defense Turret triggers: Gray reveals Good Stuff: Crowbar, Power Glove, A Pair Of Stitch-Em-Ups.
 315. Automated Defense Turret triggers: Red reveals Good Stuff: Salvaged Blueprint, Salvaged Blueprint, Power Glove.
 316. NOTE — Turn 8: chose to Scrap Pick The Lock for Gray meaning the copy in the discard pile; the CLI took the copy from Gray's hand (hand 4 to 3). There is no way to say which zone a same-named card comes from.
 317. NOTE — Turn 8: both players get Good Stuff. The CLI showed Gray's 3 and asked Gray to choose before it showed Red's 3. The rulebook says both reveal their 3 before either chooses. Red's 3 again held a Power Glove after Gray kept one; I cannot tell from the print whether that is a second copy.
 318. Gray gets Power Glove.
 319. Gray takes Power Glove into hand.
 320. Red gets Power Glove.
 321. Red takes Power Glove into hand.
 322. Outcome phase ends.
 323. Cleanup phase starts.
 324. Red discards Overdrive from their play zone.
 325. Red discards It Pays To Be Reckless from their play zone.
 326. Gray discards Quick Vault from their play zone.
 327. Gray discards Synergy Link from their play zone.
 328. Gray discards Hit 'n Run from their play zone.
 329. Cleanup phase ends.
 330. — end of turn 8 —
 331. Turn Start phase starts.
 332. Revealed: Dark Room, Maintenance, Room 1-3.
 333. You are in: Maintenance.
 334. To the bottom of the Floor deck: Room 1-3, Dark Room.
 335. Red draws Bull Rush.
 336. Gray draws Duck Under.
 337. Turn Start phase ends.
 338. Play phase starts.
 339. Red pays with Charge, discarding it.
 340. Red plays Bull Rush.
 341. Gray pays with Duck Under, discarding it.
 342. Gray plays Synergy Link.
 343. Synergy Link triggers: Gray draws I Know Kung Fu.
 344. Synergy Link triggers: Gray draws Pick The Lock.
 345. Gray pays with Pick The Lock, discarding it.
 346. Gray plays Hit 'n Run.
 347. Play phase ends.
 348. Outcome phase starts.
 349. Oomph 7 met — Red Levels Up twice.
 350. Scramble 7 met — Gray Levels Up twice.
 351. Maintenance is Cleared.
 352. Maintenance triggers: Gray Levels Up and reveals Catch Your Breath, One Man's Junk, Quick Vault.
 353. Gray takes Quick Vault for their Level Up.
 354. Duck Under is Scrapped.
 355. Maintenance triggers: Gray Levels Up and reveals Pivot, Covering Fire, I'll Take That.
 356. Gray takes Pivot for their Level Up.
 357. Pick The Lock is Scrapped.
 358. Maintenance triggers: Red Levels Up and reveals Set 'Em Up, Zen Mode, Cross Punch.
 359. Red takes Set 'Em Up for their Level Up.
 360. Charge is Scrapped.
 361. Maintenance triggers: Red Levels Up and reveals Tag Team, Reckless Swing, Heavy Pockets.
 362. Red takes Tag Team for their Level Up.
 363. Outcome phase ends.
 364. Cleanup phase starts.
 365. Red discards Bull Rush from their play zone.
 366. Gray discards Synergy Link from their play zone.
 367. Gray discards Hit 'n Run from their play zone.
 368. Cleanup phase ends.
 369. — end of turn 9 —
 370. Turn Start phase starts.
 371. Revealed: Regular Monster 2, Overgrown Hydroponics Bay, Gears & Glitch.
 372. You are in: Regular Monster 2.
 373. To the bottom of the Floor deck: Gears & Glitch, Overgrown Hydroponics Bay.
 374. Red draws Overdrive.
 375. Red draws Overdrive.
 376. Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
 377. Gray draws Pick The Lock.
 378. Gray draws Pivot.
 379. Turn Start phase ends.
 380. Play phase starts.
 381. NOTE — Turn 10: Ambush forced Regular Monster 2 (needs Scramble 8). Gray holds two Pivots, Pick, Kung Fu and a Power Glove: only Scramble 4 is payable, Red has none. So we Flee with Oomph 9 already on the table from three held Power Gloves, and the Flee rule throws all three Gloves into the discards. Nothing to decide this turn: playing cards changes nothing since the whole hand goes anyway. Felt like a punch from the Ambush, not from a choice of mine.
 382. Play phase ends.
 383. Outcome phase starts.
 384. You Flee Regular Monster 2.
 385. Regular Monster 2 triggers: Gray gets Panic.
 386. Regular Monster 2 triggers: Gray takes Panic into hand.
 387. Regular Monster 2 triggers: Red gets Faceful Of Slime.
 388. Regular Monster 2 triggers: Red takes Faceful Of Slime into hand.
 389. Outcome phase ends.
 390. Cleanup phase starts.
 391. Faceful Of Slime triggers: Faceful Of Slime goes to Red's deck.
 392. Red discards Power Glove from their hand.
 393. Red discards Reckless Swing from their hand.
 394. Red discards Power Glove from their hand.
 395. Red discards Overdrive from their hand.
 396. Red discards Overdrive from their hand.
 397. Gray discards Pivot from their hand.
 398. Gray discards Power Glove from their hand.
 399. Gray discards I Know Kung Fu from their hand.
 400. Gray discards Pick The Lock from their hand.
 401. Gray discards Pivot from their hand.
 402. Gray discards Panic from their hand.
 403. Regular Monster 2 goes to the bottom of the Floor deck.
 404. Cleanup phase ends.
 405. — end of turn 10 —
 406. Turn Start phase starts.
 407. Revealed: Room 1-3, Dark Room, Gears & Glitch.
 408. You are in: Room 1-3.
 409. To the bottom of the Floor deck: Gears & Glitch, Dark Room.
 410. Red draws Faceful Of Slime.
 411. Red draws Fast Follow.
 412. Red draws Charge.
 413. Red draws Momentum Shift.
 414. Gray draws Hit 'n Run.
 415. Gray draws Quick Vault.
 416. Gray draws Hit 'n Run.
 417. Gray draws Synergy Link.
 418. Turn Start phase ends.
 419. Play phase starts.
 420. Gray plays Quick Vault.
 421. Quick Vault triggers: Gray draws Quick Vault.
 422. Quick Vault triggers: Gray draws Synergy Link.
 423. Red plays Fast Follow.
 424. Red pays with Charge, discarding it.
 425. Faceful Of Slime is Scrapped.
 426. Gray plays Quick Vault.
 427. Quick Vault triggers: Gray draws Pick The Lock.
 428. Quick Vault triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (6 cards).
 429. Quick Vault triggers: Gray draws Power Glove.
 430. Gray pays with Pick The Lock, discarding it.
 431. Gray plays Synergy Link.
 432. Synergy Link triggers: Gray draws Pivot.
 433. Synergy Link triggers: Gray draws Pivot.
 434. Gray pays with Hit 'n Run, Hit 'n Run, discarding them.
 435. Gray plays Pivot.
 436. Play phase ends.
 437. Outcome phase starts.
 438. Oomph 4 and Scramble 7 met — Both players Level Up.
 439. Room 1-3 is Cleared.
 440. Room 1-3 triggers: Gray Levels Up and reveals In Step, Hack the Doors, Covering Fire.
 441. Room 1-3 triggers: Red Levels Up and reveals Heavy Pockets, Cross Punch, Reckless Swing.
 442. Gray takes Hack the Doors for their Level Up.
 443. Pick The Lock is Scrapped.
 444. Red takes Heavy Pockets for their Level Up.
 445. Charge is Scrapped.
 446. Outcome phase ends.
 447. Cleanup phase starts.
 448. Red discards Fast Follow from their play zone.
 449. Gray discards Quick Vault from their play zone.
 450. Gray discards Quick Vault from their play zone.
 451. Gray discards Synergy Link from their play zone.
 452. Gray discards Pivot from their play zone.
 453. Cleanup phase ends.
 454. — end of turn 11 —
 455. Turn Start phase starts.
 456. Revealed: Overgrown Hydroponics Bay, Regular Monster 2, Gears & Glitch.
 457. You are in: Regular Monster 2.
 458. To the bottom of the Floor deck: Overgrown Hydroponics Bay, Gears & Glitch.
 459. Red's deck is empty — the discard pile shuffles in to make a new one (12 cards).
 460. Red draws Overdrive.
 461. Red draws Overdrive.
 462. Red draws Heavy Pockets.
 463. Red draws Overdrive.
 464. Gray draws I Know Kung Fu.
 465. Gray draws Panic.
 466. Turn Start phase ends.
 467. Play phase starts.
 468. Red pays with Overdrive, discarding it.
 469. Red plays Heavy Pockets.
 470. Heavy Pockets triggers: Overdrive goes to Red's deck.
 471. Gray pays with I Know Kung Fu, discarding it.
 472. Gray plays Synergy Link.
 473. Synergy Link triggers: Gray draws Pick The Lock.
 474. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
 475. Synergy Link triggers: Gray draws Hack the Doors.
 476. Gray pays with Pick The Lock, Hack the Doors, discarding them.
 477. Gray plays Pivot.
 478. Play phase ends.
 479. Outcome phase starts.
 480. Oomph 8 and Scramble 8 met — Both players Level Up.
 481. Regular Monster 2 is Cleared.
 482. Regular Monster 2 triggers: Red Levels Up and reveals Junk Launcher, Rhythm & Bruise, Fast Follow.
 483. Regular Monster 2 triggers: Gray Levels Up and reveals Pack Mule, In Step, Catch Your Breath.
 484. Red takes Fast Follow for their Level Up.
 485. Gray takes In Step for their Level Up.
 486. Panic is Scrapped.
 487. Outcome phase ends.
 488. Cleanup phase starts.
 489. Red discards Heavy Pockets from their play zone.
 490. Gray discards Synergy Link from their play zone.
 491. Gray discards Pivot from their play zone.
 492. Cleanup phase ends.
 493. — end of turn 12 —
 494. Turn Start phase starts.
 495. Revealed: Dark Room, Overgrown Hydroponics Bay, Gears & Glitch.
 496. You are in: Dark Room.
 497. To the bottom of the Floor deck: Gears & Glitch, Overgrown Hydroponics Bay.
 498. Red draws Set 'Em Up.
 499. Red draws Fast Follow.
 500. Gray draws Pivot.
 501. Gray draws Hit 'n Run.
 502. Gray draws Hit 'n Run.
 503. Turn Start phase ends.
 504. Play phase starts.
 505. Red pays with Overdrive, discarding it.
 506. Red plays Set 'Em Up.
 507. Set 'Em Up triggers: Gray draws I Know Kung Fu.
 508. Gray pays with I Know Kung Fu, discarding it.
 509. Gray plays Hit 'n Run.
 510. Red plays Fast Follow.
 511. Set 'Em Up triggers: Gray draws Quick Vault.
 512. Gray plays Quick Vault.
 513. Quick Vault triggers: Gray draws Quick Vault.
 514. Quick Vault triggers: Gray draws Synergy Link.
 515. Gray plays Quick Vault.
 516. Quick Vault triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (6 cards).
 517. Quick Vault triggers: Gray draws Synergy Link.
 518. Quick Vault triggers: Gray draws In Step.
 519. Gray pays with In Step, discarding it.
 520. Gray plays Synergy Link.
 521. Synergy Link triggers: Gray draws Pick The Lock.
 522. Synergy Link triggers: Gray draws Pivot.
 523. Gray pays with Pick The Lock, discarding it.
 524. Gray plays Synergy Link.
 525. Synergy Link triggers: Gray draws I Know Kung Fu.
 526. Synergy Link triggers: Gray draws Hack the Doors.
 527. Gray pays with I Know Kung Fu, Hit 'n Run, discarding them.
 528. Gray plays Pivot.
 529. Play phase ends.
 530. Outcome phase starts.
 531. Scramble 12 met — Both players Level Up.
 532. Dark Room is Cleared.
 533. Dark Room triggers: Red Levels Up and reveals Break Through, Brute Recycle, Set 'Em Up.
 534. Dark Room triggers: Gray Levels Up and reveals Hack the Doors, One Man's Junk, I'll Take That.
 535. Red takes Set 'Em Up for their Level Up.
 536. Gray takes Hack the Doors for their Level Up.
 537. Pick The Lock is Scrapped.
 538. Outcome phase ends.
 539. Cleanup phase starts.
 540. Red discards Set 'Em Up from their play zone.
 541. Red discards Fast Follow from their play zone.
 542. Gray discards Hit 'n Run from their play zone.
 543. Gray discards Quick Vault from their play zone.
 544. Gray discards Quick Vault from their play zone.
 545. Gray discards Synergy Link from their play zone.
 546. Gray discards Synergy Link from their play zone.
 547. Gray discards Pivot from their play zone.
 548. Cleanup phase ends.
 549. — end of turn 13 —
 550. Turn Start phase starts.
 551. Revealed: Gears & Glitch, Overgrown Hydroponics Bay.
 552. You are in: Overgrown Hydroponics Bay.
 553. To the bottom of the Floor deck: Gears & Glitch.
 554. Red draws Reckless Swing.
 555. Red draws Power Glove.
 556. Red draws Tag Team.
 557. Red draws Bull Rush.
 558. Gray's deck is empty — the discard pile shuffles in to make a new one (10 cards).
 559. Gray draws Hit 'n Run.
 560. Gray draws Pivot.
 561. Turn Start phase ends.
 562. Play phase starts.
 563. Gray pays with Hit 'n Run, Hack the Doors, discarding them.
 564. Gray plays Pivot.
 565. Red plays Tag Team.
 566. Tag Team triggers: Red draws Power Glove.
 567. Tag Team triggers: Gray draws In Step.
 568. Red pays with Momentum Shift, discarding it.
 569. Red plays Bull Rush.
 570. Gray pays with In Step, Power Glove, discarding them.
 571. Gray plays Pivot.
 572. Play phase ends.
 573. Outcome phase starts.
 574. Scramble 11 met — Both players get Good Stuff.
 575. Overgrown Hydroponics Bay is Cleared.
 576. Overgrown Hydroponics Bay triggers: Gray reveals Good Stuff: Pocket Dynamo, Pocket Dynamo, Electric Surge Suit.
 577. Overgrown Hydroponics Bay triggers: Red reveals Good Stuff: Springy Boots, Scrap Magnet, Power Glove.
 578. Gray gets Pocket Dynamo.
 579. Gray takes Pocket Dynamo into hand.
 580. Red gets Springy Boots.
 581. Red takes Springy Boots into hand.
 582. Outcome phase ends.
 583. Cleanup phase starts.
 584. Red discards Tag Team from their play zone.
 585. Red discards Bull Rush from their play zone.
 586. Gray discards Pivot from their play zone.
 587. Gray discards Pivot from their play zone.
 588. Cleanup phase ends.
 589. — end of turn 14 —
 590. Turn Start phase starts.
 591. You are in: Gears & Glitch.
 592. Red draws It Pays To Be Reckless.
 593. Gray draws Synergy Link.
 594. Gray draws Quick Vault.
 595. Gray draws Synergy Link.
 596. Gray draws Hack the Doors.
 597. Turn Start phase ends.
 598. Play phase starts.
 599. Red plays It Pays To Be Reckless.
 600. It Pays To Be Reckless triggers: Red Exhausts Overdrive.
 601. Gray plays Quick Vault.
 602. Quick Vault triggers: Gray draws Hit 'n Run.
 603. Quick Vault triggers: Gray draws I Know Kung Fu.
 604. Gray plays Pocket Dynamo.
 605. Pocket Dynamo triggers: Gray draws Quick Vault.
 606. Gray pays with Hit 'n Run, discarding it.
 607. Gray plays I Know Kung Fu.
 608. Gray pays with Hack the Doors, discarding it.
 609. Gray plays Synergy Link.
 610. Play phase ends.
 611. Outcome phase starts.
 612. Oomph 12 met — Ascend, and both players Level Up.
 613. Oomph 7 and Scramble 7 met — Ascend; one player Levels Up, and the other may Scrap a card from their hand or discard pile.
 614. Gears & Glitch is Cleared.
 615. Gears & Glitch triggers: Gray Levels Up and reveals Sharing Is Caring, One Man's Junk, Catch Your Breath.
 616. Gray takes Sharing Is Caring for their Level Up.
 617. Momentum Shift is Scrapped.
 618. Gears & Glitch triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, In Step.
 619. Gears & Glitch triggers: Red Levels Up and reveals Tag Team, Brute Recycle, Break Through.
 620. Gray takes In Step for their Level Up.
 621. Red takes Tag Team for their Level Up.
 622. Outcome phase ends.
 623. Cleanup phase starts.
 624. Red discards It Pays To Be Reckless from their play zone.
 625. Gray discards Quick Vault from their play zone.
 626. Gray discards Pocket Dynamo from their play zone.
 627. Gray discards I Know Kung Fu from their play zone.
 628. Gray discards Synergy Link from their play zone.
 629. Cleanup phase ends.
 630. — end of turn 15 —
 631. Floor 2 is clear.
 632. Red shuffles 18 cards back in.
 633. Gray shuffles 16 cards back in.
 634. Floor 3 is built: 7 rooms.
 635. Turn Start phase starts.
 636. Revealed: Outrun The Laser, Slimy Bio-Hazard Containment, The Iron Sentinel.
 637. You are in: Outrun The Laser.
 638. To the bottom of the Floor deck: Slimy Bio-Hazard Containment, The Iron Sentinel.
 639. Red draws Overdrive.
 640. Red draws Tag Team.
 641. Red draws Overdrive.
 642. Red draws Heavy Pockets.
 643. Red draws Fast Follow.
 644. Gray draws Hit 'n Run.
 645. Gray draws Synergy Link.
 646. Gray draws In Step.
 647. Gray draws Pivot.
 648. Gray draws I Know Kung Fu.
 649. Turn Start phase ends.
 650. Play phase starts.
 651. Gray pays with Hit 'n Run, discarding it.
 652. Gray plays I Know Kung Fu.
 653. Red plays Fast Follow.
 654. Red pays with Overdrive, discarding it.
 655. Red plays Tag Team.
 656. Tag Team triggers: Red draws Power Glove.
 657. Tag Team triggers: Gray draws Pivot.
 658. I Know Kung Fu triggers: Gray draws Hit 'n Run.
 659. Gray pays with Hit 'n Run, discarding it.
 660. Gray plays Synergy Link.
 661. Synergy Link triggers: Gray draws In Step.
 662. Synergy Link triggers: Gray draws Quick Vault.
 663. I Know Kung Fu triggers: Gray draws Hack the Doors.
 664. Gray plays Quick Vault.
 665. Quick Vault triggers: Gray draws Pocket Dynamo.
 666. Quick Vault triggers: Gray draws Power Glove.
 667. Gray plays Pocket Dynamo.
 668. Pocket Dynamo triggers: Gray draws Sharing Is Caring.
 669. Gray pays with In Step, Sharing Is Caring, discarding them.
 670. Gray plays Pivot.
 671. I Know Kung Fu triggers: Gray draws Hack the Doors.
 672. Red plays Heavy Pockets.
 673. Heavy Pockets triggers: Overdrive goes to Red's deck.
 674. I Know Kung Fu triggers: Gray draws Quick Vault.
 675. Gray plays Quick Vault.
 676. Quick Vault triggers: Gray draws Synergy Link.
 677. Quick Vault triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (4 cards).
 678. Quick Vault triggers: Gray draws Hit 'n Run.
 679. Gray pays with Hit 'n Run, discarding it.
 680. Gray plays Hack the Doors.
 681. Hack the Doors triggers: A look at the Red deck: Shove, Bull Rush, Set 'Em Up.
 682. Hack the Doors triggers: Gray moves Shove to the bottom of the Red deck.
 683. I Know Kung Fu triggers: Gray draws In Step.
 684. Play phase ends.
 685. Outcome phase starts.
 686. Scramble 14 met — Both players Level Up.
 687. Outrun The Laser is Cleared.
 688. Outrun The Laser triggers: Gray Levels Up and reveals Covering Fire, Pack Mule, Catch Your Breath.
 689. Outrun The Laser triggers: Red Levels Up and reveals Fast Follow, Rhythm & Bruise, Second Wind.
 690. Gray takes Pack Mule for their Level Up.
 691. Red takes Fast Follow for their Level Up.
 692. Outcome phase ends.
 693. Cleanup phase starts.
 694. Red discards Fast Follow from their play zone.
 695. Red discards Tag Team from their play zone.
 696. Red discards Heavy Pockets from their play zone.
 697. Gray discards I Know Kung Fu from their play zone.
 698. Gray discards Synergy Link from their play zone.
 699. Gray discards Quick Vault from their play zone.
 700. Gray discards Pocket Dynamo from their play zone.
 701. Gray discards Pivot from their play zone.
 702. Gray discards Quick Vault from their play zone.
 703. Gray discards Hack the Doors from their play zone.
 704. Cleanup phase ends.
 705. — end of turn 16 —
 706. Turn Start phase starts.
 707. Revealed: Crumbling Armory, Mercenaries, Scrap Pile.
 708. You are in: Crumbling Armory.
 709. To the bottom of the Floor deck: Scrap Pile, Mercenaries.
 710. Red draws Set 'Em Up.
 711. Red draws Bull Rush.
 712. Red draws Tag Team.
 713. Red draws Reckless Swing.
 714. Turn Start phase ends.
 715. Play phase starts.
 716. Gray pays with In Step, In Step, discarding them.
 717. Gray plays Pivot.
 718. Red plays Reckless Swing.
 719. Reckless Swing triggers: Red Exhausts Set 'Em Up.
 720. Red pays with Set 'Em Up, discarding it.
 721. Red plays Tag Team.
 722. Tag Team triggers: Red draws Momentum Shift.
 723. Tag Team triggers: Gray draws Hit 'n Run.
 724. Red pays with Momentum Shift, discarding it.
 725. Red plays Bull Rush.
 726. Gray pays with Hit 'n Run, discarding it.
 727. Gray plays Synergy Link.
 728. Synergy Link triggers: Gray draws Sharing Is Caring.
 729. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (12 cards).
 730. Synergy Link triggers: Gray draws Synergy Link.
 731. Play phase ends.
 732. Outcome phase starts.
 733. Oomph 16 met — Both players get 2 Good Stuff.
 734. Scramble 8 met — Both players Level Up.
 735. Crumbling Armory is Cleared.
 736. Crumbling Armory triggers: Red reveals Good Stuff: High-Frequency Scanner, Scrap Magnet, Duct Tape & Wire.
 737. Crumbling Armory triggers: Gray reveals Good Stuff: High-Frequency Scanner, A Pair Of Stitch-Em-Ups, Crowbar.
 738. Red gets Duct Tape & Wire.
 739. Red takes Duct Tape & Wire into hand.
 740. Gray gets Crowbar.
 741. Gray takes Crowbar into hand.
 742. Crumbling Armory triggers: Gray reveals Good Stuff: Duct Tape & Wire, Grav Harness, A Pair Of Stitch-Em-Ups.
 743. Crumbling Armory triggers: Red reveals Good Stuff: Emergency Breaker, Overcharged Battery, Emergency Breaker.
 744. Gray gets Grav Harness.
 745. Gray takes Grav Harness into hand.
 746. Red gets Emergency Breaker.
 747. Red takes Emergency Breaker into hand.
 748. Crumbling Armory triggers: Red Levels Up and reveals Second Wind, Bull Rush, Junk Launcher.
 749. Crumbling Armory triggers: Gray Levels Up and reveals One Man's Junk, I'll Take That, Catch Your Breath.
 750. Red takes Bull Rush for their Level Up.
 751. Momentum Shift is Scrapped.
 752. Gray declines to take a Level Up card.
 753. Outcome phase ends.
 754. Cleanup phase starts.
 755. Red discards Reckless Swing from their play zone.
 756. Red discards Tag Team from their play zone.
 757. Red discards Bull Rush from their play zone.
 758. Gray discards Pivot from their play zone.
 759. Gray discards Synergy Link from their play zone.
 760. Cleanup phase ends.
 761. — end of turn 17 —
 762. Turn Start phase starts.
 763. Revealed: Gravity...Room, Slimy Bio-Hazard Containment, The Iron Sentinel.
 764. You are in: Gravity...Room.
 765. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
 766. Red draws Power Glove.
 767. Red draws Overdrive.
 768. Turn Start phase ends.
 769. Play phase starts.
 770. Red pays with Overdrive, discarding it.
 771. Red plays Duct Tape & Wire.
 772. Heavy triggers: Red Exhausts Springy Boots.
 773. Gray pays with Sharing Is Caring, discarding it.
 774. Gray plays Hack the Doors.
 775. Hack the Doors triggers: A look at the Red deck: It Pays To Be Reckless, Fast Follow, Overdrive.
 776. Heavy triggers: Gray Exhausts Pack Mule.
 777. Play phase ends.
 778. Outcome phase starts.
 779. Oomph 8 and Scramble 8 met — Both players Level Up.
 780. Gravity...Room is Cleared.
 781. Gravity...Room triggers: Red Levels Up and reveals Zen Mode, Cross Punch, Reckless Swing.
 782. Gravity...Room triggers: Gray Levels Up and reveals One Man's Junk, I'll Take That, Covering Fire.
 783. Red declines to take a Level Up card.
 784. Gray declines to take a Level Up card.
 785. Outcome phase ends.
 786. Cleanup phase starts.
 787. Red discards Duct Tape & Wire from their play zone.
 788. Gray discards Hack the Doors from their play zone.
 789. Cleanup phase ends.
 790. — end of turn 18 —
 791. Turn Start phase starts.
 792. Revealed: Scrap Pile, Mercenaries, The Iron Sentinel.
 793. You are in: Mercenaries.
 794. To the bottom of the Floor deck: Scrap Pile, The Iron Sentinel.
 795. Red draws Overdrive.
 796. Red draws It Pays To Be Reckless.
 797. Gray draws Quick Vault.
 798. Turn Start phase ends.
 799. Play phase starts.
 800. NOTE — Turn 18-19: Hack the Doors showed Red's top three as 'It Pays To Be Reckless, Fast Follow, Overdrive' and I kept all three. Next turn Red drew Overdrive then It Pays To Be Reckless. So the look is not printed top-first, or keeping them reorders them. I could not tell which card was on top.
 801. Gray plays Crowbar.
 802. Gray plays Quick Vault.
 803. Quick Vault triggers: Gray draws In Step.
 804. Quick Vault triggers: Gray draws Hack the Doors.
 805. Grav Harness triggers: Gray draws I Know Kung Fu.
 806. Grav Harness triggers: Gray draws Pivot.
 807. Gray pays with In Step, discarding it.
 808. Gray plays I Know Kung Fu.
 809. Play phase ends.
 810. Outcome phase starts.
 811. Oomph 15 met — Both players Level Up. Both players get Good Stuff.
 812. Mercenaries is Cleared.
 813. Mercenaries triggers: Gray Levels Up and reveals Covering Fire, Catch Your Breath, Catch Your Breath.
 814. Mercenaries triggers: Red Levels Up and reveals Heavy Pockets, Cross Punch, Reckless Swing.
 815. Gray declines to take a Level Up card.
 816. Red takes Heavy Pockets for their Level Up.
 817. Mercenaries triggers: Gray reveals Good Stuff: Cutting Torch, Springy Boots, Pocket Dynamo.
 818. Mercenaries triggers: Red reveals Good Stuff: Duct Tape & Wire, Springy Boots, Scrap Magnet.
 819. Gray gets Springy Boots.
 820. Gray takes Springy Boots into hand.
 821. Red gets Springy Boots.
 822. Red takes Springy Boots into hand.
 823. Crowbar triggers: Gray reveals Good Stuff: Riot Shield, Stim Pack, Overcharged Battery.
 824. Gray gets Riot Shield.
 825. Gray takes Riot Shield into hand.
 826. Outcome phase ends.
 827. Cleanup phase starts.
 828. Gray discards Crowbar from their play zone.
 829. Gray discards Quick Vault from their play zone.
 830. Gray discards I Know Kung Fu from their play zone.
 831. Cleanup phase ends.
 832. — end of turn 19 —
 833. Turn Start phase starts.
 834. Revealed: Slimy Bio-Hazard Containment, Scrap Pile, The Iron Sentinel.
 835. You are in: Scrap Pile.
 836. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
 837. Turn Start phase ends.
 838. Play phase starts.
 839. Red plays Overdrive.
 840. Overdrive triggers: Red Exhausts Fast Follow.
 841. Gray pays with Hack the Doors, discarding it.
 842. Gray plays Synergy Link.
 843. Synergy Link triggers: Gray draws Pocket Dynamo.
 844. Synergy Link triggers: Gray draws Hit 'n Run.
 845. Grav Harness triggers: Gray draws In Step.
 846. Grav Harness triggers: Gray draws Quick Vault.
 847. Gray plays Pocket Dynamo.
 848. Pocket Dynamo triggers: Gray draws Hit 'n Run.
 849. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
 850. Grav Harness triggers: Gray draws Sharing Is Caring.
 851. Gray pays with In Step, discarding it.
 852. Gray plays Riot Shield.
 853. Gray pays with Hit 'n Run, Sharing Is Caring, discarding them.
 854. Gray plays Pivot.
 855. Play phase ends.
 856. Outcome phase starts.
 857. Scramble 15 met — Both players may Scrap a card from their hand or discard pile.
 858. Oomph 15 met — Both Players get Good Stuff.
 859. Scrap Pile is Cleared.
 860. Scrap Pile triggers: Red reveals Good Stuff: Springy Boots, Stim Pack, Springy Boots.
 861. Scrap Pile triggers: Gray reveals Good Stuff: Duct Tape & Wire, Riot Shield, Automated Salvage Kit.
 862. Red gets Springy Boots.
 863. Red takes Springy Boots into hand.
 864. Gray gets Duct Tape & Wire.
 865. Gray takes Duct Tape & Wire into hand.
 866. Reckless Swing is Scrapped.
 867. In Step is Scrapped.
 868. Riot Shield triggers: Gray takes Riot Shield into hand.
 869. Outcome phase ends.
 870. Cleanup phase starts.
 871. Red discards Overdrive from their play zone.
 872. Gray discards Synergy Link from their play zone.
 873. Gray discards Pocket Dynamo from their play zone.
 874. Gray discards Pivot from their play zone.
 875. Cleanup phase ends.
 876. — end of turn 20 —
 877. Turn Start phase starts.
 878. Revealed: The Iron Sentinel, Slimy Bio-Hazard Containment.
 879. You are in: Slimy Bio-Hazard Containment.
 880. To the bottom of the Floor deck: The Iron Sentinel.
 881. Slimy Bio-Hazard Containment triggers: Red gets System Feedback.
 882. Slimy Bio-Hazard Containment triggers: Red takes System Feedback into hand.
 883. Slimy Bio-Hazard Containment triggers: Gray gets Torn Seal.
 884. Slimy Bio-Hazard Containment triggers: Gray takes Torn Seal into hand.
 885. Turn Start phase ends.
 886. Play phase starts.
 887. Red pays with It Pays To Be Reckless, discarding it.
 888. System Feedback is Scrapped.
 889. System Feedback triggers: Red Exhausts Shove.
 890. Gray plays Quick Vault.
 891. Quick Vault triggers: Gray draws Quick Vault.
 892. Quick Vault triggers: Gray draws Hack the Doors.
 893. Grav Harness triggers: Gray draws Synergy Link.
 894. Grav Harness triggers: Gray draws Hack the Doors.
 895. Gray plays Quick Vault.
 896. Quick Vault triggers: Gray draws Crowbar.
 897. Quick Vault triggers: Gray draws In Step.
 898. Grav Harness triggers: Gray draws Pivot.
 899. Grav Harness triggers: Gray draws I Know Kung Fu.
 900. Gray plays Crowbar.
 901. Gray pays with In Step, discarding it.
 902. Gray plays I Know Kung Fu.
 903. Gray pays with Hack the Doors, discarding it.
 904. Gray plays Duct Tape & Wire.
 905. Play phase ends.
 906. Outcome phase starts.
 907. Oomph 15 met — Red gets Good Stuff. Gray may Scrap a card from their hand or discard pile.
 908. Scramble 15 met — Gray gets Good Stuff. Red may Scrap a card from their hand or discard pile.
 909. Slimy Bio-Hazard Containment is Cleared.
 910. Slimy Bio-Hazard Containment triggers: Red reveals Good Stuff: Crowbar, Cutting Torch, Cutting Torch.
 911. Red gets Crowbar.
 912. Red takes Crowbar into hand.
 913. Torn Seal is Scrapped.
 914. Slimy Bio-Hazard Containment triggers: Gray reveals Good Stuff: Stim Pack, Overcharged Battery, Power Glove.
 915. Gray gets Power Glove.
 916. Gray takes Power Glove into hand.
 917. Crowbar triggers: Gray reveals Good Stuff: Crowbar, Crowbar, High-Frequency Scanner.
 918. Gray gets Crowbar.
 919. Gray takes Crowbar into hand.
 920. Set 'Em Up is Scrapped.
 921. Outcome phase ends.
 922. Cleanup phase starts.
 923. Gray discards Quick Vault from their play zone.
 924. Gray discards Quick Vault from their play zone.
 925. Gray discards Crowbar from their play zone.
 926. Gray discards I Know Kung Fu from their play zone.
 927. Gray discards Duct Tape & Wire from their play zone.
 928. Cleanup phase ends.
 929. — end of turn 21 —
 930. Turn Start phase starts.
 931. You are in: The Iron Sentinel.
 932. Turn Start phase ends.
 933. Play phase starts.
 934. NOTE — Turn 22: The Iron Sentinel. Three Gloves and three Boots in hand put Oomph 12 and Scramble 9 on the table before a card is played. One free Crowbar clears the stairwell. I held Oomph under 18 on purpose: the second challenge gives a Level Up but also Bad Stuff, and the last few Level Ups offered nothing I wanted.
 935. Red plays Crowbar.
 936. Play phase ends.
 937. Outcome phase starts.
 938. Oomph 10 and Scramble 10 met — Ascend, and both players Level Up.
 939. The Iron Sentinel is Cleared.
 940. The Iron Sentinel triggers: Gray Levels Up and reveals I'll Take That, One Man's Junk, Covering Fire.
 941. The Iron Sentinel triggers: Red Levels Up and reveals Junk Launcher, Rhythm & Bruise, Brute Recycle.
 942. Gray declines to take a Level Up card.
 943. Red declines to take a Level Up card.
 944. Outcome phase ends.
 945. Cleanup phase starts.
 946. Red discards Crowbar from their play zone.
 947. Cleanup phase ends.
 948. — end of turn 22 —
 949. Floor 3 is clear.
 950. Red shuffles 23 cards back in.
 951. Gray shuffles 23 cards back in.
 952. Floor 4 is built: 7 rooms.
 953. Turn Start phase starts.
 954. Revealed: Laser Grid, Oasis of Doom, Ticking Time Bomb.
 955. You are in: Oasis of Doom.
 956. To the bottom of the Floor deck: Ticking Time Bomb, Laser Grid.
 957. Red draws Emergency Breaker.
 958. Red draws Crowbar.
 959. Red draws Overdrive.
 960. Red draws Fast Follow.
 961. Red draws Duct Tape & Wire.
 962. Gray draws Springy Boots.
 963. Gray draws Grav Harness.
 964. Gray draws Synergy Link.
 965. Gray draws Hit 'n Run.
 966. Gray draws Quick Vault.
 967. Turn Start phase ends.
 968. Play phase starts.
 969. Gray plays Quick Vault.
 970. Quick Vault triggers: Gray draws Crowbar.
 971. Quick Vault triggers: Gray draws I Know Kung Fu.
 972. Grav Harness triggers: Gray draws Crowbar.
 973. Grav Harness triggers: Gray draws Hack the Doors.
 974. Red plays Fast Follow.
 975. Red plays Crowbar.
 976. Red pays with Emergency Breaker, discarding it.
 977. Red plays Duct Tape & Wire.
 978. Gray plays Crowbar.
 979. Gray plays Crowbar.
 980. Gray pays with Hit 'n Run, discarding it.
 981. Gray plays I Know Kung Fu.
 982. Play phase ends.
 983. Outcome phase starts.
 984. Oomph 10 and Scramble 10 met — Both players may Scrap a card from their hand or discard pile. Both players may Scrap a card from their hand or discard pile.
 985. Oasis of Doom is Cleared.
 986. Emergency Breaker is Scrapped.
 987. Hit 'n Run is Scrapped.
 988. Overdrive is Scrapped.
 989. Outcome phase ends.
 990. Cleanup phase starts.
 991. Red discards Fast Follow from their play zone.
 992. Red discards Crowbar from their play zone.
 993. Red discards Duct Tape & Wire from their play zone.
 994. Gray discards Quick Vault from their play zone.
 995. Gray discards Crowbar from their play zone.
 996. Gray discards Crowbar from their play zone.
 997. Gray discards I Know Kung Fu from their play zone.
 998. Cleanup phase ends.
 999. — end of turn 23 —
1000. Turn Start phase starts.
1001. Revealed: Communist Botox Lab, Regular Monster 4, Sexy Blob.
1002. You are in: Regular Monster 4.
1003. To the bottom of the Floor deck: Communist Botox Lab, Sexy Blob.
1004. Red draws Overdrive.
1005. Red draws Set 'Em Up.
1006. Red draws Overdrive.
1007. Red draws Heavy Pockets.
1008. Red draws Power Glove.
1009. Gray draws Hit 'n Run.
1010. Turn Start phase ends.
1011. Play phase starts.
1012. Red pays with Heavy Pockets, discarding it.
1013. Red plays Set 'Em Up.
1014. Set 'Em Up triggers: Gray draws Sharing Is Caring.
1015. Grav Harness triggers: Gray draws Power Glove.
1016. Red plays Overdrive.
1017. Overdrive triggers: Red Exhausts Power Glove.
1018. Set 'Em Up triggers: Gray draws Duct Tape & Wire.
1019. Grav Harness triggers: Gray draws Synergy Link.
1020. Gray pays with Sharing Is Caring, discarding it.
1021. Gray plays Synergy Link.
1022. Synergy Link triggers: Gray draws Riot Shield.
1023. Synergy Link triggers: Gray draws Pivot.
1024. Grav Harness triggers: Gray draws Hack the Doors.
1025. Grav Harness triggers: Gray draws Pocket Dynamo.
1026. Gray plays Pocket Dynamo.
1027. Pocket Dynamo triggers: Gray draws In Step.
1028. Grav Harness triggers: Gray draws Pack Mule.
1029. Gray pays with Hack the Doors, discarding it.
1030. Gray plays Synergy Link.
1031. Synergy Link triggers: Gray draws Quick Vault.
1032. Synergy Link triggers: Gray draws Power Glove.
1033. Grav Harness triggers: Gray draws Pivot.
1034. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (6 cards).
1035. Grav Harness triggers: Gray draws Sharing Is Caring.
1036. Gray pays with In Step, Sharing Is Caring, discarding them.
1037. Gray plays Pivot.
1038. Gray pays with Hack the Doors, Hit 'n Run, discarding them.
1039. Gray plays Pivot.
1040. Play phase ends.
1041. Outcome phase starts.
1042. Oomph 20 met — Both players get Good Stuff. Both players Level Up.
1043. Regular Monster 4 is Cleared.
1044. Regular Monster 4 triggers: Gray reveals Good Stuff: Duct Tape & Wire, Riot Shield, A Pair Of Stitch-Em-Ups.
1045. Regular Monster 4 triggers: Red reveals Good Stuff: Crowbar, Salvaged Blueprint, Salvaged Blueprint.
1046. Gray gets Duct Tape & Wire.
1047. Gray takes Duct Tape & Wire into hand.
1048. Red gets Crowbar.
1049. Red takes Crowbar into hand.
1050. Regular Monster 4 triggers: Red Levels Up and reveals Break Through, Break Through, Brute Recycle.
1051. Regular Monster 4 triggers: Gray Levels Up and reveals One Man's Junk, I'll Take That, Covering Fire.
1052. Red declines to take a Level Up card.
1053. NOTE — Turn 24: fourth Level Up in a row where Gray is shown One Man's Junk, I'll Take That, Covering Fire and I skip. The pool has run down to cards I do not want, so a Level Up is now worth nothing to Gray; Good Stuff is the only reward that still matters.
1054. Gray declines to take a Level Up card.
1055. Outcome phase ends.
1056. Cleanup phase starts.
1057. Red discards Set 'Em Up from their play zone.
1058. Red discards Overdrive from their play zone.
1059. Gray discards Synergy Link from their play zone.
1060. Gray discards Pocket Dynamo from their play zone.
1061. Gray discards Synergy Link from their play zone.
1062. Gray discards Pivot from their play zone.
1063. Gray discards Pivot from their play zone.
1064. Cleanup phase ends.
1065. — end of turn 24 —
1066. Turn Start phase starts.
1067. Revealed: Vacuum Chamber, Ticking Time Bomb, Laser Grid.
1068. You are in: Ticking Time Bomb.
1069. To the bottom of the Floor deck: Laser Grid, Vacuum Chamber.
1070. Red draws It Pays To Be Reckless.
1071. Red draws Tag Team.
1072. Turn Start phase ends.
1073. Play phase starts.
1074. Red plays Crowbar.
1075. Play phase ends.
1076. Outcome phase starts.
1077. Oomph 10 met — Both players Level Up.
1078. Ticking Time Bomb is Cleared.
1079. Ticking Time Bomb triggers: Gray Levels Up and reveals Catch Your Breath, Catch Your Breath, Covering Fire.
1080. Ticking Time Bomb triggers: Red Levels Up and reveals Second Wind, Rhythm & Bruise, Junk Launcher.
1081. Gray declines to take a Level Up card.
1082. Red takes Rhythm & Bruise for their Level Up.
1083. Overdrive is Scrapped.
1084. Outcome phase ends.
1085. Cleanup phase starts.
1086. Red discards Crowbar from their play zone.
1087. Cleanup phase ends.
1088. — end of turn 25 —
1089. Turn Start phase starts.
1090. Revealed: Communist Botox Lab, Sexy Blob, Laser Grid.
1091. You are in: Sexy Blob.
1092. To the bottom of the Floor deck: Laser Grid, Communist Botox Lab.
1093. Red draws Springy Boots.
1094. Red draws Fast Follow.
1095. Turn Start phase ends.
1096. Play phase starts.
1097. Gray plays Quick Vault.
1098. Quick Vault triggers: Gray draws Crowbar.
1099. Quick Vault triggers: Gray draws Hack the Doors.
1100. Grav Harness triggers: Gray draws Crowbar.
1101. Grav Harness triggers: Gray draws Quick Vault.
1102. Red plays Fast Follow.
1103. Red pays with It Pays To Be Reckless, discarding it.
1104. Red plays Tag Team.
1105. Tag Team triggers: Red draws Springy Boots.
1106. Tag Team triggers: Gray draws I Know Kung Fu.
1107. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
1108. Grav Harness triggers: Gray draws Pivot.
1109. Gray plays Crowbar.
1110. Gray plays Crowbar.
1111. Gray plays Quick Vault.
1112. Quick Vault triggers: Gray draws Hit 'n Run.
1113. Quick Vault triggers: Gray draws In Step.
1114. Grav Harness triggers: Gray draws Pivot.
1115. Grav Harness triggers: Gray draws Hack the Doors.
1116. Gray pays with In Step, discarding it.
1117. Gray plays I Know Kung Fu.
1118. Gray pays with Hack the Doors, discarding it.
1119. Gray plays Duct Tape & Wire.
1120. Gray pays with Hack the Doors, discarding it.
1121. Gray plays Duct Tape & Wire.
1122. Play phase ends.
1123. Outcome phase starts.
1124. Oomph 20 met — Both players get Good Stuff. Both players get Good Stuff. Ascend.
1125. Scramble 20 met — Both players Level Up. Both players Level Up. Ascend.
1126. Sexy Blob is Cleared.
1127. Sexy Blob triggers: Red reveals Good Stuff: Electric Surge Suit, Pocket Dynamo, Power Glove.
1128. Sexy Blob triggers: Gray reveals Good Stuff: Scrap Magnet, Scrap Magnet, High-Frequency Scanner.
1129. Red gets Power Glove.
1130. Red takes Power Glove into hand.
1131. Gray gets High-Frequency Scanner.
1132. Gray takes High-Frequency Scanner into hand.
1133. Crowbar triggers: Gray reveals Good Stuff: A Pair Of Stitch-Em-Ups, High-Frequency Scanner, Duct Tape & Wire.
1134. Gray gets Duct Tape & Wire.
1135. Gray takes Duct Tape & Wire into hand.
1136. Crowbar triggers: Gray reveals Good Stuff: A Pair Of Stitch-Em-Ups, Emergency Breaker, Overcharged Battery.
1137. Sexy Blob triggers: Gray reveals Good Stuff: Pocket Dynamo, Cutting Torch, Duct Tape & Wire.
1138. Sexy Blob triggers: Red reveals Good Stuff: Scrap Magnet, Stim Pack, Overcharged Battery.
1139. Gray gets Pocket Dynamo.
1140. Gray takes Pocket Dynamo into hand.
1141. Sexy Blob triggers: Red Levels Up and reveals Second Wind, Cross Punch, Reckless Swing.
1142. Sexy Blob triggers: Gray Levels Up and reveals I'll Take That, One Man's Junk, One Man's Junk.
1143. Red declines to take a Level Up card.
1144. Gray declines to take a Level Up card.
1145. Sexy Blob triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, Catch Your Breath.
1146. Sexy Blob triggers: Red Levels Up and reveals Zen Mode, Cross Punch, Reckless Swing.
1147. Gray declines to take a Level Up card.
1148. Red declines to take a Level Up card.
1149. Outcome phase ends.
1150. Cleanup phase starts.
1151. Red discards Fast Follow from their play zone.
1152. Red discards Tag Team from their play zone.
1153. Gray discards Quick Vault from their play zone.
1154. Gray discards Crowbar from their play zone.
1155. Gray discards Crowbar from their play zone.
1156. Gray discards Quick Vault from their play zone.
1157. Gray discards I Know Kung Fu from their play zone.
1158. Gray discards Duct Tape & Wire from their play zone.
1159. Gray discards Duct Tape & Wire from their play zone.
1160. Cleanup phase ends.
1161. — end of turn 26 —
1162. Floor 4 is clear.
1163. Red shuffles 16 cards back in.
1164. Gray shuffles 22 cards back in.
1165. Floor 5 is built: 7 rooms.
1166. Turn Start phase starts.
1167. Revealed: Comrade Black, Bubbly Slime Monster, Monster 5-3.
1168. You are in: Monster 5-3.
1169. To the bottom of the Floor deck: Comrade Black, Bubbly Slime Monster.
1170. Red draws Power Glove.
1171. Red draws Springy Boots.
1172. Red draws Shove.
1173. Red draws Tag Team.
1174. Red draws Fast Follow.
1175. Gray draws I Know Kung Fu.
1176. Gray draws High-Frequency Scanner.
1177. Gray draws Quick Vault.
1178. Gray draws Sharing Is Caring.
1179. Gray draws Synergy Link.
1180. Turn Start phase ends.
1181. Play phase starts.
1182. High-Frequency Scanner triggers: A look at the Gray deck: Pack Mule, Duct Tape & Wire, Hack the Doors.
1183. Gray pays with Sharing Is Caring, discarding it.
1184. Gray plays I Know Kung Fu.
1185. Heavy triggers: Gray Exhausts Duct Tape & Wire.
1186. Red plays Fast Follow.
1187. Heavy triggers: Red Exhausts Heavy Pockets.
1188. Gray plays High-Frequency Scanner.
1189. Heavy triggers: Gray Exhausts Pack Mule.
1190. NOTE — Turn 27: Scanner's look at Gray's deck printed 'Pack Mule, Duct Tape & Wire, Hack the Doors' and I kept all three. Heavy then Exhausted Duct Tape & Wire first, then Pack Mule. The printed order is not the pile order, so I cannot plan around a Peek I keep on top.
1191. I Know Kung Fu triggers: Gray draws Hack the Doors.
1192. Red pays with Shove, discarding it.
1193. Red plays Tag Team.
1194. Tag Team triggers: Red draws Set 'Em Up.
1195. Tag Team triggers: Gray draws Hack the Doors.
1196. Heavy triggers: Red Exhausts Crowbar.
1197. I Know Kung Fu triggers: Gray draws Pocket Dynamo.
1198. Gray plays Quick Vault.
1199. Quick Vault triggers: Gray draws Duct Tape & Wire.
1200. Quick Vault triggers: Gray draws Springy Boots.
1201. Heavy triggers: Gray Exhausts In Step.
1202. Gray plays Pocket Dynamo.
1203. Pocket Dynamo triggers: Gray draws Synergy Link.
1204. Heavy triggers: Gray Exhausts Pocket Dynamo.
1205. Gray pays with Hack the Doors, discarding it.
1206. Gray plays Synergy Link.
1207. Synergy Link triggers: Gray draws Riot Shield.
1208. Synergy Link triggers: Gray draws Pivot.
1209. Heavy triggers: Gray Exhausts Crowbar.
1210. I Know Kung Fu triggers: Gray draws Duct Tape & Wire.
1211. Gray pays with Hack the Doors, discarding it.
1212. Gray plays Riot Shield.
1213. Heavy triggers: Gray Exhausts Pivot.
1214. Play phase ends.
1215. Outcome phase starts.
1216. Oomph 15 and Scramble 15 met — Both players Level Up.
1217. Monster 5-3 is Cleared.
1218. Monster 5-3 triggers: Red Levels Up and reveals Rhythm & Bruise, Brute Recycle, Junk Launcher.
1219. Monster 5-3 triggers: Gray Levels Up and reveals Covering Fire, Catch Your Breath, I'll Take That.
1220. NOTE — Turn 27: Monster 5-3, Ambush and Heavy, Oomph 15 and Scramble 15 from a fresh hand that showed 3 and 3. Got there on the last card (Riot Shield, 15 and 17) after nine plays and seven cards Exhausted by Heavy, three of them cards I had just Peeked and wanted. First turn in a long while where I did not know if it would clear until the draws came. This felt like the game the intro promises.
1221. Red takes Rhythm & Bruise for their Level Up.
1222. Shove is Scrapped.
1223. Gray declines to take a Level Up card.
1224. Riot Shield triggers: Gray takes Riot Shield into hand.
1225. Outcome phase ends.
1226. Cleanup phase starts.
1227. Red discards Fast Follow from their play zone.
1228. Red discards Tag Team from their play zone.
1229. Gray discards I Know Kung Fu from their play zone.
1230. Gray discards High-Frequency Scanner from their play zone.
1231. Gray discards Quick Vault from their play zone.
1232. Gray discards Pocket Dynamo from their play zone.
1233. Gray discards Synergy Link from their play zone.
1234. Cleanup phase ends.
1235. — end of turn 27 —
1236. Turn Start phase starts.
1237. Revealed: Monster 5-4, The Authorities, Double Dark Hallway of Death.
1238. You are in: The Authorities.
1239. To the bottom of the Floor deck: Double Dark Hallway of Death, Monster 5-4.
1240. Red draws Bull Rush.
1241. Red draws Fast Follow.
1242. Turn Start phase ends.
1243. Play phase starts.
1244. Red pays with Bull Rush, discarding it.
1245. Red plays Set 'Em Up.
1246. Set 'Em Up triggers: Gray draws Quick Vault.
1247. Gray plays Quick Vault.
1248. Quick Vault triggers: Gray draws Power Glove.
1249. Quick Vault triggers: Gray draws Grav Harness.
1250. Red plays Fast Follow.
1251. Set 'Em Up triggers: Gray draws Power Glove.
1252. Grav Harness triggers: Gray draws Hit 'n Run.
1253. Gray pays with Hit 'n Run, discarding it.
1254. Gray plays Synergy Link.
1255. Synergy Link triggers: Gray draws Crowbar.
1256. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
1257. Synergy Link triggers: Gray draws Synergy Link.
1258. Grav Harness triggers: Gray draws Pocket Dynamo.
1259. Grav Harness triggers: Gray draws High-Frequency Scanner.
1260. Gray plays Crowbar.
1261. Gray plays Pocket Dynamo.
1262. Pocket Dynamo triggers: Gray draws Hack the Doors.
1263. Grav Harness triggers: Gray draws Sharing Is Caring.
1264. Gray pays with Sharing Is Caring, discarding it.
1265. Gray plays Duct Tape & Wire.
1266. Gray pays with Hack the Doors, discarding it.
1267. Gray plays Riot Shield.
1268. Play phase ends.
1269. Outcome phase starts.
1270. Scramble 15 met — Gray Levels Up. Red gets Bad Stuff
1271. Oomph 15 and Scramble 15 met — Both players get 2 Good Stuff
1272. The Authorities is Cleared.
1273. The Authorities triggers: Red reveals Good Stuff: Stim Pack, Springy Boots, Riot Shield.
1274. The Authorities triggers: Gray reveals Good Stuff: Automated Salvage Kit, Cutting Torch, Cutting Torch.
1275. Red gets Springy Boots.
1276. Red takes Springy Boots into hand.
1277. Gray gets Cutting Torch.
1278. Gray takes Cutting Torch into hand.
1279. The Authorities triggers: Red reveals Good Stuff: Stim Pack, Overcharged Battery, Crowbar.
1280. The Authorities triggers: Gray reveals Good Stuff: High-Frequency Scanner, A Pair Of Stitch-Em-Ups, Riot Shield.
1281. Red gets Crowbar.
1282. Red takes Crowbar into hand.
1283. Gray gets A Pair Of Stitch-Em-Ups.
1284. Gray takes A Pair Of Stitch-Em-Ups into hand.
1285. Crowbar triggers: Gray reveals Good Stuff: Salvaged Blueprint, Salvaged Blueprint, Electric Surge Suit.
1286. Gray gets Electric Surge Suit.
1287. Gray takes Electric Surge Suit into hand.
1288. The Authorities triggers: Gray Levels Up and reveals One Man's Junk, One Man's Junk, I'll Take That.
1289. Gray declines to take a Level Up card.
1290. The Authorities triggers: Red gets Panic.
1291. The Authorities triggers: Red takes Panic into hand.
1292. Riot Shield triggers: Gray takes Riot Shield into hand.
1293. Outcome phase ends.
1294. Cleanup phase starts.
1295. Red discards Set 'Em Up from their play zone.
1296. Red discards Fast Follow from their play zone.
1297. Gray discards Quick Vault from their play zone.
1298. Gray discards Synergy Link from their play zone.
1299. Gray discards Crowbar from their play zone.
1300. Gray discards Pocket Dynamo from their play zone.
1301. Gray discards Duct Tape & Wire from their play zone.
1302. Cleanup phase ends.
1303. — end of turn 28 —
1304. Turn Start phase starts.
1305. Electric Surge Suit triggers: Gray Exhausts Sharing Is Caring.
1306. Revealed: Monster 5-2, Comrade Black, Bubbly Slime Monster.
1307. NOTE — Turn 29: Electric Surge Suit asked for its Exhaust in the middle of flip, and after I answered the CLI printed only the three room names, not their faces. I had to look Monster 5-2 up with the card verb to see what it asks.
1308. You are in: Comrade Black.
1309. To the bottom of the Floor deck: Monster 5-2, Bubbly Slime Monster.
1310. Turn Start phase ends.
1311. Play phase starts.
1312. High-Frequency Scanner triggers: A look at the Gray deck: Hack the Doors, Quick Vault, Hit 'n Run.
1313. Red plays Crowbar.
1314. Heavy triggers: Red Exhausts Tag Team.
1315. Gray pays with A Pair Of Stitch-Em-Ups, discarding it.
1316. Gray plays Synergy Link.
1317. Synergy Link triggers: Gray draws Hit 'n Run.
1318. Synergy Link triggers: Gray draws Quick Vault.
1319. Grav Harness triggers: Gray draws Hack the Doors.
1320. Grav Harness triggers: Gray draws I Know Kung Fu.
1321. Heavy triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (7 cards).
1322. Heavy triggers: Gray Exhausts Pocket Dynamo.
1323. Gray pays with Hit 'n Run, Quick Vault, discarding them.
1324. Gray plays Cutting Torch.
1325. Heavy triggers: Gray Exhausts A Pair Of Stitch-Em-Ups.
1326. Gray pays with Hack the Doors, High-Frequency Scanner, discarding them.
1327. Gray plays Pivot.
1328. Heavy triggers: Gray Exhausts Hack the Doors.
1329. Panic is Scrapped.
1330. Panic triggers: Red Exhausts Set 'Em Up.
1331. Panic triggers: Red Exhausts Tag Team.
1332. Heavy triggers: Red Exhausts Heavy Pockets.
1333. Play phase ends.
1334. Outcome phase starts.
1335. Oomph 25 and Scramble 16 met — Both players Level Up. Both players may Scrap a card from their hand or discard pile. Ascend.
1336. Comrade Black is Cleared.
1337. Comrade Black triggers: Red Levels Up and reveals Break Through, Break Through, Brute Recycle.
1338. Comrade Black triggers: Gray Levels Up and reveals Catch Your Breath, Covering Fire, Catch Your Breath.
1339. Red declines to take a Level Up card.
1340. Gray declines to take a Level Up card.
1341. Hit 'n Run is Scrapped.
1342. Bull Rush is Scrapped.
1343. Outcome phase ends.
1344. Cleanup phase starts.
1345. Red discards Crowbar from their play zone.
1346. Gray discards Synergy Link from their play zone.
1347. Gray discards Cutting Torch from their play zone.
1348. Gray discards Pivot from their play zone.
1349. Cleanup phase ends.
1350. — end of turn 29 —
1351. Floor 5 is clear.
1352. Red shuffles 13 cards back in.
1353. Gray shuffles 24 cards back in.
1354. The Roof is built: 1 rooms.
1355. Turn Start phase starts.
1356. You are in: The Supreme Commander.
1357. Red draws Set 'Em Up.
1358. Red draws Tag Team.
1359. Red draws Springy Boots.
1360. Red draws Rhythm & Bruise.
1361. Red draws Power Glove.
1362. Gray draws Electric Surge Suit.
1363. Gray draws Quick Vault.
1364. Gray draws Springy Boots.
1365. Gray draws Duct Tape & Wire.
1366. Gray draws Power Glove.
1367. Turn Start phase ends.
1368. Play phase starts.
1369. Gray plays Quick Vault.
1370. Quick Vault triggers: Gray draws Pocket Dynamo.
1371. Quick Vault triggers: Gray draws High-Frequency Scanner.
1372. Gray plays Pocket Dynamo.
1373. Pocket Dynamo triggers: Gray draws Sharing Is Caring.
1374. Gray plays Sharing Is Caring.
1375. Red pays with Tag Team, discarding it.
1376. Red plays Set 'Em Up.
1377. Set 'Em Up triggers: Gray draws Synergy Link.
1378. Gray pays with High-Frequency Scanner, discarding it.
1379. Gray plays Synergy Link.
1380. Synergy Link triggers: Gray draws Grav Harness.
1381. Synergy Link triggers: Gray draws Crowbar.
1382. Grav Harness triggers: Gray draws Hack the Doors.
1383. Gray plays Crowbar.
1384. Gray pays with Hack the Doors, discarding it.
1385. Gray plays Duct Tape & Wire.
1386. NOTE — Turn 30, the Roof: The Supreme Commander asks Oomph 30 and Scramble 30. Fresh five-card hands gave 9 and 9 held, and all-out play reached Oomph 11, Scramble 19. A Flee here costs 5 Exhausts each and, under this rule set, the whole hand, so every attempt at the Roof starts again from five new cards. Before this rule I would expect to build a hand over two or three turns.
1387. Play phase ends.
1388. Outcome phase starts.
1389. You Flee The Supreme Commander.
1390. The Supreme Commander triggers: Gray Exhausts High-Frequency Scanner.
1391. The Supreme Commander triggers: Gray Exhausts Hack the Doors.
1392. The Supreme Commander triggers: Gray Exhausts Cutting Torch.
1393. The Supreme Commander triggers: Gray Exhausts Crowbar.
1394. The Supreme Commander triggers: Gray Exhausts Duct Tape & Wire.
1395. The Supreme Commander triggers: Red Exhausts Tag Team.
1396. The Supreme Commander triggers: Red Exhausts It Pays To Be Reckless.
1397. The Supreme Commander triggers: Red Exhausts Fast Follow.
1398. The Supreme Commander triggers: Red Exhausts Heavy Pockets.
1399. The Supreme Commander triggers: Red Exhausts Bull Rush.
1400. Outcome phase ends.
1401. Cleanup phase starts.
1402. Red discards Set 'Em Up from their play zone.
1403. Gray discards Quick Vault from their play zone.
1404. Gray discards Pocket Dynamo from their play zone.
1405. Gray discards Sharing Is Caring from their play zone.
1406. Gray discards Synergy Link from their play zone.
1407. Gray discards Crowbar from their play zone.
1408. Gray discards Duct Tape & Wire from their play zone.
1409. Red discards Springy Boots from their hand.
1410. Red discards Rhythm & Bruise from their hand.
1411. Red discards Power Glove from their hand.
1412. Gray discards Electric Surge Suit from their hand.
1413. Gray discards Springy Boots from their hand.
1414. Gray discards Power Glove from their hand.
1415. Gray discards Grav Harness from their hand.
1416. The Supreme Commander goes on top of the Floor deck.
1417. Cleanup phase ends.
1418. — end of turn 30 —
1419. Turn Start phase starts.
1420. You are in: The Supreme Commander.
1421. Red draws Overdrive.
1422. Red draws Fast Follow.
1423. Red draws Crowbar.
1424. Red draws Duct Tape & Wire.
1425. Red draws Power Glove.
1426. Gray draws Pack Mule.
1427. Gray draws Pocket Dynamo.
1428. Gray draws Quick Vault.
1429. Gray draws Hack the Doors.
1430. Gray draws Power Glove.
1431. Turn Start phase ends.
1432. Play phase starts.
1433. NOTE — Turn 31: second Roof attempt. Held stats are Oomph 6, Scramble 0, so 30 and 30 is out of reach before a card is played. Since the hand is thrown away on the Flee anyway, the turn is not about stats at all. The only real decisions are which 5 cards each player gives to the Flee's Exhaust and what the decks look like for the next try. It plays like book-keeping, not like a fight.
1434. Gray plays Quick Vault.
1435. Quick Vault triggers: Gray draws A Pair Of Stitch-Em-Ups.
1436. Quick Vault triggers: Gray draws I Know Kung Fu.
1437. Gray plays Pocket Dynamo.
1438. Pocket Dynamo triggers: Gray draws Pivot.
1439. Gray plays A Pair Of Stitch-Em-Ups.
1440. A Pair Of Stitch-Em-Ups triggers: Duct Tape & Wire goes to Gray's discard.
1441. A Pair Of Stitch-Em-Ups triggers: Cutting Torch goes to Gray's discard.
1442. Gray pays with Pack Mule, discarding it.
1443. Gray plays Hack the Doors.
1444. Hack the Doors triggers: A look at the Red deck: Springy Boots, Crowbar, Fast Follow.
1445. Hack the Doors triggers: Gray moves Fast Follow to the bottom of the Red deck.
1446. Play phase ends.
1447. Outcome phase starts.
1448. You Flee The Supreme Commander.
1449. The Supreme Commander triggers: Gray Exhausts Power Glove.
1450. The Supreme Commander triggers: Gray Exhausts Power Glove.
1451. The Supreme Commander triggers: Gray Exhausts Pack Mule.
1452. The Supreme Commander triggers: Gray Exhausts Cutting Torch.
1453. The Supreme Commander triggers: Gray Exhausts Sharing Is Caring.
1454. The Supreme Commander triggers: Red Exhausts Overdrive.
1455. The Supreme Commander triggers: Red Exhausts Fast Follow.
1456. The Supreme Commander triggers: Red Exhausts Set 'Em Up.
1457. The Supreme Commander triggers: Red Exhausts Power Glove.
1458. The Supreme Commander triggers: Red Exhausts Power Glove.
1459. Outcome phase ends.
1460. Cleanup phase starts.
1461. Gray discards Quick Vault from their play zone.
1462. Gray discards Pocket Dynamo from their play zone.
1463. Gray discards A Pair Of Stitch-Em-Ups from their play zone.
1464. Gray discards Hack the Doors from their play zone.
1465. Red discards Crowbar from their hand.
1466. Red discards Duct Tape & Wire from their hand.
1467. Gray discards I Know Kung Fu from their hand.
1468. Gray discards Pivot from their hand.
1469. The Supreme Commander goes on top of the Floor deck.
1470. Cleanup phase ends.
1471. — end of turn 31 —
1472. Turn Start phase starts.
1473. You are in: The Supreme Commander.
1474. Red draws Crowbar.
1475. Red draws Springy Boots.
1476. Red draws Power Glove.
1477. Red draws Crowbar.
1478. Red draws Heavy Pockets.
1479. Gray draws Pivot.
1480. Gray draws Riot Shield.
1481. Gray draws In Step.
1482. Gray draws Duct Tape & Wire.
1483. Gray draws Synergy Link.
1484. Turn Start phase ends.
1485. Play phase starts.
1486. Red plays Crowbar.
1487. Gray pays with Riot Shield, discarding it.
1488. Gray plays Synergy Link.
1489. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (16 cards).
1490. Synergy Link triggers: Gray draws Riot Shield.
1491. Synergy Link triggers: Gray draws Crowbar.
1492. NOTE — Turn 32: third Roof attempt, Oomph 4 and Scramble 7 after Gray's one draw card found no engine. Gray's Harness, Suit, Boots and both Quick Vaults were discarded by the first Flee and are still a full deck away. I ended the turn with four of Gray's five cards unplayed because playing them changes nothing.
1493. Play phase ends.
1494. Outcome phase starts.
1495. You Flee The Supreme Commander.
1496. The Supreme Commander triggers: Gray Exhausts In Step.
1497. The Supreme Commander triggers: Gray Exhausts Crowbar.
1498. The Supreme Commander triggers: Gray Exhausts Riot Shield.
1499. The Supreme Commander triggers: Gray Exhausts Pivot.
1500. The Supreme Commander triggers: Gray Exhausts Duct Tape & Wire.
1501. The Supreme Commander triggers: Red Exhausts Heavy Pockets.
1502. The Supreme Commander triggers: Red Exhausts Crowbar.
1503. The Supreme Commander triggers: Red Exhausts Crowbar.
1504. The Supreme Commander triggers: Red Exhausts Power Glove.
1505. The Supreme Commander triggers: Red Exhausts Duct Tape & Wire.
1506. Outcome phase ends.
1507. Cleanup phase starts.
1508. Red discards Crowbar from their play zone.
1509. Gray discards Synergy Link from their play zone.
1510. Red discards Springy Boots from their hand.
1511. The Supreme Commander goes on top of the Floor deck.
1512. Cleanup phase ends.
1513. — end of turn 32 —
1514. Turn Start phase starts.
1515. You are in: The Supreme Commander.
1516. Red draws Springy Boots.
1517. Red draws Springy Boots.
1518. Red draws Tag Team.
1519. Red draws Rhythm & Bruise.
1520. Red draws Fast Follow.
1521. Gray draws Hack the Doors.
1522. Gray draws A Pair Of Stitch-Em-Ups.
1523. Gray draws Grav Harness.
1524. Gray draws Pocket Dynamo.
1525. Gray draws Pivot.
1526. Turn Start phase ends.
1527. Play phase starts.
1528. NOTE — Turn 33: fourth Roof attempt and the first with a real chance: Gray opens with Grav Harness and a Pocket Dynamo, Red with two Boots, Rhythm & Bruise, Tag Team and Fast Follow. Decks are down to 9 and 15 cards after three Flees. If this fails Red has 4 cards left.
1529. Gray plays Pocket Dynamo.
1530. Pocket Dynamo triggers: Gray draws Duct Tape & Wire.
1531. Grav Harness triggers: Gray draws Quick Vault.
1532. Red plays Fast Follow.
1533. Gray plays Quick Vault.
1534. Quick Vault triggers: Gray draws Duct Tape & Wire.
1535. Quick Vault triggers: Gray draws I Know Kung Fu.
1536. Grav Harness triggers: Gray draws Electric Surge Suit.
1537. Grav Harness triggers: Gray draws Synergy Link.
1538. Gray plays A Pair Of Stitch-Em-Ups.
1539. A Pair Of Stitch-Em-Ups triggers: Pivot goes to Gray's discard.
1540. A Pair Of Stitch-Em-Ups triggers: Duct Tape & Wire goes to Gray's discard.
1541. Gray pays with Hack the Doors, discarding it.
1542. Gray plays I Know Kung Fu.
1543. Gray pays with Synergy Link, discarding it.
1544. Gray plays Duct Tape & Wire.
1545. I Know Kung Fu triggers: Gray draws Pocket Dynamo.
1546. Grav Harness triggers: Gray draws Springy Boots.
1547. Gray plays Pocket Dynamo.
1548. Pocket Dynamo triggers: Gray draws Quick Vault.
1549. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (5 cards).
1550. Grav Harness triggers: Gray draws Hack the Doors.
1551. Gray plays Quick Vault.
1552. Quick Vault triggers: Gray draws Pivot.
1553. Quick Vault triggers: Gray draws Synergy Link.
1554. Grav Harness triggers: Gray draws Synergy Link.
1555. Grav Harness triggers: Gray draws Duct Tape & Wire.
1556. Gray pays with Hack the Doors, discarding it.
1557. Gray plays Duct Tape & Wire.
1558. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (1 card).
1559. I Know Kung Fu triggers: Gray draws Hack the Doors.
1560. Grav Harness triggers: Gray draws nothing: the deck and discard pile are empty.
1561. Gray pays with Hack the Doors, discarding it.
1562. Gray plays Duct Tape & Wire.
1563. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (1 card).
1564. I Know Kung Fu triggers: Gray draws Hack the Doors.
1565. Grav Harness triggers: Gray draws nothing: the deck and discard pile are empty.
1566. Gray pays with Hack the Doors, Synergy Link, discarding them.
1567. Gray plays Pivot.
1568. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (2 cards).
1569. I Know Kung Fu triggers: Gray draws Synergy Link.
1570. Grav Harness triggers: Gray draws Hack the Doors.
1571. Red plays Tag Team.
1572. Tag Team triggers: Red's deck is empty — the discard pile shuffles in to make a new one (4 cards).
1573. Tag Team triggers: Red draws Springy Boots.
1574. Tag Team triggers: Gray draws nothing: the deck and discard pile are empty.
1575. Gray pays with Hack the Doors, Synergy Link, discarding them.
1576. Gray plays Pivot.
1577. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (2 cards).
1578. I Know Kung Fu triggers: Gray draws Hack the Doors.
1579. Grav Harness triggers: Gray draws Synergy Link.
1580. Red pays with Springy Boots, discarding it.
1581. Red plays Rhythm & Bruise.
1582. NOTE — Turn 33: it went off. Kung Fu plus Grav Harness drew Gray's whole deck, and paying with Hack the Doors and drawing it straight back let both Pivots and three Duct Tapes land. Rhythm & Bruise read 22 from Gray's eleven plays. Oomph 45, Scramble 39 against 30 and 30. After three turns of nothing, the whole game was decided by whether Harness and a draw card were in one five-card hand.
1583. Play phase ends.
1584. Outcome phase starts.
1585. Oomph 30 and Scramble 30 met — You Win!
1586. The Supreme Commander is Cleared.
1587. Outcome phase ends.
1588. Cleanup phase starts.
1589. Red discards Fast Follow from their play zone.
1590. Red discards Tag Team from their play zone.
1591. Red discards Rhythm & Bruise from their play zone.
1592. Gray discards Pocket Dynamo from their play zone.
1593. Gray discards Quick Vault from their play zone.
1594. Gray discards A Pair Of Stitch-Em-Ups from their play zone.
1595. Gray discards I Know Kung Fu from their play zone.
1596. Gray discards Duct Tape & Wire from their play zone.
1597. Gray discards Pocket Dynamo from their play zone.
1598. Gray discards Quick Vault from their play zone.
1599. Gray discards Duct Tape & Wire from their play zone.
1600. Gray discards Duct Tape & Wire from their play zone.
1601. Gray discards Pivot from their play zone.
1602. Gray discards Pivot from their play zone.
1603. Cleanup phase ends.
1604. — end of turn 33 —
1605. The Roof is clear.
1606. You reach the rooftop. You win.

The Roof · turn 33 · GameOver   floor deck 0, cleared 29   Good Stuff 23, Bad Stuff 15
Red: live 9 (deck 3, discard 4, hand 2), exhaust 15
    Springy Boots [cost 0; Scramble 3; Good Stuff] — Holding: +3 Scramble.
    Springy Boots [cost 0; Scramble 3; Good Stuff] — Holding: +3 Scramble.
Gray: live 17 (deck 0, discard 11, hand 6), exhaust 11
    Grav Harness [cost 2; Oomph 4, Scramble 4; Good Stuff] — Holding: whenever you draw a card during the Play phase, draw 1 additional card.
    Electric Surge Suit [cost 0; Good Stuff] — Holding: +3 Oomph and +3 Scramble. Start of Turn: Exhaust 1.
    Springy Boots [cost 0; Scramble 3; Good Stuff] — Holding: +3 Scramble.
    Synergy Link [cost 1; Scramble 3] — Play: You may draw 1 card. If Red has played a card this turn, you may draw 1 more.
    Hack the Doors [cost 1; Scramble 3] — Peek 3
    Synergy Link [cost 1; Scramble 3] — Play: You may draw 1 card. If Red has played a card this turn, you may draw 1 more.
Outcome: Victory

seed 770003, 477 commands replayed, recorded on R46.C71-v42, under rule set p-rule-only (hash 52a5d6a20101; proposed, not a ruling), floor 6, turn 33, Victory.
```
