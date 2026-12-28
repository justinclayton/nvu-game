# Blind playtest, seed 770003, current rules

- **When:** 2026-12-28
- **Kit revision:** R46.C71-v43
- **How:** one agent playing both characters through `bin/nvu play`, source-blind. It read `rulebook.md`, the playtest skill and what the CLI printed. It read no engine, test, sim or lab file and ran no bot.
- **Seed:** 770003, no rule set. Run file: `baseline-770003.json`, beside this note.
- **Outcome:** Defeat on the Roof on turn 44. Gray ran out of cards on the fifth Flee from The Supreme Commander.

Every note below is the agent's and is tagged `[agent]`. Nothing here is a ruling. Suspected bugs were checked against the rulebook and the card list only.

## The numbers asked for

| | |
|---|---|
| Outcome | Defeat (Gray Down) |
| Floor reached | The Roof (floor 6). Floors 1 to 5 all ascended. |
| Turns | 44 |
| Rooms cleared | 32 |
| Flees | 12 (turns 31, 32, 34, 35, 36, 37, 38, 40, 41, 42, 43, 44) |
| Turns where a Flee directly followed a Flee | 9 (turns 32, 35, 36, 37, 38, 41, 42, 43, 44) |
| Turns where both characters played at least one card | 30 of 44 by the log's "plays" lines. 31 if Gray's System Feedback on turn 34 counts; the log prints no "plays" line for it. |
| Best turn on the last floor reached (the Roof) | Oomph 12 with Scramble 13 (turn 42), or Oomph 9 with Scramble 18 (turn 41). The room asks Oomph 30 and Scramble 30. |
| Best turn on Floor 5, for comparison | Oomph 28 and Scramble 17 (turn 39) against Comrade Black's 25 and 16. |
| How it felt | Floors 1 to 4: a walkover. Floor 5 stairwell and the Roof: a wall. Only about three turns in 44 felt like "in over your head, reacting to what is in front of you". |

**What a Flee cost.** The Authorities and Double Dark Hallway: both Exhaust 2. Comrade Black: both Exhaust 1 and both get Bad Stuff. The Supreme Commander: both Exhaust 5. The first seven Flees cost little, because an Exhaust may come from the discard pile or the hand, so I fed it junk and last turn's Bad Stuff. At Comrade Black a Flee was close to free: the Exhaust 1 took the Bad Stuff the last Flee gave. On the Roof the same choice ran out of junk in one turn, and five Flees took 25 cards from Red and 20 from Gray.

**What I did with my hand on a Flee turn.** One of three things. (1) Played nothing and kept every held Glove and Boots, since holding them is their whole value (turns 35, 38, 43, 44). (2) Played or paid away the costed cards I did not want, so the hand would redraw, sometimes while keeping the pool one short of a threshold I did not want to resolve (turns 31, 32, 34, 36, 37). (3) On the Roof, played draw cards to dig for stats, saw the total could not reach 30 and 30, and stopped (turns 40, 41, 42). On no Flee turn did the cards I played change what the Flee cost.

## How the run went

**Floor 1 (turns 1 to 7).** All seven rooms cleared, no Flee. The starter decks met every threshold with a card or two each. Level Ups came every turn. Three Power Gloves arrived by turn 6. The stairwell, The Sentry Drone (Oomph 8), was met on arrival with nothing played.

**Floor 2 (turns 8 to 14).** All seven cleared, no Flee. Gray's I Know Kung Fu turn on Regular Monster 2 drew most of Gray's deck. The Turret gave Electric Surge Suit and Springy Boots. Red played no card on three of these seven turns and it did not matter.

**Floor 3 (turns 15 to 20).** Six of seven cleared, no Flee. I skipped the Toxic room. Crumbling Armory at Oomph 18 and Scramble 13 gave two Good Stuff each. By turn 19 the held Good Stuff alone made Oomph 9 and Scramble 9, and Gravity Room (8 and 8, Heavy) was met on entry.

**Floor 4 (turns 21 to 27).** All seven cleared, no Flee. Regular Monster 4 at Oomph 22 was a real turn from fresh hands. After that the held Gloves and Boots filled the hands again. The Level Up pools showed only cards I had already passed on. Sexy Blob was cleared on Scramble 21; the Oomph 20 Good Stuff line was out of reach because nothing in hand could pay.

**Floor 5 (turns 28 to 39).** Three rooms cleared in three turns, then The Authorities took three turns (two Flees), Double Dark Hallway one Flee, and Comrade Black five turns (four Flees). The stairwell asked Oomph 25 and Scramble 16 under Heavy. The deck had one card that could get there, It Pays To Be Reckless, and I fled until it came. It came on a 1 in 3 draw with Red at 9 live cards.

**The Roof (turns 40 to 44).** One room, Oomph 30 and Scramble 30, Flee is Exhaust 5 each. Five turns, five Flees, Defeat. Gray's Kung Fu engine reached Scramble 18 with more in reach on turn 41. Oomph never passed 12.

## Notes

Each note is quoted as recorded in the run, with its log line.

1. **Log line 207, turn 6.** "Typed 'card Gray Kung' (not a prefix of I Know Kung Fu), it was refused, and my chained 'end' then fled the room by accident. Used undo to back out the unintended end; a mistyped move, not a regretted one." `[agent]`
   A CLI slip, not a play. The one undo in the run.

2. **Log line 230, turn 7.** "Three Power Gloves held between us (2 Red, 1 Gray) make Oomph 9 before any card is played. The Sentry Drone's Oomph 8 was met on arrival with nothing played. Feels like a walkover on this floor; the stairwell asked nothing of us." `[agent]`
   Is a stairwell meant to be clearable with no card played?

3. **Log line 697, turn 19.** "Floor 3: held Good Stuff (3 Power Gloves, 3 Springy Boots) gives Oomph 9 Scramble 9 with nothing played. Gravity Room (Oomph 8 and Scramble 8, Heavy) is met on entry; Heavy never bites because we play no card. We are choosing rooms by what the passives already cover, not reacting to anything." `[agent]`
   Heavy, Lockstep and Cap all tax playing cards. A pair that holds its stats pays none of them.

4. **Log line 850, turn 23.** "Level Ups have gone dead. Both reward pools now show only cards we have passed on several times (Covering Fire, Catch Your Breath, One Man's Junk, Break Through, Brute Recycle). We skipped four Level Ups this turn. Good Stuff is the only reward we still want." `[agent]`
   From here to the end I took no Level Up. That is about 20 turns where the most common reward was worth nothing.

5. **Log line 1019, turn 28.** "Floor 5 turn 1 was the first turn that felt like the game: fresh hands, no held Good Stuff yet, Ambush into Oomph 15 and Scramble 15 under Heavy. It Pays To Be Reckless turned Heavy into +8/+8 and Pivot made Riot Shield free. Had to read every card to get there. Reward was two more dead Level Ups." `[agent]`
   The good turns in this run all came right after an Ascend, before the held Good Stuff came back to hand.

6. **Log line 1064, turn 30.** "Monster 5-4 prints 'Oomph 18 and Scramble 18: Good Stuff and Bad Stuff' above 'Scramble 12: Both Level Up' in one challenge. By the rulebook ('of the thresholds met in that challenge, the one printed furthest down the card') the 18/18 line can never resolve, since meeting it also meets Scramble 12 below it. Is the order on this card intended?" `[agent]`
   Checked against the rulebook only. The engine did what the rulebook says.

7. **Log line 1096, turn 31.** "Floor 5, The Authorities: cannot reach Oomph 15. Choosing to Flee on purpose rather than clear on Scramble 15 alone, because that line gives Red Bad Stuff and removes the room's 2 Good Stuff each. Using the Flee turn to dump Heavy Pockets and Duct Tape so both hands redraw; keeping total Scramble at 14, one under the threshold, so the room stays." `[agent]`
   The first Flee of the run was a choice, not a failure. I held the pool below a threshold I could meet. Is that intended play?

8. **Log line 1161, turn 33.** "The Authorities, third try: Tag Team drew Fast Follow and Duct Tape. Best I can make is Oomph 16 Scramble 14, one Scramble short of the 2 Good Stuff line, because every payment has to come out of a held Glove or Boots. Two Flees here cost 8 exhausted cards and bought nothing. Taking the Oomph 15 line (Red Levels Up, Gray gets Bad Stuff) to stop the bleeding." `[agent]`
   Held Good Stuff jams the hand. With four of five cards held for their passive, there is nothing to pay with and nothing new drawn.

9. **Log line 1190, turn 34.** "Gray played System Feedback (Bad Stuff, 'Play: ... Scrap this card'), then Red played Tag Team ('If Gray already played a card this turn, both players draw 1 card'). No one drew. Gray did play a card this turn; it just left the play zone when it scrapped itself. Expected both to draw 1. Does a card that scraps itself on Play count as played?" `[agent]`
   The log prints "System Feedback is Scrapped" and no "Gray plays System Feedback" line. The rulebook does not say a played card must stay in play to count. A possible engine mismatch.

10. **Log line 1215, turn 35.** "Comrade Black asks Oomph 25 and Scramble 16 under Heavy. Best this turn is about Oomph 19 to 24, Scramble 12. The only route I can see to 25 is It Pays To Be Reckless under Heavy (+2/+2 per Red card played), and it is in Red's discard behind a 2 card deck. Plan: Flee here each turn and cycle. A Flee here is Exhaust 1 plus Bad Stuff, so stamina stays level if the Exhaust takes last turn's Bad Stuff; Electric Surge Suit's start of turn Exhaust does that for Red." `[agent]`
   A Flee whose cost cancels itself is not a cost. It let me wait four turns for one card.

11. **Log line 1297, turn 38.** "Comrade Black, fourth turn here. Held: Oomph 15, Scramble 9. Kung Fu and Fast Follow would make Oomph 23; Scramble has no source but It Pays To Be Reckless. Electric Surge Suit plus the Flee Exhaust take one real Red card a turn, so Red's pool is now exactly what one winning turn needs. Next turn is a 1 in 3 draw for the card." `[agent]`

12. **Log line 1330, turn 39.** "Drew It Pays To Be Reckless on the 1 in 3. Kung Fu, then It Pays (Electric Surge Suit's start of turn Exhaust counted toward it, which I had not expected: +6/+6 on play, not +4/+4), then one Power Glove for the fourth Exhaust. Oomph 28 Scramble 17 against 25 and 16, with Red down to 3 live cards. Five turns at this stairwell, four Flees in a row, for one turn that was a puzzle solved rather than a fight." `[agent]`
   The card says "every card you exhaust this turn", and Start of Turn is this turn, so the count is right by the text. I had read it as "from now on".

13. **Log line 1365, turn 40.** "The Roof: Oomph 30 and Scramble 30, Flee is Exhaust 5 each, Relentless. Opening hands hold one Power Glove and two Bad Stuff out of ten cards; the Gloves and Boots that carried floors 1 to 4 are shuffled into 28 and 20 card decks. Best single turn this run was 28 and 17. Gray has 20 cards, so four Flees end the run. This reads as a wall, not a fight. Plan: draw without spending the good cards, and Exhaust the junk on each Flee." `[agent]`

14. **Log line 1423, turn 41.** "Roof turn 2: ran Gray's whole deck through I Know Kung Fu (a card for every Scramble card played). Scramble 18 with 26 to 32 in reach. Oomph tops out at 28 even if every remaining payment lines up, so stopped and kept Riot Shield, Pivot and Duct Tape for next turn. Scramble 30 is makeable by this deck; Oomph 30 is not, with one Power Glove of four in hand." `[agent]`
   In hindsight this was the best chance and I may have stopped too soon. Stopping kept three cards, and the Flee then took five. A Flee that costs Exhaust 5 punishes saving anything.

15. **Log line 1516, turn 43.** "Roof turn 4: nothing left to try. Red holds Oomph 13 in cards, Gray 7 live cards. Ending the turn; the next Flee takes Gray to 2 cards and the one after ends the run." `[agent]`

## What the run showed

- **Two games, back to back.** Thirty turns with no Flee, then twelve Flees in fourteen turns. Nothing in the first thirty turns taught what the last fourteen asked.
- **Held Good Stuff is the whole power curve.** Power Glove and Springy Boots give +3 for sitting in hand. By Floor 3 the pair cleared rooms on arrival. The same cards then filled the hands, so nothing was drawn and nothing could pay.
- **Ascend undoes it.** Each Ascend shuffles the held cards back into a deck that has grown to 20 or 28 cards. The turn after an Ascend is the hardest and best turn of the floor. The Roof is always that turn, at the highest threshold of the run.
- **Flee did not work as pressure.** Where it was cheap it was a waiting move. Where it was dear, on the Roof, there was nothing left to do about it.
- **Flee came in strings.** Nine of twelve Flees followed a Flee in the same room. Relentless and stairwells put the same room back, and the hand that failed is mostly the hand that returns.
- **Level Up stopped being a reward on Floor 3.** The pools held only cards already declined.
- **Deck size did not feel like stamina until the Roof.** Red ended Floor 5 at 3 live cards and was back at 28 a moment later.

## The CLI as a playtest tool

Friction, worst first:

1. **Chained commands carry on after a refusal.** A refused `card` followed by `end` resolved the room. A refusal should stop the line, or exit non-zero so a shell `&&` does.
2. **Names match by prefix only.** `Kung` does not find I Know Kung Fu. A unique substring would be safer.
3. **No way to see an Exhaust pile**, except through a card that moves cards out of it. Hit 'n Run and Stitch-Em-Ups need it to plan.
4. **`pile` prints no header.** Two piles asked for in one line run together. I miscounted Red's Power Gloves this way.
5. **Level Up and Good Stuff reveals print names only.** Each face needs its own `card` call.
6. **A Bad Stuff card played for its Scrap prints no "plays" line.** See note 9. Hard to tell from the log what counted as played.
7. **Exhaust N asks one card at a time.** Exhaust 5 for two characters is ten commands.
8. **"live" leaves out the play zone**, so the number dips mid-turn and comes back at cleanup.
9. Outcome order across challenges looked arbitrary (a Scrap offered before the Good Stuff that might be scrapped).

What it got right: the board print after every command is complete and readable. `undo` worked cleanly. `note` lands in the log at the right place. The Exhaust prompt lists hand, discard and deck count in one line. `replay` reproduces the whole run from the file.

## Candidate issues

**Possible engine mismatch**
- Tag Team did not draw after Gray played a self-scrapping Bad Stuff card (System Feedback) the same turn. Note 9. Either the engine should count it, or the rulebook should say a card that scraps itself on Play was not "played".

**Rulebook and card questions**
- Monster 5-4: the Oomph 18 and Scramble 18 line sits above Scramble 12 in one challenge, so it can never resolve. Note 6.
- It Pays To Be Reckless counts Exhausts from before it was played, including Start of Turn. Correct by the text, but worth a word on the card. Note 12.
- Is holding the pool under a met threshold on purpose, to Flee, intended? Note 7.

**Shape**
- Held Good Stuff makes Floors 1 to 4 a walkover and then jams hands. Notes 2, 3, 8.
- Flee from Comrade Black is free when the Exhaust takes the Bad Stuff it gives. Note 10.
- The Roof asks 30 and 30 on the turn after a full reshuffle, with Flee at Exhaust 5. This run's best turn ever was 28 and 17. Notes 13, 14.
- Level Up pools go dead by Floor 3. Note 4.

**Card observations**
- Power Glove and Springy Boots: strongest cards in the run, and never played except as a last resort.
- I Know Kung Fu with cost 0 Scramble Good Stuff draws Gray's whole deck.
- Electric Surge Suit's Start of Turn Exhaust was mostly an upside: it removed Bad Stuff and fed It Pays To Be Reckless.
- Crowbar, Reckless Swing, Bull Rush and Fast Follow ended the run in hand, unplayed and unpayable.

## Appendix: the log

Verbatim output of `bin/nvu replay runs/770003.json` (saved here as `baseline-770003.json`).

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
  18. Red pays with Charge, Charge, discarding them.
  19. Red plays Charge.
  20. Red plays Overdrive.
  21. Overdrive triggers: Red Exhausts Charge.
  22. Gray pays with Pick The Lock, Peek Around Corner, discarding them.
  23. Gray plays Pick The Lock.
  24. Gray pays with Duck Under, discarding it.
  25. Gray plays Duck Under.
  26. Play phase ends.
  27. Outcome phase starts.
  28. Scramble 5 met — Gray Levels Up.
  29. Oomph 5 met — Red Levels Up.
  30. Security Turnstile is Cleared.
  31. Security Turnstile triggers: Gray Levels Up and reveals Synergy Link, Quick Vault, Pivot.
  32. Gray takes Synergy Link for their Level Up.
  33. Peek Around Corner is Scrapped.
  34. Security Turnstile triggers: Red Levels Up and reveals Momentum Shift, Brute Recycle, Break Through.
  35. Red takes Momentum Shift for their Level Up.
  36. Charge is Scrapped.
  37. Outcome phase ends.
  38. Cleanup phase starts.
  39. Red discards Charge from their play zone.
  40. Red discards Overdrive from their play zone.
  41. Gray discards Pick The Lock from their play zone.
  42. Gray discards Duck Under from their play zone.
  43. Cleanup phase ends.
  44. — end of turn 1 —
  45. Turn Start phase starts.
  46. Revealed: Gross Thing, Tunnel of Rubble, Regular Room...OF DOOM.
  47. You are in: Tunnel of Rubble.
  48. To the bottom of the Floor deck: Gross Thing, Regular Room...OF DOOM.
  49. Red draws Lean In.
  50. Red draws Shove.
  51. Red draws Shove.
  52. Red draws Shove.
  53. Gray draws Duck Under.
  54. Gray draws Work The Angles.
  55. Gray draws Pick The Lock.
  56. Gray draws Peek Around Corner.
  57. Gray draws Duck Under.
  58. Turn Start phase ends.
  59. Play phase starts.
  60. Red pays with Shove, discarding it.
  61. Red plays Shove.
  62. Red pays with Lean In, discarding it.
  63. Red plays Shove.
  64. Gray pays with Peek Around Corner, Work The Angles, discarding them.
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
  94. Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
  95. Gray draws Peek Around Corner.
  96. Turn Start phase ends.
  97. Play phase starts.
  98. Gray pays with Peek Around Corner, Duck Under, discarding them.
  99. Gray plays Pick The Lock.
 100. Red pays with Shove, discarding it.
 101. Red plays Momentum Shift.
 102. Momentum Shift triggers: Red draws Charge.
 103. Momentum Shift triggers: Red draws Overdrive.
 104. Momentum Shift triggers: Red Exhausts Charge.
 105. Play phase ends.
 106. Outcome phase starts.
 107. Oomph 4 and Scramble 4 met — Both players Level Up.
 108. Ventilation Shaft is Cleared.
 109. Ventilation Shaft triggers: Gray Levels Up and reveals I Know Kung Fu, Hack the Doors, In Step.
 110. Ventilation Shaft triggers: Red Levels Up and reveals Break Through, Reckless Swing, Brute Recycle.
 111. Gray takes I Know Kung Fu for their Level Up.
 112. Peek Around Corner is Scrapped.
 113. Red takes Reckless Swing for their Level Up.
 114. Shove is Scrapped.
 115. Outcome phase ends.
 116. Cleanup phase starts.
 117. Red discards Momentum Shift from their play zone.
 118. Gray discards Pick The Lock from their play zone.
 119. Cleanup phase ends.
 120. — end of turn 3 —
 121. Turn Start phase starts.
 122. Revealed: Gross Thing, Regular Room...OF DOOM, Puzzle Room.
 123. You are in: Regular Room...OF DOOM.
 124. To the bottom of the Floor deck: Puzzle Room, Gross Thing.
 125. Red draws Momentum Shift.
 126. Red draws Shove.
 127. Gray draws Duck Under.
 128. Gray draws Synergy Link.
 129. Gray draws Duck Under.
 130. Turn Start phase ends.
 131. Play phase starts.
 132. Red pays with Shove, discarding it.
 133. Red plays Momentum Shift.
 134. Momentum Shift triggers: Red draws Shove.
 135. Momentum Shift triggers: Red draws Charge.
 136. Momentum Shift triggers: Red Exhausts Charge.
 137. Gray pays with Duck Under, discarding it.
 138. Gray plays Synergy Link.
 139. Synergy Link triggers: Gray draws Hit 'n Run.
 140. Synergy Link triggers: Gray draws Pick The Lock.
 141. Gray pays with Duck Under, discarding it.
 142. Gray plays Duck Under.
 143. Play phase ends.
 144. Outcome phase starts.
 145. Oomph 4 and Scramble 4 met — Both players Level Up.
 146. Regular Room...OF DOOM is Cleared.
 147. Regular Room...OF DOOM triggers: Red Levels Up and reveals Fast Follow, Rhythm & Bruise, Bull Rush.
 148. Regular Room...OF DOOM triggers: Gray Levels Up and reveals Pack Mule, Hit 'n Run, Covering Fire.
 149. Red takes Fast Follow for their Level Up.
 150. Shove is Scrapped.
 151. Gray takes Hit 'n Run for their Level Up.
 152. Duck Under is Scrapped.
 153. Outcome phase ends.
 154. Cleanup phase starts.
 155. Red discards Momentum Shift from their play zone.
 156. Gray discards Synergy Link from their play zone.
 157. Gray discards Duck Under from their play zone.
 158. Cleanup phase ends.
 159. — end of turn 4 —
 160. Turn Start phase starts.
 161. Revealed: The Sentry Drone, Puzzle Room, Gross Thing.
 162. You are in: Gross Thing.
 163. To the bottom of the Floor deck: Puzzle Room, The Sentry Drone.
 164. Red's deck is empty — the discard pile shuffles in to make a new one (6 cards).
 165. Red draws Reckless Swing.
 166. Red draws Shove.
 167. Gray draws Pick The Lock.
 168. Gray draws Pick The Lock.
 169. Turn Start phase ends.
 170. Play phase starts.
 171. Gray pays with Pick The Lock, discarding it.
 172. Gray plays Hit 'n Run.
 173. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 174. Gray plays Pick The Lock.
 175. Red plays Overdrive.
 176. Overdrive triggers: Red Exhausts Fast Follow.
 177. Play phase ends.
 178. Outcome phase starts.
 179. Oomph 5 met — Red gets Good Stuff.
 180. Scramble 5 met — Gray Levels Up.
 181. Gross Thing is Cleared.
 182. Gross Thing triggers: Red reveals Good Stuff: Riot Shield, Power Glove, Duct Tape & Wire.
 183. Red gets Power Glove.
 184. Red takes Power Glove into hand.
 185. Gross Thing triggers: Gray Levels Up and reveals Catch Your Breath, In Step, Quick Vault.
 186. Gray takes Quick Vault for their Level Up.
 187. Duck Under is Scrapped.
 188. Outcome phase ends.
 189. Cleanup phase starts.
 190. Red discards Overdrive from their play zone.
 191. Gray discards Hit 'n Run from their play zone.
 192. Gray discards Pick The Lock from their play zone.
 193. Cleanup phase ends.
 194. — end of turn 5 —
 195. Turn Start phase starts.
 196. Revealed: Puzzle Room, The Sentry Drone.
 197. You are in: Puzzle Room.
 198. To the bottom of the Floor deck: The Sentry Drone.
 199. Gray's deck is empty — the discard pile shuffles in to make a new one (12 cards).
 200. Gray draws Hit 'n Run.
 201. Gray draws Pick The Lock.
 202. Gray draws Pick The Lock.
 203. Gray draws Pick The Lock.
 204. Gray draws I Know Kung Fu.
 205. Turn Start phase ends.
 206. Play phase starts.
 207. NOTE — Typed 'card Gray Kung' (not a prefix of I Know Kung Fu), it was refused, and my chained 'end' then fled the room by accident. Used undo to back out the unintended end; a mistyped move, not a regretted one.
 208. Gray pays with Pick The Lock, discarding it.
 209. Gray plays I Know Kung Fu.
 210. Play phase ends.
 211. Outcome phase starts.
 212. Oomph 8 met — Both players get Good Stuff.
 213. Puzzle Room is Cleared.
 214. Puzzle Room triggers: Gray reveals Good Stuff: Crowbar, Power Glove, A Pair Of Stitch-Em-Ups.
 215. Puzzle Room triggers: Red reveals Good Stuff: Salvaged Blueprint, Salvaged Blueprint, Power Glove.
 216. Gray gets Power Glove.
 217. Gray takes Power Glove into hand.
 218. Red gets Power Glove.
 219. Red takes Power Glove into hand.
 220. Outcome phase ends.
 221. Cleanup phase starts.
 222. Gray discards I Know Kung Fu from their play zone.
 223. Cleanup phase ends.
 224. — end of turn 6 —
 225. Turn Start phase starts.
 226. You are in: The Sentry Drone.
 227. Gray draws Duck Under.
 228. Turn Start phase ends.
 229. Play phase starts.
 230. NOTE — Three Power Gloves held between us (2 Red, 1 Gray) make Oomph 9 before any card is played. The Sentry Drone's Oomph 8 was met on arrival with nothing played. Feels like a walkover on this floor; the stairwell asked nothing of us.
 231. Play phase ends.
 232. Outcome phase starts.
 233. Oomph 8 met — Ascend, and both players Level Up.
 234. The Sentry Drone is Cleared.
 235. The Sentry Drone triggers: Gray Levels Up and reveals Hack the Doors, Synergy Link, One Man's Junk.
 236. The Sentry Drone triggers: Red Levels Up and reveals Second Wind, It Pays To Be Reckless, Second Wind.
 237. Gray takes Synergy Link for their Level Up.
 238. Duck Under is Scrapped.
 239. Red takes It Pays To Be Reckless for their Level Up.
 240. Shove is Scrapped.
 241. Outcome phase ends.
 242. Cleanup phase starts.
 243. Cleanup phase ends.
 244. — end of turn 7 —
 245. Floor 1 is clear.
 246. Red shuffles 11 cards back in.
 247. Gray shuffles 7 cards back in.
 248. Floor 2 is built: 7 rooms.
 249. Turn Start phase starts.
 250. Revealed: Room 1-3, Maintenance, Gears & Glitch.
 251. You are in: Maintenance.
 252. To the bottom of the Floor deck: Room 1-3, Gears & Glitch.
 253. Red draws Momentum Shift.
 254. Red draws Momentum Shift.
 255. Red draws Power Glove.
 256. Red draws Fast Follow.
 257. Red draws Charge.
 258. Gray draws Pick The Lock.
 259. Gray draws Synergy Link.
 260. Gray draws Hit 'n Run.
 261. Gray draws Pick The Lock.
 262. Gray draws Quick Vault.
 263. Turn Start phase ends.
 264. Play phase starts.
 265. Red pays with Charge, discarding it.
 266. Red plays Momentum Shift.
 267. Momentum Shift triggers: Red draws Reckless Swing.
 268. Momentum Shift triggers: Red draws Overdrive.
 269. Momentum Shift triggers: Red Exhausts Overdrive.
 270. Gray pays with Hit 'n Run, discarding it.
 271. Gray plays Synergy Link.
 272. Synergy Link triggers: Gray draws Pick The Lock.
 273. Synergy Link triggers: Gray draws Hit 'n Run.
 274. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 275. Gray plays Pick The Lock.
 276. Play phase ends.
 277. Outcome phase starts.
 278. Oomph 7 met — Red Levels Up twice.
 279. Scramble 7 met — Gray Levels Up twice.
 280. Maintenance is Cleared.
 281. Maintenance triggers: Gray Levels Up and reveals Sharing Is Caring, Pivot, I'll Take That.
 282. Gray takes Pivot for their Level Up.
 283. Pick The Lock is Scrapped.
 284. Maintenance triggers: Gray Levels Up and reveals Catch Your Breath, One Man's Junk, Quick Vault.
 285. Gray takes Quick Vault for their Level Up.
 286. Pick The Lock is Scrapped.
 287. Maintenance triggers: Red Levels Up and reveals Fast Follow, Bull Rush, Junk Launcher.
 288. Red takes Bull Rush for their Level Up.
 289. Charge is Scrapped.
 290. Maintenance triggers: Red Levels Up and reveals Set 'Em Up, Zen Mode, Cross Punch.
 291. Red takes Cross Punch for their Level Up.
 292. Outcome phase ends.
 293. Cleanup phase starts.
 294. Red discards Momentum Shift from their play zone.
 295. Gray discards Synergy Link from their play zone.
 296. Gray discards Pick The Lock from their play zone.
 297. Cleanup phase ends.
 298. — end of turn 8 —
 299. Turn Start phase starts.
 300. Revealed: Overgrown Hydroponics Bay, Dark Room, Regular Monster 2.
 301. You are in: Regular Monster 2.
 302. To the bottom of the Floor deck: Overgrown Hydroponics Bay, Dark Room.
 303. Red draws Overdrive.
 304. Gray draws I Know Kung Fu.
 305. Gray draws Pick The Lock.
 306. Gray draws Duck Under.
 307. Turn Start phase ends.
 308. Play phase starts.
 309. Gray plays Quick Vault.
 310. Quick Vault triggers: Gray draws Synergy Link.
 311. Quick Vault triggers: Gray draws Pick The Lock.
 312. Gray pays with Duck Under, discarding it.
 313. Gray plays I Know Kung Fu.
 314. Red plays Fast Follow.
 315. Gray pays with Pick The Lock, discarding it.
 316. Gray plays Synergy Link.
 317. Synergy Link triggers: Gray draws Power Glove.
 318. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (7 cards).
 319. Synergy Link triggers: Gray draws Duck Under.
 320. I Know Kung Fu triggers: Gray draws Quick Vault.
 321. Gray plays Quick Vault.
 322. Quick Vault triggers: Gray draws Synergy Link.
 323. Quick Vault triggers: Gray draws Pick The Lock.
 324. Gray pays with Duck Under, discarding it.
 325. Gray plays Synergy Link.
 326. Synergy Link triggers: Gray draws Hit 'n Run.
 327. Synergy Link triggers: Gray draws Pick The Lock.
 328. I Know Kung Fu triggers: Gray draws Pivot.
 329. Gray pays with Pick The Lock, discarding it.
 330. Gray plays Hit 'n Run.
 331. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (2 cards).
 332. I Know Kung Fu triggers: Gray draws Pick The Lock.
 333. Play phase ends.
 334. Outcome phase starts.
 335. Oomph 8 and Scramble 8 met — Both players Level Up.
 336. Regular Monster 2 is Cleared.
 337. Regular Monster 2 triggers: Gray Levels Up and reveals Pivot, Covering Fire, I'll Take That.
 338. Regular Monster 2 triggers: Red Levels Up and reveals Tag Team, Reckless Swing, Heavy Pockets.
 339. Gray takes Pivot for their Level Up.
 340. Pick The Lock is Scrapped.
 341. Red takes Heavy Pockets for their Level Up.
 342. Outcome phase ends.
 343. Cleanup phase starts.
 344. Red discards Fast Follow from their play zone.
 345. Gray discards Quick Vault from their play zone.
 346. Gray discards I Know Kung Fu from their play zone.
 347. Gray discards Synergy Link from their play zone.
 348. Gray discards Quick Vault from their play zone.
 349. Gray discards Synergy Link from their play zone.
 350. Gray discards Hit 'n Run from their play zone.
 351. Cleanup phase ends.
 352. — end of turn 9 —
 353. Turn Start phase starts.
 354. Revealed: Automated Defense Turret, Room 1-3, Gears & Glitch.
 355. You are in: Room 1-3.
 356. To the bottom of the Floor deck: Automated Defense Turret, Gears & Glitch.
 357. Turn Start phase ends.
 358. Play phase starts.
 359. Red pays with Overdrive, discarding it.
 360. Red plays Momentum Shift.
 361. Momentum Shift triggers: Red draws It Pays To Be Reckless.
 362. Momentum Shift triggers: Red draws Power Glove.
 363. Momentum Shift triggers: Red Exhausts Reckless Swing.
 364. Red plays It Pays To Be Reckless.
 365. It Pays To Be Reckless triggers: Red Exhausts Charge.
 366. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 367. Gray plays Pivot.
 368. Play phase ends.
 369. Outcome phase starts.
 370. Oomph 4 and Scramble 7 met — Both players Level Up.
 371. Room 1-3 is Cleared.
 372. Room 1-3 triggers: Gray Levels Up and reveals In Step, Hack the Doors, Pack Mule.
 373. Room 1-3 triggers: Red Levels Up and reveals Heavy Pockets, Cross Punch, Reckless Swing.
 374. Gray takes Hack the Doors for their Level Up.
 375. Pick The Lock is Scrapped.
 376. Red takes Heavy Pockets for their Level Up.
 377. Overdrive is Scrapped.
 378. Outcome phase ends.
 379. Cleanup phase starts.
 380. Red discards Momentum Shift from their play zone.
 381. Red discards It Pays To Be Reckless from their play zone.
 382. Gray discards Pivot from their play zone.
 383. Cleanup phase ends.
 384. — end of turn 10 —
 385. Turn Start phase starts.
 386. Revealed: Overgrown Hydroponics Bay, Dark Room, Automated Defense Turret.
 387. You are in: Automated Defense Turret.
 388. To the bottom of the Floor deck: Overgrown Hydroponics Bay, Dark Room.
 389. Red draws Overdrive.
 390. Red draws Charge.
 391. Red draws Shove.
 392. Gray draws Duck Under.
 393. Gray's deck is empty — the discard pile shuffles in to make a new one (10 cards).
 394. Gray draws Pivot.
 395. Gray draws Quick Vault.
 396. Turn Start phase ends.
 397. Play phase starts.
 398. Gray plays Quick Vault.
 399. Quick Vault triggers: Gray draws Quick Vault.
 400. Quick Vault triggers: Gray draws Hack the Doors.
 401. Gray plays Quick Vault.
 402. Quick Vault triggers: Gray draws Pick The Lock.
 403. Quick Vault triggers: Gray draws Hit 'n Run.
 404. Gray pays with Duck Under, discarding it.
 405. Gray plays Hack the Doors.
 406. Hack the Doors triggers: A look at the Good Stuff pool: Pocket Dynamo, Pocket Dynamo, Electric Surge Suit.
 407. Gray pays with Pick The Lock, Hit 'n Run, discarding them.
 408. Gray plays Pivot.
 409. Gray pays with Power Glove, discarding it.
 410. Gray plays Hit 'n Run.
 411. Play phase ends.
 412. Outcome phase starts.
 413. Scramble 8 met — Both players get Good Stuff.
 414. Oomph 10 met — Both players may Scrap a card from their hand or discard pile.
 415. Automated Defense Turret is Cleared.
 416. Duck Under is Scrapped.
 417. Charge is Scrapped.
 418. Automated Defense Turret triggers: Red reveals Good Stuff: Electric Surge Suit, Pocket Dynamo, Pocket Dynamo.
 419. Automated Defense Turret triggers: Gray reveals Good Stuff: Springy Boots, Scrap Magnet, Power Glove.
 420. Red gets Electric Surge Suit.
 421. Red takes Electric Surge Suit into hand.
 422. Gray gets Springy Boots.
 423. Gray takes Springy Boots into hand.
 424. Outcome phase ends.
 425. Cleanup phase starts.
 426. Gray discards Quick Vault from their play zone.
 427. Gray discards Quick Vault from their play zone.
 428. Gray discards Hack the Doors from their play zone.
 429. Gray discards Pivot from their play zone.
 430. Gray discards Hit 'n Run from their play zone.
 431. Cleanup phase ends.
 432. — end of turn 11 —
 433. Turn Start phase starts.
 434. Electric Surge Suit triggers: Red Exhausts Shove.
 435. Revealed: Gears & Glitch, Overgrown Hydroponics Bay, Dark Room.
 436. You are in: Overgrown Hydroponics Bay.
 437. To the bottom of the Floor deck: Dark Room, Gears & Glitch.
 438. Red's deck is empty — the discard pile shuffles in to make a new one (8 cards).
 439. Red draws Cross Punch.
 440. Gray draws Pivot.
 441. Gray draws I Know Kung Fu.
 442. Gray draws Synergy Link.
 443. Gray draws Synergy Link.
 444. Turn Start phase ends.
 445. Play phase starts.
 446. Gray pays with I Know Kung Fu, discarding it.
 447. Gray plays Synergy Link.
 448. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
 449. Synergy Link triggers: Gray draws Pivot.
 450. Gray pays with Pivot, discarding it.
 451. Gray plays Synergy Link.
 452. Synergy Link triggers: Gray draws Pick The Lock.
 453. Play phase ends.
 454. Outcome phase starts.
 455. Scramble 11 met — Both players get Good Stuff.
 456. Overgrown Hydroponics Bay is Cleared.
 457. Overgrown Hydroponics Bay triggers: Gray reveals Good Stuff: High-Frequency Scanner, Scrap Magnet, Duct Tape & Wire.
 458. Overgrown Hydroponics Bay triggers: Red reveals Good Stuff: High-Frequency Scanner, A Pair Of Stitch-Em-Ups, Crowbar.
 459. Gray gets Duct Tape & Wire.
 460. Gray takes Duct Tape & Wire into hand.
 461. Red gets A Pair Of Stitch-Em-Ups.
 462. Red takes A Pair Of Stitch-Em-Ups into hand.
 463. Outcome phase ends.
 464. Cleanup phase starts.
 465. Gray discards Synergy Link from their play zone.
 466. Gray discards Synergy Link from their play zone.
 467. Cleanup phase ends.
 468. — end of turn 12 —
 469. Turn Start phase starts.
 470. Electric Surge Suit triggers: Red Exhausts Overdrive.
 471. Revealed: Dark Room, Gears & Glitch.
 472. You are in: Dark Room.
 473. To the bottom of the Floor deck: Gears & Glitch.
 474. Turn Start phase ends.
 475. Play phase starts.
 476. Gray pays with Pick The Lock, discarding it.
 477. Gray plays Duct Tape & Wire.
 478. Red plays A Pair Of Stitch-Em-Ups.
 479. A Pair Of Stitch-Em-Ups triggers: Reckless Swing goes to Red's discard.
 480. A Pair Of Stitch-Em-Ups triggers: Overdrive goes to Red's discard.
 481. Play phase ends.
 482. Outcome phase starts.
 483. Scramble 8 met — Gray Levels Up.
 484. Dark Room is Cleared.
 485. Dark Room triggers: Gray Levels Up and reveals Covering Fire, Catch Your Breath, In Step.
 486. Gray declines to take a Level Up card.
 487. Outcome phase ends.
 488. Cleanup phase starts.
 489. Red discards A Pair Of Stitch-Em-Ups from their play zone.
 490. Gray discards Duct Tape & Wire from their play zone.
 491. Cleanup phase ends.
 492. — end of turn 13 —
 493. Turn Start phase starts.
 494. Electric Surge Suit triggers: Red Exhausts Overdrive.
 495. You are in: Gears & Glitch.
 496. Red draws It Pays To Be Reckless.
 497. Gray draws Quick Vault.
 498. Gray draws Power Glove.
 499. Gray draws Hack the Doors.
 500. Turn Start phase ends.
 501. Play phase starts.
 502. Gray pays with Pivot, discarding it.
 503. Gray plays Hack the Doors.
 504. Hack the Doors triggers: A look at the Gray reward pool: One Man's Junk, Hack the Doors, I'll Take That.
 505. Hack the Doors triggers: Gray moves I'll Take That, One Man's Junk to the bottom of the Gray reward pool.
 506. Play phase ends.
 507. Outcome phase starts.
 508. Oomph 12 met — Ascend, and both players Level Up.
 509. Oomph 7 and Scramble 7 met — Ascend; one player Levels Up, and the other may Scrap a card from their hand or discard pile.
 510. Gears & Glitch is Cleared.
 511. Gears & Glitch triggers: Gray Levels Up and reveals Hack the Doors, Sharing Is Caring, One Man's Junk.
 512. Gray takes Hack the Doors for their Level Up.
 513. Pick The Lock is Scrapped.
 514. Gears & Glitch triggers: Gray Levels Up and reveals Catch Your Breath, I'll Take That, Covering Fire.
 515. Gears & Glitch triggers: Red Levels Up and reveals Junk Launcher, Rhythm & Bruise, Fast Follow.
 516. Gray declines to take a Level Up card.
 517. Red takes Fast Follow for their Level Up.
 518. Outcome phase ends.
 519. Cleanup phase starts.
 520. Gray discards Hack the Doors from their play zone.
 521. Cleanup phase ends.
 522. — end of turn 14 —
 523. Floor 2 is clear.
 524. Red shuffles 12 cards back in.
 525. Gray shuffles 10 cards back in.
 526. Floor 3 is built: 7 rooms.
 527. Turn Start phase starts.
 528. Revealed: Gravity...Room, Crumbling Armory, Scrap Pile.
 529. You are in: Crumbling Armory.
 530. To the bottom of the Floor deck: Scrap Pile, Gravity...Room.
 531. Red draws Overdrive.
 532. Red draws Reckless Swing.
 533. Red draws Cross Punch.
 534. Red draws Heavy Pockets.
 535. Red draws A Pair Of Stitch-Em-Ups.
 536. Gray draws Power Glove.
 537. Gray draws Quick Vault.
 538. Gray draws Synergy Link.
 539. Gray draws Pivot.
 540. Gray draws Hit 'n Run.
 541. Turn Start phase ends.
 542. Play phase starts.
 543. Gray plays Quick Vault.
 544. Quick Vault triggers: Gray draws Springy Boots.
 545. Quick Vault triggers: Gray draws Pivot.
 546. Red plays Overdrive.
 547. Overdrive triggers: Red Exhausts Electric Surge Suit.
 548. Gray pays with Hit 'n Run, discarding it.
 549. Gray plays Synergy Link.
 550. Synergy Link triggers: Gray draws Hit 'n Run.
 551. Synergy Link triggers: Gray draws Duct Tape & Wire.
 552. Gray pays with Pivot, Hit 'n Run, discarding them.
 553. Gray plays Pivot.
 554. Red plays Reckless Swing.
 555. Reckless Swing triggers: Red Exhausts Overdrive.
 556. Red plays A Pair Of Stitch-Em-Ups.
 557. A Pair Of Stitch-Em-Ups triggers: Electric Surge Suit goes to Red's discard.
 558. A Pair Of Stitch-Em-Ups triggers: Overdrive goes to Red's discard.
 559. Red pays with Cross Punch, discarding it.
 560. Red plays Heavy Pockets.
 561. Play phase ends.
 562. Outcome phase starts.
 563. Oomph 16 met — Both players get 2 Good Stuff.
 564. Scramble 8 met — Both players Level Up.
 565. Crumbling Armory is Cleared.
 566. Crumbling Armory triggers: Gray reveals Good Stuff: Duct Tape & Wire, Grav Harness, A Pair Of Stitch-Em-Ups.
 567. Crumbling Armory triggers: Red reveals Good Stuff: Emergency Breaker, Overcharged Battery, Emergency Breaker.
 568. Gray gets Duct Tape & Wire.
 569. Gray takes Duct Tape & Wire into hand.
 570. Red gets Emergency Breaker.
 571. Red takes Emergency Breaker into hand.
 572. Crumbling Armory triggers: Gray reveals Good Stuff: Cutting Torch, Springy Boots, Pocket Dynamo.
 573. Crumbling Armory triggers: Red reveals Good Stuff: Duct Tape & Wire, Springy Boots, Scrap Magnet.
 574. Gray gets Springy Boots.
 575. Gray takes Springy Boots into hand.
 576. Red gets Springy Boots.
 577. Red takes Springy Boots into hand.
 578. Crumbling Armory triggers: Red Levels Up and reveals Break Through, Brute Recycle, Set 'Em Up.
 579. Crumbling Armory triggers: Gray Levels Up and reveals Pack Mule, In Step, Covering Fire.
 580. Red declines to take a Level Up card.
 581. Gray takes Pack Mule for their Level Up.
 582. Outcome phase ends.
 583. Cleanup phase starts.
 584. Red discards Overdrive from their play zone.
 585. Red discards Reckless Swing from their play zone.
 586. Red discards A Pair Of Stitch-Em-Ups from their play zone.
 587. Red discards Heavy Pockets from their play zone.
 588. Gray discards Quick Vault from their play zone.
 589. Gray discards Synergy Link from their play zone.
 590. Gray discards Pivot from their play zone.
 591. Cleanup phase ends.
 592. — end of turn 15 —
 593. Turn Start phase starts.
 594. Revealed: The Iron Sentinel, Outrun The Laser, Slimy Bio-Hazard Containment.
 595. You are in: Outrun The Laser.
 596. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
 597. Red draws Shove.
 598. Red draws Bull Rush.
 599. Red draws Momentum Shift.
 600. Turn Start phase ends.
 601. Play phase starts.
 602. Gray pays with Duct Tape & Wire, discarding it.
 603. Gray plays Duct Tape & Wire.
 604. Red pays with Momentum Shift, discarding it.
 605. Red plays Emergency Breaker.
 606. Emergency Breaker triggers: Shove is Scrapped.
 607. Emergency Breaker triggers: Gray draws Hack the Doors.
 608. Play phase ends.
 609. Outcome phase starts.
 610. Scramble 14 met — Both players Level Up.
 611. Outrun The Laser is Cleared.
 612. Outrun The Laser triggers: Red Levels Up and reveals Tag Team, Brute Recycle, Break Through.
 613. Outrun The Laser triggers: Gray Levels Up and reveals Catch Your Breath, In Step, I'll Take That.
 614. Red takes Tag Team for their Level Up.
 615. Gray declines to take a Level Up card.
 616. Outcome phase ends.
 617. Cleanup phase starts.
 618. Red discards Emergency Breaker from their play zone.
 619. Gray discards Duct Tape & Wire from their play zone.
 620. Cleanup phase ends.
 621. — end of turn 16 —
 622. Turn Start phase starts.
 623. Revealed: Mercenaries, Scrap Pile, Gravity...Room.
 624. You are in: Mercenaries.
 625. To the bottom of the Floor deck: Scrap Pile, Gravity...Room.
 626. Red draws Momentum Shift.
 627. Red draws Charge.
 628. Red draws Power Glove.
 629. Gray draws Hack the Doors.
 630. Turn Start phase ends.
 631. Play phase starts.
 632. Gray pays with Hack the Doors, discarding it.
 633. Gray plays Hack the Doors.
 634. Hack the Doors triggers: A look at the Red deck: Power Glove, Heavy Pockets, It Pays To Be Reckless.
 635. Hack the Doors triggers: Gray moves Heavy Pockets, It Pays To Be Reckless to the bottom of the Red deck.
 636. Red pays with Charge, discarding it.
 637. Red plays Momentum Shift.
 638. Momentum Shift triggers: Red draws Power Glove.
 639. Momentum Shift triggers: Red draws Fast Follow.
 640. Momentum Shift triggers: Red Exhausts Bull Rush.
 641. Red plays Fast Follow.
 642. Play phase ends.
 643. Outcome phase starts.
 644. Oomph 15 met — Both players Level Up. Both players get Good Stuff.
 645. Mercenaries is Cleared.
 646. Mercenaries triggers: Red Levels Up and reveals Rhythm & Bruise, Bull Rush, Second Wind.
 647. Mercenaries triggers: Gray Levels Up and reveals One Man's Junk, One Man's Junk, Sharing Is Caring.
 648. Red declines to take a Level Up card.
 649. Gray declines to take a Level Up card.
 650. Mercenaries triggers: Red reveals Good Stuff: Riot Shield, Stim Pack, Overcharged Battery.
 651. Mercenaries triggers: Gray reveals Good Stuff: Springy Boots, Stim Pack, Springy Boots.
 652. Red gets Riot Shield.
 653. Red takes Riot Shield into hand.
 654. Gray gets Springy Boots.
 655. Gray takes Springy Boots into hand.
 656. Outcome phase ends.
 657. Cleanup phase starts.
 658. Red discards Momentum Shift from their play zone.
 659. Red discards Fast Follow from their play zone.
 660. Gray discards Hack the Doors from their play zone.
 661. Cleanup phase ends.
 662. — end of turn 17 —
 663. Turn Start phase starts.
 664. Revealed: The Iron Sentinel, Slimy Bio-Hazard Containment, Scrap Pile.
 665. You are in: Scrap Pile.
 666. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
 667. Red draws Fast Follow.
 668. Gray draws I Know Kung Fu.
 669. Turn Start phase ends.
 670. Play phase starts.
 671. Gray pays with Springy Boots, discarding it.
 672. Gray plays I Know Kung Fu.
 673. Red plays Fast Follow.
 674. Play phase ends.
 675. Outcome phase starts.
 676. Oomph 15 met — Both Players get Good Stuff.
 677. Scrap Pile is Cleared.
 678. Scrap Pile triggers: Gray reveals Good Stuff: Duct Tape & Wire, Riot Shield, Automated Salvage Kit.
 679. Scrap Pile triggers: Red reveals Good Stuff: Crowbar, Cutting Torch, Cutting Torch.
 680. Gray gets Riot Shield.
 681. Gray takes Riot Shield into hand.
 682. Red gets Crowbar.
 683. Red takes Crowbar into hand.
 684. Outcome phase ends.
 685. Cleanup phase starts.
 686. Red discards Fast Follow from their play zone.
 687. Gray discards I Know Kung Fu from their play zone.
 688. Cleanup phase ends.
 689. — end of turn 18 —
 690. Turn Start phase starts.
 691. Revealed: Gravity...Room, The Iron Sentinel, Slimy Bio-Hazard Containment.
 692. You are in: Gravity...Room.
 693. To the bottom of the Floor deck: Slimy Bio-Hazard Containment, The Iron Sentinel.
 694. Gray draws Quick Vault.
 695. Turn Start phase ends.
 696. Play phase starts.
 697. NOTE — Floor 3: held Good Stuff (3 Power Gloves, 3 Springy Boots) gives Oomph 9 Scramble 9 with nothing played. Gravity Room (Oomph 8 and Scramble 8, Heavy) is met on entry; Heavy never bites because we play no card. We are choosing rooms by what the passives already cover, not reacting to anything.
 698. Play phase ends.
 699. Outcome phase starts.
 700. Oomph 8 and Scramble 8 met — Both players Level Up.
 701. Gravity...Room is Cleared.
 702. Gravity...Room triggers: Red Levels Up and reveals Second Wind, Fast Follow, Junk Launcher.
 703. Gravity...Room triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, Catch Your Breath.
 704. Red takes Fast Follow for their Level Up.
 705. Overdrive is Scrapped.
 706. Gray declines to take a Level Up card.
 707. Outcome phase ends.
 708. Cleanup phase starts.
 709. Cleanup phase ends.
 710. — end of turn 19 —
 711. Turn Start phase starts.
 712. Revealed: Slimy Bio-Hazard Containment, The Iron Sentinel.
 713. You are in: The Iron Sentinel.
 714. To the bottom of the Floor deck: Slimy Bio-Hazard Containment.
 715. Turn Start phase ends.
 716. Play phase starts.
 717. Red plays Crowbar.
 718. Play phase ends.
 719. Outcome phase starts.
 720. Oomph 10 and Scramble 10 met — Ascend, and both players Level Up.
 721. The Iron Sentinel is Cleared.
 722. The Iron Sentinel triggers: Gray Levels Up and reveals In Step, Covering Fire, Catch Your Breath.
 723. The Iron Sentinel triggers: Red Levels Up and reveals Set 'Em Up, Zen Mode, Tag Team.
 724. Gray declines to take a Level Up card.
 725. Red takes Tag Team for their Level Up.
 726. Outcome phase ends.
 727. Cleanup phase starts.
 728. Red discards Crowbar from their play zone.
 729. Cleanup phase ends.
 730. — end of turn 20 —
 731. Floor 3 is clear.
 732. Red shuffles 21 cards back in.
 733. Gray shuffles 18 cards back in.
 734. Floor 4 is built: 7 rooms.
 735. Turn Start phase starts.
 736. Revealed: Regular Monster 4, Vacuum Chamber, Communist Botox Lab.
 737. You are in: Regular Monster 4.
 738. To the bottom of the Floor deck: Vacuum Chamber, Communist Botox Lab.
 739. Red draws Fast Follow.
 740. Red draws Momentum Shift.
 741. Red draws Charge.
 742. Red draws Cross Punch.
 743. Red draws Emergency Breaker.
 744. Gray draws Hit 'n Run.
 745. Gray draws Duct Tape & Wire.
 746. Gray draws Quick Vault.
 747. Gray draws Hack the Doors.
 748. Gray draws Pivot.
 749. Turn Start phase ends.
 750. Play phase starts.
 751. Gray plays Quick Vault.
 752. Quick Vault triggers: Gray draws Springy Boots.
 753. Quick Vault triggers: Gray draws Riot Shield.
 754. Gray pays with Duct Tape & Wire, Hack the Doors, discarding them.
 755. Gray plays Pivot.
 756. Red pays with Charge, discarding it.
 757. Red plays Cross Punch.
 758. Cross Punch triggers: Red Exhausts Charge.
 759. Red plays Fast Follow.
 760. Red pays with Emergency Breaker, discarding it.
 761. Red plays Momentum Shift.
 762. Momentum Shift triggers: Red draws Fast Follow.
 763. Momentum Shift triggers: Red draws Bull Rush.
 764. Momentum Shift triggers: Red Exhausts Bull Rush.
 765. Red plays Fast Follow.
 766. Play phase ends.
 767. Outcome phase starts.
 768. Oomph 20 met — Both players get Good Stuff. Both players Level Up.
 769. Regular Monster 4 is Cleared.
 770. Regular Monster 4 triggers: Red reveals Good Stuff: Stim Pack, Overcharged Battery, Power Glove.
 771. Regular Monster 4 triggers: Gray reveals Good Stuff: Crowbar, Crowbar, High-Frequency Scanner.
 772. Red gets Power Glove.
 773. Red takes Power Glove into hand.
 774. Gray gets Crowbar.
 775. Gray takes Crowbar into hand.
 776. Regular Monster 4 triggers: Gray Levels Up and reveals I'll Take That, In Step, One Man's Junk.
 777. Regular Monster 4 triggers: Red Levels Up and reveals Reckless Swing, Reckless Swing, Cross Punch.
 778. Gray declines to take a Level Up card.
 779. Red declines to take a Level Up card.
 780. Outcome phase ends.
 781. Cleanup phase starts.
 782. Red discards Cross Punch from their play zone.
 783. Red discards Fast Follow from their play zone.
 784. Red discards Momentum Shift from their play zone.
 785. Red discards Fast Follow from their play zone.
 786. Gray discards Quick Vault from their play zone.
 787. Gray discards Pivot from their play zone.
 788. Cleanup phase ends.
 789. — end of turn 21 —
 790. Turn Start phase starts.
 791. Revealed: Oasis of Doom, Sexy Blob, Laser Grid.
 792. You are in: Oasis of Doom.
 793. To the bottom of the Floor deck: Laser Grid, Sexy Blob.
 794. Red draws Riot Shield.
 795. Red draws Reckless Swing.
 796. Red draws Power Glove.
 797. Red draws Crowbar.
 798. Gray draws Pivot.
 799. Turn Start phase ends.
 800. Play phase starts.
 801. Gray pays with Hit 'n Run, Crowbar, discarding them.
 802. Gray plays Pivot.
 803. Red plays Riot Shield.
 804. Play phase ends.
 805. Outcome phase starts.
 806. Oomph 10 and Scramble 10 met — Both players may Scrap a card from their hand or discard pile. Both players may Scrap a card from their hand or discard pile.
 807. Oasis of Doom is Cleared.
 808. Hit 'n Run is Scrapped.
 809. Riot Shield triggers: Red takes Riot Shield into hand.
 810. Outcome phase ends.
 811. Cleanup phase starts.
 812. Gray discards Pivot from their play zone.
 813. Cleanup phase ends.
 814. — end of turn 22 —
 815. Turn Start phase starts.
 816. Revealed: Ticking Time Bomb, Vacuum Chamber, Communist Botox Lab.
 817. You are in: Ticking Time Bomb.
 818. To the bottom of the Floor deck: Vacuum Chamber, Communist Botox Lab.
 819. Gray draws Hit 'n Run.
 820. Gray draws Synergy Link.
 821. Gray draws I Know Kung Fu.
 822. Turn Start phase ends.
 823. Play phase starts.
 824. Gray pays with I Know Kung Fu, discarding it.
 825. Gray plays Hit 'n Run.
 826. Gray pays with Synergy Link, discarding it.
 827. Gray plays Riot Shield.
 828. Red pays with Reckless Swing, discarding it.
 829. Red plays Riot Shield.
 830. Play phase ends.
 831. Outcome phase starts.
 832. Oomph 10 met — Both players Level Up.
 833. Scramble 10 met — Both players Level Up.
 834. Ticking Time Bomb is Cleared.
 835. Ticking Time Bomb triggers: Red Levels Up and reveals Junk Launcher, Rhythm & Bruise, Set 'Em Up.
 836. Ticking Time Bomb triggers: Gray Levels Up and reveals One Man's Junk, Sharing Is Caring, I'll Take That.
 837. Red declines to take a Level Up card.
 838. Gray declines to take a Level Up card.
 839. Ticking Time Bomb triggers: Gray Levels Up and reveals Covering Fire, Catch Your Breath, Covering Fire.
 840. Ticking Time Bomb triggers: Red Levels Up and reveals Break Through, Brute Recycle, Break Through.
 841. Gray declines to take a Level Up card.
 842. Red declines to take a Level Up card.
 843. Riot Shield triggers: Gray takes Riot Shield into hand.
 844. Riot Shield triggers: Red takes Riot Shield into hand.
 845. Outcome phase ends.
 846. Cleanup phase starts.
 847. Gray discards Hit 'n Run from their play zone.
 848. Cleanup phase ends.
 849. — end of turn 23 —
 850. NOTE — Level Ups have gone dead. Both reward pools now show only cards we have passed on several times (Covering Fire, Catch Your Breath, One Man's Junk, Break Through, Brute Recycle). We skipped four Level Ups this turn. Good Stuff is the only reward we still want.
 851. Turn Start phase starts.
 852. Revealed: Laser Grid, Sexy Blob, Vacuum Chamber.
 853. You are in: Laser Grid.
 854. To the bottom of the Floor deck: Sexy Blob, Vacuum Chamber.
 855. Red draws Tag Team.
 856. Gray draws Power Glove.
 857. Gray draws Quick Vault.
 858. Gray draws Duct Tape & Wire.
 859. Turn Start phase ends.
 860. Play phase starts.
 861. Gray plays Quick Vault.
 862. Quick Vault triggers: Gray draws Springy Boots.
 863. Quick Vault triggers: Gray draws Springy Boots.
 864. Red pays with Tag Team, discarding it.
 865. Red plays Riot Shield.
 866. Play phase ends.
 867. Outcome phase starts.
 868. Scramble 12 met — Both players Level Up.
 869. Laser Grid is Cleared.
 870. Laser Grid triggers: Red Levels Up and reveals Brute Recycle, Rhythm & Bruise, Second Wind.
 871. Laser Grid triggers: Gray Levels Up and reveals Catch Your Breath, In Step, In Step.
 872. Red declines to take a Level Up card.
 873. Gray declines to take a Level Up card.
 874. Riot Shield triggers: Red takes Riot Shield into hand.
 875. Outcome phase ends.
 876. Cleanup phase starts.
 877. Gray discards Quick Vault from their play zone.
 878. Cleanup phase ends.
 879. — end of turn 24 —
 880. Turn Start phase starts.
 881. Revealed: Communist Botox Lab, Sexy Blob, Vacuum Chamber.
 882. You are in: Vacuum Chamber.
 883. To the bottom of the Floor deck: Communist Botox Lab, Sexy Blob.
 884. Red draws Heavy Pockets.
 885. Turn Start phase ends.
 886. Play phase starts.
 887. Red pays with Heavy Pockets, discarding it.
 888. Red plays Riot Shield.
 889. Gray pays with Duct Tape & Wire, discarding it.
 890. Gray plays Riot Shield.
 891. Play phase ends.
 892. Outcome phase starts.
 893. Scramble 15 met — Both players Level Up.
 894. Vacuum Chamber is Cleared.
 895. Vacuum Chamber triggers: Gray Levels Up and reveals One Man's Junk, I'll Take That, I'll Take That.
 896. Vacuum Chamber triggers: Red Levels Up and reveals Bull Rush, Junk Launcher, Second Wind.
 897. Gray declines to take a Level Up card.
 898. Red declines to take a Level Up card.
 899. Riot Shield triggers: Red takes Riot Shield into hand.
 900. Riot Shield triggers: Gray takes Riot Shield into hand.
 901. Outcome phase ends.
 902. Cleanup phase starts.
 903. Cleanup phase ends.
 904. — end of turn 25 —
 905. Turn Start phase starts.
 906. Revealed: Communist Botox Lab, Sexy Blob.
 907. You are in: Communist Botox Lab.
 908. To the bottom of the Floor deck: Sexy Blob.
 909. Communist Botox Lab triggers: Gray gets Panic.
 910. Communist Botox Lab triggers: Gray takes Panic into hand.
 911. Communist Botox Lab triggers: Red gets Faceful Of Slime.
 912. Communist Botox Lab triggers: Red takes Faceful Of Slime into hand.
 913. Turn Start phase ends.
 914. Play phase starts.
 915. Gray pays with Riot Shield, discarding it.
 916. Panic is Scrapped.
 917. Panic triggers: Gray Exhausts Hit 'n Run.
 918. Panic triggers: Gray Exhausts Pivot.
 919. Red plays Crowbar.
 920. Red pays with Riot Shield, discarding it.
 921. Faceful Of Slime is Scrapped.
 922. Play phase ends.
 923. Outcome phase starts.
 924. Oomph 10 and Scramble 10 met — Both players Level Up.
 925. Communist Botox Lab is Cleared.
 926. Communist Botox Lab triggers: Gray Levels Up and reveals Sharing Is Caring, One Man's Junk, Catch Your Breath.
 927. Communist Botox Lab triggers: Red Levels Up and reveals Set 'Em Up, Zen Mode, Reckless Swing.
 928. Gray declines to take a Level Up card.
 929. Red declines to take a Level Up card.
 930. Outcome phase ends.
 931. Cleanup phase starts.
 932. Red discards Crowbar from their play zone.
 933. Cleanup phase ends.
 934. — end of turn 26 —
 935. Turn Start phase starts.
 936. You are in: Sexy Blob.
 937. Red draws Springy Boots.
 938. Red draws Heavy Pockets.
 939. Red draws Power Glove.
 940. Gray draws Synergy Link.
 941. Turn Start phase ends.
 942. Play phase starts.
 943. Red pays with Power Glove, discarding it.
 944. Red plays Heavy Pockets.
 945. Heavy Pockets triggers: Power Glove goes to Red's deck.
 946. Gray pays with Power Glove, discarding it.
 947. Gray plays Synergy Link.
 948. Synergy Link triggers: Gray draws Hack the Doors.
 949. Synergy Link triggers: Gray draws Pack Mule.
 950. Gray pays with Pack Mule, discarding it.
 951. Gray plays Hack the Doors.
 952. Hack the Doors triggers: A look at the Red reward pool: Reckless Swing, Cross Punch, Set 'Em Up.
 953. Hack the Doors triggers: Gray moves Cross Punch, Set 'Em Up, Reckless Swing to the bottom of the Red reward pool.
 954. Play phase ends.
 955. Outcome phase starts.
 956. Scramble 20 met — Both players Level Up. Both players Level Up. Ascend.
 957. Sexy Blob is Cleared.
 958. Sexy Blob triggers: Red Levels Up and reveals Rhythm & Bruise, Junk Launcher, Brute Recycle.
 959. Sexy Blob triggers: Gray Levels Up and reveals Covering Fire, Covering Fire, In Step.
 960. Red declines to take a Level Up card.
 961. Gray declines to take a Level Up card.
 962. Sexy Blob triggers: Red Levels Up and reveals Break Through, Break Through, Brute Recycle.
 963. Sexy Blob triggers: Gray Levels Up and reveals Catch Your Breath, In Step, One Man's Junk.
 964. Red declines to take a Level Up card.
 965. Gray declines to take a Level Up card.
 966. Outcome phase ends.
 967. Cleanup phase starts.
 968. Red discards Heavy Pockets from their play zone.
 969. Gray discards Synergy Link from their play zone.
 970. Gray discards Hack the Doors from their play zone.
 971. Cleanup phase ends.
 972. — end of turn 27 —
 973. Floor 4 is clear.
 974. Red shuffles 16 cards back in.
 975. Gray shuffles 19 cards back in.
 976. Floor 5 is built: 7 rooms.
 977. Turn Start phase starts.
 978. Revealed: Monster 5-4, Monster 5-3, Comrade Black.
 979. You are in: Monster 5-3.
 980. To the bottom of the Floor deck: Monster 5-4, Comrade Black.
 981. Red draws Heavy Pockets.
 982. Red draws Fast Follow.
 983. Red draws Springy Boots.
 984. Red draws Riot Shield.
 985. Red draws It Pays To Be Reckless.
 986. Gray draws Synergy Link.
 987. Gray draws Hit 'n Run.
 988. Gray draws Pack Mule.
 989. Gray draws Hack the Doors.
 990. Gray draws Pivot.
 991. Turn Start phase ends.
 992. Play phase starts.
 993. Gray pays with Hit 'n Run, Pack Mule, discarding them.
 994. Gray plays Pivot.
 995. Heavy triggers: Gray Exhausts Crowbar.
 996. Red plays Riot Shield.
 997. Heavy triggers: Red Exhausts Reckless Swing.
 998. Red plays Fast Follow.
 999. Heavy triggers: Red Exhausts Charge.
1000. Red plays It Pays To Be Reckless.
1001. It Pays To Be Reckless triggers: Red Exhausts Momentum Shift.
1002. Heavy triggers: Red Exhausts A Pair Of Stitch-Em-Ups.
1003. Play phase ends.
1004. Outcome phase starts.
1005. Oomph 15 and Scramble 15 met — Both players Level Up.
1006. Monster 5-3 is Cleared.
1007. Monster 5-3 triggers: Red Levels Up and reveals Second Wind, Rhythm & Bruise, Bull Rush.
1008. Monster 5-3 triggers: Gray Levels Up and reveals I'll Take That, I'll Take That, Catch Your Breath.
1009. Red declines to take a Level Up card.
1010. Gray declines to take a Level Up card.
1011. Riot Shield triggers: Red takes Riot Shield into hand.
1012. Outcome phase ends.
1013. Cleanup phase starts.
1014. Red discards Fast Follow from their play zone.
1015. Red discards It Pays To Be Reckless from their play zone.
1016. Gray discards Pivot from their play zone.
1017. Cleanup phase ends.
1018. — end of turn 28 —
1019. NOTE — Floor 5 turn 1 was the first turn that felt like the game: fresh hands, no held Good Stuff yet, Ambush into Oomph 15 and Scramble 15 under Heavy. It Pays To Be Reckless turned Heavy into +8/+8 and Pivot made Riot Shield free. Had to read every card to get there. Reward was two more dead Level Ups.
1020. Turn Start phase starts.
1021. Revealed: Bubbly Slime Monster, Double Dark Hallway of Death, Monster 5-2.
1022. You are in: Bubbly Slime Monster.
1023. To the bottom of the Floor deck: Double Dark Hallway of Death, Monster 5-2.
1024. Red draws Cross Punch.
1025. Red draws Heavy Pockets.
1026. Gray draws Power Glove.
1027. Gray draws Quick Vault.
1028. Gray draws Riot Shield.
1029. Turn Start phase ends.
1030. Play phase starts.
1031. Gray plays Quick Vault.
1032. Quick Vault triggers: Gray draws Hack the Doors.
1033. Quick Vault triggers: Gray draws Quick Vault.
1034. Gray plays Quick Vault.
1035. Quick Vault triggers: Gray draws Synergy Link.
1036. Quick Vault triggers: Gray draws Springy Boots.
1037. Red pays with Cross Punch, Scrapping it.
1038. Red plays Riot Shield.
1039. Gray pays with Hack the Doors, Scrapping it.
1040. Gray plays Synergy Link.
1041. Synergy Link triggers: Gray draws Duct Tape & Wire.
1042. Synergy Link triggers: Gray draws I Know Kung Fu.
1043. Gray pays with Hack the Doors, Scrapping it.
1044. Gray plays I Know Kung Fu.
1045. Play phase ends.
1046. Outcome phase starts.
1047. Oomph 8 and Scramble 8 met — Both players Level Up.
1048. Bubbly Slime Monster is Cleared.
1049. Bubbly Slime Monster triggers: Gray Levels Up and reveals One Man's Junk, Sharing Is Caring, Covering Fire.
1050. Bubbly Slime Monster triggers: Red Levels Up and reveals Junk Launcher, Second Wind, Reckless Swing.
1051. Gray declines to take a Level Up card.
1052. Red declines to take a Level Up card.
1053. Riot Shield triggers: Red takes Riot Shield into hand.
1054. Outcome phase ends.
1055. Cleanup phase starts.
1056. Gray discards Quick Vault from their play zone.
1057. Gray discards Quick Vault from their play zone.
1058. Gray discards Synergy Link from their play zone.
1059. Gray discards I Know Kung Fu from their play zone.
1060. Cleanup phase ends.
1061. — end of turn 29 —
1062. Turn Start phase starts.
1063. Revealed: The Authorities, Monster 5-4, Comrade Black.
1064. NOTE — Monster 5-4 prints 'Oomph 18 and Scramble 18: Good Stuff and Bad Stuff' above 'Scramble 12: Both Level Up' in one challenge. By the rulebook ('of the thresholds met in that challenge, the one printed furthest down the card') the 18/18 line can never resolve, since meeting it also meets Scramble 12 below it. Is the order on this card intended?
1065. You are in: Monster 5-4.
1066. To the bottom of the Floor deck: The Authorities, Comrade Black.
1067. Red draws Emergency Breaker.
1068. Turn Start phase ends.
1069. Play phase starts.
1070. Red pays with Emergency Breaker, discarding it.
1071. Red plays Riot Shield.
1072. Gray pays with Synergy Link, discarding it.
1073. Gray plays Riot Shield.
1074. Play phase ends.
1075. Outcome phase starts.
1076. Scramble 12 met — Both players Level Up.
1077. Monster 5-4 is Cleared.
1078. Monster 5-4 triggers: Gray Levels Up and reveals Covering Fire, In Step, In Step.
1079. Monster 5-4 triggers: Red Levels Up and reveals Set 'Em Up, Zen Mode, Cross Punch.
1080. Gray declines to take a Level Up card.
1081. Red declines to take a Level Up card.
1082. Riot Shield triggers: Red takes Riot Shield into hand.
1083. Riot Shield triggers: Gray takes Riot Shield into hand.
1084. Outcome phase ends.
1085. Cleanup phase starts.
1086. Cleanup phase ends.
1087. — end of turn 30 —
1088. Turn Start phase starts.
1089. Revealed: Double Dark Hallway of Death, Monster 5-2, The Authorities.
1090. You are in: The Authorities.
1091. To the bottom of the Floor deck: Monster 5-2, Double Dark Hallway of Death.
1092. Red draws Crowbar.
1093. Gray draws Duct Tape & Wire.
1094. Turn Start phase ends.
1095. Play phase starts.
1096. NOTE — Floor 5, The Authorities: cannot reach Oomph 15. Choosing to Flee on purpose rather than clear on Scramble 15 alone, because that line gives Red Bad Stuff and removes the room's 2 Good Stuff each. Using the Flee turn to dump Heavy Pockets and Duct Tape so both hands redraw; keeping total Scramble at 14, one under the threshold, so the room stays.
1097. Red pays with Heavy Pockets, discarding it.
1098. Red plays Heavy Pockets.
1099. Heavy Pockets triggers: Riot Shield goes to Red's deck.
1100. Gray pays with Duct Tape & Wire, discarding it.
1101. Gray plays Duct Tape & Wire.
1102. Play phase ends.
1103. Outcome phase starts.
1104. You Flee The Authorities.
1105. The Authorities triggers: Red Exhausts Emergency Breaker.
1106. The Authorities triggers: Red Exhausts Heavy Pockets.
1107. The Authorities triggers: Gray Exhausts Hit 'n Run.
1108. The Authorities triggers: Gray Exhausts Pack Mule.
1109. Outcome phase ends.
1110. Cleanup phase starts.
1111. Red discards Heavy Pockets from their play zone.
1112. Gray discards Duct Tape & Wire from their play zone.
1113. The Authorities goes on top of the Floor deck.
1114. Cleanup phase ends.
1115. — end of turn 31 —
1116. Turn Start phase starts.
1117. Revealed: The Authorities, Comrade Black, Monster 5-2.
1118. You are in: The Authorities.
1119. To the bottom of the Floor deck: Monster 5-2, Comrade Black.
1120. Red draws Fast Follow.
1121. Red draws Bull Rush.
1122. Red draws Power Glove.
1123. Gray draws Springy Boots.
1124. Gray draws Pivot.
1125. Turn Start phase ends.
1126. Play phase starts.
1127. Gray pays with Pivot, discarding it.
1128. Gray plays Riot Shield.
1129. Red plays Fast Follow.
1130. Play phase ends.
1131. Outcome phase starts.
1132. You Flee The Authorities.
1133. The Authorities triggers: Gray Exhausts Pivot.
1134. The Authorities triggers: Gray Exhausts Pivot.
1135. The Authorities triggers: Red Exhausts Bull Rush.
1136. The Authorities triggers: Red Exhausts Heavy Pockets.
1137. Outcome phase ends.
1138. Cleanup phase starts.
1139. Red discards Fast Follow from their play zone.
1140. Gray discards Riot Shield from their play zone.
1141. The Authorities goes on top of the Floor deck.
1142. Cleanup phase ends.
1143. — end of turn 32 —
1144. Turn Start phase starts.
1145. Revealed: The Authorities, Double Dark Hallway of Death, Monster 5-2.
1146. You are in: The Authorities.
1147. To the bottom of the Floor deck: Monster 5-2, Double Dark Hallway of Death.
1148. Red draws Tag Team.
1149. Red draws Power Glove.
1150. Gray draws Springy Boots.
1151. Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
1152. Gray draws Riot Shield.
1153. Turn Start phase ends.
1154. Play phase starts.
1155. Gray pays with Springy Boots, discarding it.
1156. Gray plays Riot Shield.
1157. Red pays with Springy Boots, discarding it.
1158. Red plays Tag Team.
1159. Tag Team triggers: Red draws Fast Follow.
1160. Tag Team triggers: Gray draws Duct Tape & Wire.
1161. NOTE — The Authorities, third try: Tag Team drew Fast Follow and Duct Tape. Best I can make is Oomph 16 Scramble 14, one Scramble short of the 2 Good Stuff line, because every payment has to come out of a held Glove or Boots. Two Flees here cost 8 exhausted cards and bought nothing. Taking the Oomph 15 line (Red Levels Up, Gray gets Bad Stuff) to stop the bleeding.
1162. Red plays Fast Follow.
1163. Play phase ends.
1164. Outcome phase starts.
1165. Oomph 15 met — Red Levels Up. Gray gets Bad Stuff.
1166. The Authorities is Cleared.
1167. The Authorities triggers: Red Levels Up and reveals Set 'Em Up, Reckless Swing, Junk Launcher.
1168. Red takes Reckless Swing for their Level Up.
1169. The Authorities triggers: Gray gets System Feedback.
1170. The Authorities triggers: Gray takes System Feedback into hand.
1171. Riot Shield triggers: Gray takes Riot Shield into hand.
1172. Outcome phase ends.
1173. Cleanup phase starts.
1174. Red discards Tag Team from their play zone.
1175. Red discards Fast Follow from their play zone.
1176. Cleanup phase ends.
1177. — end of turn 33 —
1178. Turn Start phase starts.
1179. Revealed: Comrade Black, Monster 5-2, Double Dark Hallway of Death.
1180. You are in: Double Dark Hallway of Death.
1181. To the bottom of the Floor deck: Comrade Black, Monster 5-2.
1182. Red draws Tag Team.
1183. Turn Start phase ends.
1184. Play phase starts.
1185. Gray pays with Duct Tape & Wire, discarding it.
1186. System Feedback is Scrapped.
1187. System Feedback triggers: Gray Exhausts Quick Vault.
1188. Red pays with Crowbar, discarding it.
1189. Red plays Tag Team.
1190. NOTE — Gray played System Feedback (Bad Stuff, 'Play: ... Scrap this card'), then Red played Tag Team ('If Gray already played a card this turn, both players draw 1 card'). No one drew. Gray did play a card this turn; it just left the play zone when it scrapped itself. Expected both to draw 1. Does a card that scraps itself on Play count as played?
1191. Play phase ends.
1192. Outcome phase starts.
1193. You Flee Double Dark Hallway of Death.
1194. Double Dark Hallway of Death triggers: Gray Exhausts Riot Shield.
1195. Double Dark Hallway of Death triggers: Gray Exhausts Duct Tape & Wire.
1196. Double Dark Hallway of Death triggers: Red Exhausts Reckless Swing.
1197. Double Dark Hallway of Death triggers: Red Exhausts Springy Boots.
1198. Outcome phase ends.
1199. Cleanup phase starts.
1200. Red discards Tag Team from their play zone.
1201. Double Dark Hallway of Death goes to the bottom of the Floor deck.
1202. Cleanup phase ends.
1203. — end of turn 34 —
1204. Turn Start phase starts.
1205. Revealed: Comrade Black, Monster 5-2, Double Dark Hallway of Death.
1206. You are in: Comrade Black.
1207. To the bottom of the Floor deck: Double Dark Hallway of Death, Monster 5-2.
1208. Red draws Electric Surge Suit.
1209. Red draws Power Glove.
1210. Red draws Momentum Shift.
1211. Gray draws Synergy Link.
1212. Gray draws Duct Tape & Wire.
1213. Turn Start phase ends.
1214. Play phase starts.
1215. NOTE — Comrade Black asks Oomph 25 and Scramble 16 under Heavy. Best this turn is about Oomph 19 to 24, Scramble 12. The only route I can see to 25 is It Pays To Be Reckless under Heavy (+2/+2 per Red card played), and it is in Red's discard behind a 2 card deck. Plan: Flee here each turn and cycle. A Flee here is Exhaust 1 plus Bad Stuff, so stamina stays level if the Exhaust takes last turn's Bad Stuff; Electric Surge Suit's start of turn Exhaust does that for Red.
1216. Play phase ends.
1217. Outcome phase starts.
1218. You Flee Comrade Black.
1219. Comrade Black triggers: Gray Exhausts Springy Boots.
1220. Comrade Black triggers: Red Exhausts Momentum Shift.
1221. Comrade Black triggers: Gray gets Torn Seal.
1222. Comrade Black triggers: Gray takes Torn Seal into hand.
1223. Comrade Black triggers: Red gets Panic.
1224. Comrade Black triggers: Red takes Panic into hand.
1225. Outcome phase ends.
1226. Cleanup phase starts.
1227. Comrade Black goes to the bottom of the Floor deck.
1228. Cleanup phase ends.
1229. — end of turn 35 —
1230. Turn Start phase starts.
1231. Electric Surge Suit triggers: Red Exhausts Panic.
1232. Revealed: Double Dark Hallway of Death, Monster 5-2, Comrade Black.
1233. You are in: Comrade Black.
1234. To the bottom of the Floor deck: Monster 5-2, Double Dark Hallway of Death.
1235. Red draws Overdrive.
1236. Turn Start phase ends.
1237. Play phase starts.
1238. Red plays Power Glove.
1239. Heavy triggers: Red Exhausts Riot Shield.
1240. Play phase ends.
1241. Outcome phase starts.
1242. You Flee Comrade Black.
1243. Comrade Black triggers: Red Exhausts Tag Team.
1244. Comrade Black triggers: Gray Exhausts Torn Seal.
1245. Comrade Black triggers: Gray gets My Head Is Quantum Spinning.
1246. Comrade Black triggers: Gray takes My Head Is Quantum Spinning into hand.
1247. Comrade Black triggers: Red gets Faceful Of Slime.
1248. Comrade Black triggers: Red takes Faceful Of Slime into hand.
1249. Outcome phase ends.
1250. Cleanup phase starts.
1251. Faceful Of Slime triggers: Faceful Of Slime goes to Red's deck.
1252. Red discards Power Glove from their play zone.
1253. Comrade Black goes to the bottom of the Floor deck.
1254. Cleanup phase ends.
1255. — end of turn 36 —
1256. Turn Start phase starts.
1257. Electric Surge Suit triggers: Red Exhausts Faceful Of Slime.
1258. Revealed: Monster 5-2, Double Dark Hallway of Death, Comrade Black.
1259. You are in: Comrade Black.
1260. To the bottom of the Floor deck: Monster 5-2, Double Dark Hallway of Death.
1261. Red's deck is empty — the discard pile shuffles in to make a new one (7 cards).
1262. Red draws Crowbar.
1263. Turn Start phase ends.
1264. Play phase starts.
1265. Red plays Crowbar.
1266. Heavy triggers: Red Exhausts Fast Follow.
1267. Gray pays with Duct Tape & Wire, discarding it.
1268. Gray plays Synergy Link.
1269. Synergy Link triggers: Gray draws I Know Kung Fu.
1270. Synergy Link triggers: Gray draws Synergy Link.
1271. Heavy triggers: Gray Exhausts Quick Vault.
1272. Play phase ends.
1273. Outcome phase starts.
1274. You Flee Comrade Black.
1275. Comrade Black triggers: Gray Exhausts My Head Is Quantum Spinning.
1276. Comrade Black triggers: Red Exhausts Overdrive.
1277. Comrade Black triggers: Red gets Sluggish.
1278. Comrade Black triggers: Red takes Sluggish into hand.
1279. Comrade Black triggers: Gray gets Torn Seal.
1280. Comrade Black triggers: Gray takes Torn Seal into hand.
1281. Outcome phase ends.
1282. Cleanup phase starts.
1283. Red discards Crowbar from their play zone.
1284. Gray discards Synergy Link from their play zone.
1285. Comrade Black goes to the bottom of the Floor deck.
1286. Cleanup phase ends.
1287. — end of turn 37 —
1288. Turn Start phase starts.
1289. Electric Surge Suit triggers: Red Exhausts Sluggish.
1290. Revealed: Monster 5-2, Double Dark Hallway of Death, Comrade Black.
1291. You are in: Comrade Black.
1292. To the bottom of the Floor deck: Monster 5-2, Double Dark Hallway of Death.
1293. Red draws Power Glove.
1294. Red draws Fast Follow.
1295. Turn Start phase ends.
1296. Play phase starts.
1297. NOTE — Comrade Black, fourth turn here. Held: Oomph 15, Scramble 9. Kung Fu and Fast Follow would make Oomph 23; Scramble has no source but It Pays To Be Reckless. Electric Surge Suit plus the Flee Exhaust take one real Red card a turn, so Red's pool is now exactly what one winning turn needs. Next turn is a 1 in 3 draw for the card.
1298. Play phase ends.
1299. Outcome phase starts.
1300. You Flee Comrade Black.
1301. Comrade Black triggers: Red Exhausts Fast Follow.
1302. Comrade Black triggers: Gray Exhausts Torn Seal.
1303. Comrade Black triggers: Gray gets My Head Is Quantum Spinning.
1304. Comrade Black triggers: Gray takes My Head Is Quantum Spinning into hand.
1305. Comrade Black triggers: Red gets Torn Seal.
1306. Comrade Black triggers: Red takes Torn Seal into hand.
1307. Outcome phase ends.
1308. Cleanup phase starts.
1309. Comrade Black goes to the bottom of the Floor deck.
1310. Cleanup phase ends.
1311. — end of turn 38 —
1312. Turn Start phase starts.
1313. Electric Surge Suit triggers: Red Exhausts Torn Seal.
1314. Revealed: Monster 5-2, Double Dark Hallway of Death, Comrade Black.
1315. You are in: Comrade Black.
1316. To the bottom of the Floor deck: Monster 5-2, Double Dark Hallway of Death.
1317. Red draws It Pays To Be Reckless.
1318. Turn Start phase ends.
1319. Play phase starts.
1320. Gray pays with Synergy Link, discarding it.
1321. Gray plays I Know Kung Fu.
1322. Heavy triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (3 cards).
1323. Heavy triggers: Gray Exhausts Synergy Link.
1324. Red plays It Pays To Be Reckless.
1325. It Pays To Be Reckless triggers: Red Exhausts Fast Follow.
1326. Heavy triggers: Red Exhausts Tag Team.
1327. Red plays Power Glove.
1328. Heavy triggers: Red's deck is empty — the discard pile shuffles in to make a new one (1 card).
1329. Heavy triggers: Red Exhausts Crowbar.
1330. NOTE — Drew It Pays To Be Reckless on the 1 in 3. Kung Fu, then It Pays (Electric Surge Suit's start of turn Exhaust counted toward it, which I had not expected: +6/+6 on play, not +4/+4), then one Power Glove for the fourth Exhaust. Oomph 28 Scramble 17 against 25 and 16, with Red down to 3 live cards. Five turns at this stairwell, four Flees in a row, for one turn that was a puzzle solved rather than a fight.
1331. Play phase ends.
1332. Outcome phase starts.
1333. Oomph 25 and Scramble 16 met — Both players Level Up. Both players may Scrap a card from their hand or discard pile. Ascend.
1334. Comrade Black is Cleared.
1335. Comrade Black triggers: Gray Levels Up and reveals One Man's Junk, Catch Your Breath, I'll Take That.
1336. Comrade Black triggers: Red Levels Up and reveals Brute Recycle, Rhythm & Bruise, Brute Recycle.
1337. Gray declines to take a Level Up card.
1338. Red declines to take a Level Up card.
1339. My Head Is Quantum Spinning is Scrapped.
1340. Outcome phase ends.
1341. Cleanup phase starts.
1342. Red discards It Pays To Be Reckless from their play zone.
1343. Red discards Power Glove from their play zone.
1344. Gray discards I Know Kung Fu from their play zone.
1345. Cleanup phase ends.
1346. — end of turn 39 —
1347. Floor 5 is clear.
1348. Red shuffles 28 cards back in.
1349. Gray shuffles 18 cards back in.
1350. The Roof is built: 1 rooms.
1351. Turn Start phase starts.
1352. You are in: The Supreme Commander.
1353. Red draws Fast Follow.
1354. Red draws Torn Seal.
1355. Red draws Faceful Of Slime.
1356. Red draws Momentum Shift.
1357. Red draws Heavy Pockets.
1358. Gray draws Quick Vault.
1359. Gray draws Synergy Link.
1360. Gray draws Power Glove.
1361. Gray draws Hit 'n Run.
1362. Gray draws I Know Kung Fu.
1363. Turn Start phase ends.
1364. Play phase starts.
1365. NOTE — The Roof: Oomph 30 and Scramble 30, Flee is Exhaust 5 each, Relentless. Opening hands hold one Power Glove and two Bad Stuff out of ten cards; the Gloves and Boots that carried floors 1 to 4 are shuffled into 28 and 20 card decks. Best single turn this run was 28 and 17. Gray has 20 cards, so four Flees end the run. This reads as a wall, not a fight. Plan: draw without spending the good cards, and Exhaust the junk on each Flee.
1366. Gray plays Quick Vault.
1367. Quick Vault triggers: Gray draws Synergy Link.
1368. Quick Vault triggers: Gray draws Pivot.
1369. Red pays with Heavy Pockets, discarding it.
1370. Red plays Momentum Shift.
1371. Momentum Shift triggers: Red draws Sluggish.
1372. Momentum Shift triggers: Red draws Tag Team.
1373. Momentum Shift triggers: Red Exhausts Faceful Of Slime.
1374. Play phase ends.
1375. Outcome phase starts.
1376. You Flee The Supreme Commander.
1377. The Supreme Commander triggers: Red Exhausts Torn Seal.
1378. The Supreme Commander triggers: Red Exhausts Sluggish.
1379. The Supreme Commander triggers: Red Exhausts Tag Team.
1380. The Supreme Commander triggers: Red Exhausts Heavy Pockets.
1381. The Supreme Commander triggers: Red Exhausts It Pays To Be Reckless.
1382. The Supreme Commander triggers: Gray Exhausts Hit 'n Run.
1383. The Supreme Commander triggers: Gray Exhausts Pivot.
1384. The Supreme Commander triggers: Gray Exhausts Torn Seal.
1385. The Supreme Commander triggers: Gray Exhausts Torn Seal.
1386. The Supreme Commander triggers: Gray Exhausts Springy Boots.
1387. Outcome phase ends.
1388. Cleanup phase starts.
1389. Red discards Momentum Shift from their play zone.
1390. Gray discards Quick Vault from their play zone.
1391. The Supreme Commander goes on top of the Floor deck.
1392. Cleanup phase ends.
1393. — end of turn 40 —
1394. Turn Start phase starts.
1395. You are in: The Supreme Commander.
1396. Red draws Reckless Swing.
1397. Red draws Springy Boots.
1398. Red draws Heavy Pockets.
1399. Red draws Power Glove.
1400. Gray draws Duct Tape & Wire.
1401. Turn Start phase ends.
1402. Play phase starts.
1403. Red plays Power Glove.
1404. Gray pays with Power Glove, discarding it.
1405. Gray plays I Know Kung Fu.
1406. Gray pays with Synergy Link, discarding it.
1407. Gray plays Synergy Link.
1408. Synergy Link triggers: Gray draws Springy Boots.
1409. Synergy Link triggers: Gray draws Riot Shield.
1410. I Know Kung Fu triggers: Gray draws My Head Is Quantum Spinning.
1411. Gray plays Springy Boots.
1412. I Know Kung Fu triggers: Gray draws Pack Mule.
1413. Gray pays with Pack Mule, discarding it.
1414. Gray plays Duct Tape & Wire.
1415. I Know Kung Fu triggers: Gray draws Crowbar.
1416. Gray plays Crowbar.
1417. I Know Kung Fu triggers: Gray draws Quick Vault.
1418. Gray plays Quick Vault.
1419. Quick Vault triggers: Gray draws Springy Boots.
1420. Quick Vault triggers: Gray draws Pivot.
1421. Gray plays Springy Boots.
1422. I Know Kung Fu triggers: Gray draws Duct Tape & Wire.
1423. NOTE — Roof turn 2: ran Gray's whole deck through I Know Kung Fu (a card for every Scramble card played). Scramble 18 with 26 to 32 in reach. Oomph tops out at 28 even if every remaining payment lines up, so stopped and kept Riot Shield, Pivot and Duct Tape for next turn. Scramble 30 is makeable by this deck; Oomph 30 is not, with one Power Glove of four in hand.
1424. Play phase ends.
1425. Outcome phase starts.
1426. You Flee The Supreme Commander.
1427. The Supreme Commander triggers: Red Exhausts Momentum Shift.
1428. The Supreme Commander triggers: Red Exhausts Heavy Pockets.
1429. The Supreme Commander triggers: Red Exhausts Springy Boots.
1430. The Supreme Commander triggers: Red Exhausts Emergency Breaker.
1431. The Supreme Commander triggers: Red Exhausts Tag Team.
1432. The Supreme Commander triggers: Gray Exhausts My Head Is Quantum Spinning.
1433. The Supreme Commander triggers: Gray Exhausts Quick Vault.
1434. The Supreme Commander triggers: Gray Exhausts Pack Mule.
1435. The Supreme Commander triggers: Gray Exhausts Synergy Link.
1436. The Supreme Commander triggers: Gray Exhausts Riot Shield.
1437. Outcome phase ends.
1438. Cleanup phase starts.
1439. Red discards Power Glove from their play zone.
1440. Gray discards I Know Kung Fu from their play zone.
1441. Gray discards Synergy Link from their play zone.
1442. Gray discards Springy Boots from their play zone.
1443. Gray discards Duct Tape & Wire from their play zone.
1444. Gray discards Crowbar from their play zone.
1445. Gray discards Quick Vault from their play zone.
1446. Gray discards Springy Boots from their play zone.
1447. The Supreme Commander goes on top of the Floor deck.
1448. Cleanup phase ends.
1449. — end of turn 41 —
1450. Turn Start phase starts.
1451. You are in: The Supreme Commander.
1452. Red draws Power Glove.
1453. Red draws Reckless Swing.
1454. Red draws A Pair Of Stitch-Em-Ups.
1455. Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
1456. Gray draws Synergy Link.
1457. Gray draws Crowbar.
1458. Gray draws I Know Kung Fu.
1459. Turn Start phase ends.
1460. Play phase starts.
1461. Red plays A Pair Of Stitch-Em-Ups.
1462. A Pair Of Stitch-Em-Ups triggers: Springy Boots goes to Gray's discard.
1463. A Pair Of Stitch-Em-Ups triggers: Synergy Link goes to Gray's discard.
1464. Gray pays with Pivot, discarding it.
1465. Gray plays I Know Kung Fu.
1466. Gray plays Crowbar.
1467. I Know Kung Fu triggers: Gray draws Duct Tape & Wire.
1468. Gray pays with Duct Tape & Wire, discarding it.
1469. Gray plays Synergy Link.
1470. Synergy Link triggers: Gray draws Quick Vault.
1471. Synergy Link triggers: Gray draws Springy Boots.
1472. I Know Kung Fu triggers: Gray draws Power Glove.
1473. Gray plays Quick Vault.
1474. Quick Vault triggers: Gray draws Springy Boots.
1475. Quick Vault triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (4 cards).
1476. Quick Vault triggers: Gray draws Synergy Link.
1477. Gray plays Springy Boots.
1478. I Know Kung Fu triggers: Gray draws Springy Boots.
1479. Gray plays Springy Boots.
1480. I Know Kung Fu triggers: Gray draws Pivot.
1481. Play phase ends.
1482. Outcome phase starts.
1483. You Flee The Supreme Commander.
1484. The Supreme Commander triggers: Red Exhausts Fast Follow.
1485. The Supreme Commander triggers: Red Exhausts Electric Surge Suit.
1486. The Supreme Commander triggers: Red Exhausts Power Glove.
1487. The Supreme Commander triggers: Red Exhausts Charge.
1488. The Supreme Commander triggers: Red Exhausts Fast Follow.
1489. The Supreme Commander triggers: Gray Exhausts Duct Tape & Wire.
1490. The Supreme Commander triggers: Gray Exhausts Duct Tape & Wire.
1491. The Supreme Commander triggers: Gray Exhausts Synergy Link.
1492. The Supreme Commander triggers: Gray Exhausts Springy Boots.
1493. The Supreme Commander triggers: Gray Exhausts Pivot.
1494. Outcome phase ends.
1495. Cleanup phase starts.
1496. Red discards A Pair Of Stitch-Em-Ups from their play zone.
1497. Gray discards I Know Kung Fu from their play zone.
1498. Gray discards Crowbar from their play zone.
1499. Gray discards Synergy Link from their play zone.
1500. Gray discards Quick Vault from their play zone.
1501. Gray discards Springy Boots from their play zone.
1502. Gray discards Springy Boots from their play zone.
1503. The Supreme Commander goes on top of the Floor deck.
1504. Cleanup phase ends.
1505. — end of turn 42 —
1506. Turn Start phase starts.
1507. You are in: The Supreme Commander.
1508. Red draws Panic.
1509. Gray's deck is empty — the discard pile shuffles in to make a new one (6 cards).
1510. Gray draws Synergy Link.
1511. Gray draws Quick Vault.
1512. Gray draws Crowbar.
1513. Gray draws Springy Boots.
1514. Turn Start phase ends.
1515. Play phase starts.
1516. NOTE — Roof turn 4: nothing left to try. Red holds Oomph 13 in cards, Gray 7 live cards. Ending the turn; the next Flee takes Gray to 2 cards and the one after ends the run.
1517. Play phase ends.
1518. Outcome phase starts.
1519. You Flee The Supreme Commander.
1520. The Supreme Commander triggers: Red Exhausts Panic.
1521. The Supreme Commander triggers: Red Exhausts A Pair Of Stitch-Em-Ups.
1522. The Supreme Commander triggers: Red Exhausts Momentum Shift.
1523. The Supreme Commander triggers: Red Exhausts Overdrive.
1524. The Supreme Commander triggers: Red Exhausts Riot Shield.
1525. The Supreme Commander triggers: Gray Exhausts I Know Kung Fu.
1526. The Supreme Commander triggers: Gray Exhausts Springy Boots.
1527. The Supreme Commander triggers: Gray Exhausts Quick Vault.
1528. The Supreme Commander triggers: Gray Exhausts Crowbar.
1529. The Supreme Commander triggers: Gray Exhausts Synergy Link.
1530. Outcome phase ends.
1531. Cleanup phase starts.
1532. The Supreme Commander goes on top of the Floor deck.
1533. Cleanup phase ends.
1534. — end of turn 43 —
1535. Turn Start phase starts.
1536. You are in: The Supreme Commander.
1537. Red draws Bull Rush.
1538. Turn Start phase ends.
1539. Play phase starts.
1540. Play phase ends.
1541. Outcome phase starts.
1542. You Flee The Supreme Commander.
1543. The Supreme Commander triggers: Gray Exhausts Power Glove.
1544. The Supreme Commander triggers: Gray Exhausts Springy Boots.
1545. Gray is Down — The Supreme Commander: Exhausted the last card. The run is lost.
1546. Outcome phase ends.
1547. You lose.

The Roof · turn 44 · GameOver   floor deck 0, cleared 32   Good Stuff 34, Bad Stuff 9
Stat pool: Oomph 6, Scramble 3
Red: live 7 (deck 1, discard 1, hand 5), exhaust 21
    Fast Follow [cost 1; Oomph 3] — If Gray played a card this turn, play this card for free.
    Reckless Swing [cost 1; Oomph 5] — Exhaust 1 from the top of your deck.
    Power Glove [cost 0; Oomph 3; Good Stuff] — Holding: +3 Oomph.
    Reckless Swing [cost 1; Oomph 5] — Exhaust 1 from the top of your deck.
    Bull Rush [cost 1; Oomph 2, Scramble 2] — Play: If a card was Exhausted from your deck this turn, +3 Oomph.
Gray: live 0 (deck 0, discard 0, hand 0), exhaust 20  DOWN
Outcome: Defeat

seed 770003, 469 commands replayed, recorded on R46.C71-v43, floor 6, turn 44, Defeat.
```
