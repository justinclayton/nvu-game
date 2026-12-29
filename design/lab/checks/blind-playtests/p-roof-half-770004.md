# Blind playtest: rule set p-roof-half, seed 770004

- **When:** 2026-12-28.
- **Kit revision:** R46.C71-v42, under the proposed rule set `p-roof-half` (hash 73214a960e68). The rule set is a proposal, not a ruling.
- **How:** one agent playing both characters through `bin/nvu play`, source-blind. It read `rulebook.md`, the playtest skill, `bin/nvu rules --ruleset p-roof-half`, `bin/nvu card` and what the CLI printed. It read nothing under `app/src`, `design/lab`, `design/playtests`, no test or sim code, and ran no sim or bot.
- **Seed:** 770004.
- **Outcome:** Victory on turn 34. Six floors cleared, 34 rooms entered, 34 cleared, no Flee.

The notes are the agent's, tagged `[agent]`. Nothing here is a ruling. Suspected bugs were checked against the rulebook and the CLI's card text only.

## The numbers asked for

| Measure | Value |
| --- | --- |
| Outcome | Victory |
| Floor reached | The Roof (cleared) |
| Turns | 34 |
| Flees | 0 |
| Turns where a Flee directly followed a Flee | 0 |
| Turns where both characters played at least one card | 27 of 34 |
| Best Oomph in one turn on the last floor (the Roof) | 17, against 15 asked |
| Best Scramble in one turn on the last floor (the Roof) | 16, against 15 asked |
| How it felt | A walkover from Floor 3 on, with one tight turn at Comrade Black. See below. |

The Roof took one turn, so the "best" figures are that turn's. A Heavy Pockets (Oomph 3, Scramble 3) and an Emergency Breaker (Oomph 3, Scramble 3) were still in hand unplayed.

**Walkover, wall, or in over your head.** Plain observations:

- Every room was cleared on the first visit. No room was fled, so no room came round twice.
- In 7 of 34 turns one character played nothing. In two of those the pool met the room before anyone played a card (Bubbly Slime Monster needed no card at all; Ticking Time Bomb met its Oomph line with no card).
- From Floor 3 the pool before any card was played came from Holding items: Oomph 6 and Scramble 9 on turn 17, Oomph 12 and Scramble 9 on turns 23 to 27, Oomph 15 and Scramble 9 on turn 33.
- I skipped 20 offered Level Up cards on Floors 3 to 5 because nothing shown beat what the decks held.
- The two turns where I counted hard were the two stairwells that ask 20: Sexy Blob (made 21) and Comrade Black (made 21 and 14 against 20 and 13). Both were made by one or two points.
- The Roof asked less than the stairwell before it and fell to two fresh hands.

Floors 1 and 2 felt like reacting to what was in front of me. Floor 3 on felt like a walkover with a puzzle in it: the puzzle was hand clog, not the rooms.

**How "when you Flee, discard your hand" felt.** I never fled, so I never paid it. It still shaped two decisions. With seven Holding items in the two hands, a Flee would have thrown away Oomph 15 and Scramble 9 of standing pool, so at Sexy Blob and Comrade Black I would not go in on a maybe; I spent a turn at Laser Grid reshaping Red's hand first (note 4), and I scrapped a Springy Boots for good rather than risk a short turn (note 6). The rule read as a threat that makes stairwells a commit, which I liked. It also makes Holding items worth less on paper and I took them every time anyway, because nothing made me flee. I cannot say how it feels to be hit by it, or whether Flee after Flee happens, from this run.

## How the run went

**Floor 1 (turns 1 to 7).** Six rooms, then The Sentry Drone. Every room was a both-players Level Up at 4 and 4 or 5 and 5, and the starter hands met them with two or three cards each. I took Fast Follow twice, Momentum Shift, Reckless Swing twice for Red; Covering Fire, Hack the Doors, Pivot twice, I Know Kung Fu, Synergy Link for Gray, scrapping a starter each time. Gross Thing gave Red a Power Glove. Hack the Doors on Gray's own reward pool let me bottom a weak card before a Level Up, which felt clever. The Drone fell to one Gray card plus the Glove.

**Floor 2 (turns 8 to 14).** The first real turn was Regular Monster 2 (Ambush, 8 and 8): Covering Fire turned three Red plays into three Gray draws and the pool ended at 22 and 8. Maintenance (Cap 3) gave four Level Ups for two Gray cards. Automated Defense Turret and Overgrown Hydroponics Bay gave Good Stuff: a Crowbar, a Scanner, Springy Boots, Duct Tape, a Pocket Dynamo. The Scanner's Peek 3 on the Good Stuff pool showed the Boots before I entered the room that paid them out. Gears and Glitch met both challenges at 13 and 10.

**Floor 3 (turns 15 to 21).** Mercenaries at Oomph 15 paid Level Ups and Good Stuff, and the Crowbar made it three Good Stuff. Gray took an Electric Surge Suit, then a second Boots, then a Power Glove. From here Gray's hand was mostly Holding items. Outrun The Laser (Scramble 14) needed five more than the passive pool. Slimy Bio-Hazard was the one room with a cost: I took the Bad Stuff on purpose, cleared both lines at exactly 15 and 16, scrapped Gray's Panic with the outcome, and bottomed Red's Corrosive Acid with Heavy Pockets. The Iron Sentinel took one card.

**Floor 4 (turns 22 to 27).** Regular Monster 4 (Ambush) with no Holding items in hand yet was the best turn of the run: Overdrive, Acid and It Pays To Be Reckless on Red, Covering Fire and I Know Kung Fu drawing Gray eight cards, 23 and 20 against an Oomph 20 line. After that Gray held Glove, Glove, Boots, Suit and a Riot Shield with nothing to pay for it. Gray drew nothing for four turns. Oasis, Time Bomb, Vacuum Chamber and Laser Grid were each cleared with one or two cards. Sexy Blob at Oomph 20 was 8 above the passive pool, so I spent Laser Grid dumping Red's Boots and bottoming a Reckless Swing to give Red four fresh cards, then went in blind on about three chances in four and made 21.

**Floor 5 (turns 28 to 33).** Monster 5-3 (Ambush, Heavy, 12 and 12) from fresh hands made 14 and 12 and exhausted nine cards doing it. Bubbly Slime Monster at 6 and 6 was met by Gray's Suit, Glove and Boots alone; I used its Corrosive payments to scrap a Tag Team and a Hit 'n Run. Monster 5-4 and the Hallway took two free cards each. The Authorities at 12 and 12 paid four Good Stuff and one Bad Stuff. Comrade Black (Heavy, 20 and 13) was the tight one: Overdrive, Duct Tape paid with the Cutting Torch, and Emergency Breaker paid with the Riot Shield, scrapping a Boots, for 21 and 14.

**The Roof (turn 34).** Fresh hands, no Holding items at the start. Quick Vault drew the Suit, the Battery drew a Glove and made Gray's Duct Tape free, Brute Recycle fetched It Pays To Be Reckless. 17 and 16 against 15 and 15.

## Notes

1. `[agent]` log line 78: "Level Up scrap: I meant to scrap the Duck Under in my discard pile and keep the one in hand, but 'choose Duck Under' took the copy from my hand. The CLI gave no way to say which copy or which zone."

   The Level Up scrap prompt lists hand, discard and play zone names in one flat list. The Electric Surge Suit's Exhaust prompt does offer `choose hand <Name>` and `choose discard <Name>`. The Level Up and "may Scrap" prompts do not say so. It happened again on turn 5 with a Charge. It cost nothing here because the hand refills.

2. `[agent]` log line 542: "Pivot's 'next card Red plays costs 1 fewer' was used up by Fast Follow, which was already free. I played them in the wrong order; the text is clear, but nothing on the table showed the discount was pending or spent until the Heavy Pockets was refused."

   The engine matches the card text. The table does show `cost 0 (printed 1)` on Red's cards while the discount is live, which I saw later on turn 10. Question for the designer: should a discount be spent by a card that is already free? `for free` "overrides all other cost modifiers", which could be read either way.

3. `[agent]` log line 849: "Covering Fire was in play. Red played Overdrive and got the draw offer; Red played Corrosive Acid (paid Duct Tape) and no draw was offered; Red played the Scanner and the offer came back. Covering Fire says 'Every time Red plays a card this turn'. The log also printed no 'Red plays Corrosive Acid' line. Expected a draw for the Acid."

   Covering Fire reads "Every time Red plays a card this turn, you may draw 1 card." Corrosive Acid reads "Play: Exhaust 1 card from the top of your deck. Scrap this card." The rulebook says "Resolve effects triggered by playing or paying for a card after that card's own text." Read that way the Acid was played, then scrapped itself, and Covering Fire should still see a play. The CLI offered no draw. I could not settle from the rulebook whether a card that scraps itself as it resolves still counts as played. This is the one suspected engine mismatch in the run. Related and unchecked: whether the Acid counted for In Step and for It Pays To Be Reckless on the same turn (the pool arithmetic says its Exhaust did count for It Pays To Be Reckless).

4. `[agent]` log line 980: "Floor 4, Laser Grid. Gray's hand is four Holding items and a Riot Shield with nothing to pay for it, so Gray draws nothing and plays nothing; Red's hand is two Holding items and three cards. The passive pool is Oomph 12, Scramble 9 before anyone plays. The Sexy Blob needs Oomph 20 and I cannot see 8 more. I am spending this turn dumping Red's Boots and bottoming a Reckless Swing with Heavy Pockets just to free hand slots for next turn."

   This is the shape finding of the run. "Cards you don't spend stay in your hand" plus "draw up to five" plus free Holding items means a hand can fill with items that give stats and never leave. Gray drew no card on turns 23, 24, 25, 26, 32 and 33. The game was still being won, but one player had no decisions. Playing a Power Glove gives the same Oomph 3 as holding it, so the only way to unclog was to give the stats up next turn.

5. `[agent]` log line 1247: "Before Comrade Black. Passive pool is Oomph 15, Scramble 9 from eight Holding items across both hands. Black wants 20 and 13. A Flee here would discard all eight under this rule set, so I am counting hard before going in; the other choice is Monster 5-2, which is Toxic and wants Scramble 14."

   Correction: seven Holding items, not eight (Gray: Boots, Suit, three Gloves; Red: Glove, Boots). This is where the Flee rule was felt. Under the rulebook as printed a Flee here would cost Exhaust 1 and a Bad Stuff each and I would have gone in without counting.

6. `[agent]` log line 1265: "Emergency Breaker's 'Scrap 1 card from your hand' is forced, and Gray's hand was only Holding items, so it cost a Springy Boots for good. The rulebook's Scrap keyword does not say whether a bare 'Scrap 1 card' is a may."

   The rulebook defines `Scrap` and `may Scrap a card from your hand or discard pile`. Emergency Breaker and Break Through print "Scrap 1 card from your hand" with no "may". The CLI forces it. That matches the plain text. Question for the designer: is a forced scrap with an empty hand a no-op, and is that intended as the way to play Breaker for free?

7. `[agent]` log line 1318: "The Roof at 15 and 15 fell on the first turn from two fresh five-card hands: Oomph 17, Scramble 16, with a Heavy Pockets and an Emergency Breaker still unplayed. It asked less than Comrade Black (20 and 13) one turn earlier."

   The Roof was the easiest stairwell since Floor 3 for this pair of decks. The Floor 5 Ambush room (12 and 12, Heavy) asked almost as much from fresh hands and cost nine Exhausts.

Not written down in the run, seen in the log:

- Riot Shield played in Monster 5-4 (Draining) came back to hand. "If the room is Cleared, return this card to your hand at the end of the Outcome phase" comes before Cleanup, so that reads as right. Flagging it only because Draining says cards played here are Exhausted.
- Corrosive Acid's "At Turn Start, Exhaust 1" offered the Acid itself as the card to Exhaust (turn 32). I did not take it. Question: is Exhausting the Bad Stuff to its own trigger intended?
- The Authorities resolved "Scramble 12: Gray Levels Up. Red gets Bad Stuff" and the 12 and 12 line together. With both stats at 12 the first challenge's lower line always wins, so "Oomph 12: Red Levels Up" can only resolve when Scramble is under 12.

## What the run showed

1. Under p-roof-half this seed was won without a Flee and without a close call until the last stairwell. The Roof at 15 and 15 was not a boss; Comrade Black at 20 and 13 was.
2. Holding Good Stuff ran the game from Floor 3. It gave a standing pool that met rooms with no cards played and it froze Gray's hand. Whether the Flee rule is a fair price for that could not be tested, because the standing pool is also what stops you fleeing.
3. Level Ups stopped mattering halfway. Gray's reward pool showed the same few cards in rotation and I passed on most of Floors 3 to 5. Good Stuff was the reward I routed for.

## The CLI as a playtest tool

Friction, worst first:

1. A room name with a space must be quoted; `choose Security Turnstile` was refused with "Turnstile matches nothing eligible", which reads as if the room were not there. `choose Gray reward pool` works unquoted, so the two prompts behave differently.
2. Scrap and Level Up prompts give no way to pick a copy by zone, and do not show which names are in hand and which in discard (note 1).
3. The Corrosive Acid play printed no "Red plays" line, so the log does not show it was played (note 3).
4. After `flip`, when a "Turn Start" Exhaust is pending, the revealed rooms are not printed until the Exhaust is answered, and then only as names; I needed `show --table` to read them.
5. `live` leaves out the play zone, so the number dips mid-turn and looked like lost cards until I worked it out.
6. An answer sent to no prompt (`choose 1` after the Acid, `choose none` on turn 19) is refused cleanly but prints the whole move list.
7. The move list after every play is long with five cards in each hand. I filtered it out with grep for most of the run.

What it got right: `card --ruleset` and `rules --ruleset` made the proposal readable before the first move. The stat pool line after every play made counting easy. `cost 0 (printed 1)` on discounted cards is clear once seen. Refusals changed nothing. The replay of the copied run file matched.

## Candidate issues

Engine mismatches:

- Covering Fire did not trigger on Corrosive Acid being played (note 3). Check whether a card that scraps itself in its own Play text counts as "played" for Covering Fire, In Step, Rhythm and Bruise, Set 'Em Up.

Rulebook questions:

- Does a "next card costs 1 fewer" effect get spent on a card that is already free (note 2)?
- Is a bare "Scrap 1 card from your hand" forced, and what happens with no other card in hand (note 6)?
- May a Bad Stuff card be chosen as the card Exhausted by its own "At Turn Start, Exhaust 1"?
- Draining and Riot Shield: confirm the Shield returns.
- Rule set text: "when you Flee, discard your hand ... Bad Stuff included" is clear. It does not say whether Holding effects still count at Outcome on the fleeing turn; they should, since the discard is at Cleanup, but say so.

Shape that holds regardless of tuning:

- Hand clog from Holding items: one player with no draw and no play for several turns in a row (note 4).
- A standing pool from Holding items clears low rooms with no cards played (turns 24, 29).
- With no Flee, the Flee rule was never exercised. A probe of that rule needs a seed or a policy that flees.
- 34 turns, 27 with both characters playing. Turn count is well under the skill's 60.

Card observations for a later re-tune:

- Power Glove, Springy Boots, Electric Surge Suit: free, permanent, and stack. Ten were taken across the run.
- Gray's reward pool repeated One Man's Junk, Catch Your Breath, I'll Take That; 22 Level Ups were skipped in all, 20 of them on Floors 3 to 5.
- The Roof at x0.5 (15 and 15) is below Comrade Black at x0.8 (20 and 13) and below what Floor 5 fresh hands made (14 and 12 on turn 28, 17 and 16 on turn 34).
- Crowbar's extra Good Stuff paid out three times.

## Appendix

Output of `bin/nvu replay design/lab/checks/blind-playtests/p-roof-half-770004.json`, verbatim.

```
   1. Floor 1 is built: 7 rooms.
   2. Turn Start phase starts.
   3. Revealed: Ventilation Shaft, Gross Thing, Security Turnstile.
   4. You are in: Security Turnstile.
   5. To the bottom of the Floor deck: Ventilation Shaft, Gross Thing.
   6. Red draws Charge.
   7. Red draws Charge.
   8. Red draws Shove.
   9. Red draws Overdrive.
  10. Red draws Overdrive.
  11. Gray draws Pick The Lock.
  12. Gray draws Work The Angles.
  13. Gray draws Peek Around Corner.
  14. Gray draws Pick The Lock.
  15. Gray draws Duck Under.
  16. Turn Start phase ends.
  17. Play phase starts.
  18. Red plays Overdrive.
  19. Overdrive triggers: Red Exhausts Shove.
  20. Red pays with Charge, discarding it.
  21. Red plays Shove.
  22. Gray pays with Work The Angles, discarding it.
  23. Gray plays Peek Around Corner.
  24. Peek Around Corner triggers: Gray draws Pick The Lock.
  25. Gray pays with Duck Under, Pick The Lock, discarding them.
  26. Gray plays Pick The Lock.
  27. Play phase ends.
  28. Outcome phase starts.
  29. Scramble 5 met — Gray Levels Up.
  30. Oomph 5 met — Red Levels Up.
  31. Security Turnstile is Cleared.
  32. Security Turnstile triggers: Red Levels Up and reveals Second Wind, Fast Follow, Junk Launcher.
  33. Red takes Fast Follow for their Level Up.
  34. Shove is Scrapped.
  35. Security Turnstile triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, Sharing Is Caring.
  36. Gray takes Covering Fire for their Level Up.
  37. Work The Angles is Scrapped.
  38. Outcome phase ends.
  39. Cleanup phase starts.
  40. Red discards Overdrive from their play zone.
  41. Gray discards Peek Around Corner from their play zone.
  42. Gray discards Pick The Lock from their play zone.
  43. Cleanup phase ends.
  44. — end of turn 1 —
  45. Turn Start phase starts.
  46. Revealed: Puzzle Room, Regular Room...OF DOOM, The Sentry Drone.
  47. You are in: Regular Room...OF DOOM.
  48. To the bottom of the Floor deck: The Sentry Drone, Puzzle Room.
  49. Red draws Charge.
  50. Red draws Lean In.
  51. Red draws Shove.
  52. Gray draws Duck Under.
  53. Gray draws Peek Around Corner.
  54. Gray draws Pick The Lock.
  55. Gray draws Duck Under.
  56. Turn Start phase ends.
  57. Play phase starts.
  58. Red pays with Lean In, Shove, discarding them.
  59. Red plays Charge.
  60. Gray pays with Duck Under, Peek Around Corner, discarding them.
  61. Gray plays Pick The Lock.
  62. Play phase ends.
  63. Outcome phase starts.
  64. Oomph 4 and Scramble 4 met — Both players Level Up.
  65. Regular Room...OF DOOM is Cleared.
  66. Regular Room...OF DOOM triggers: Gray Levels Up and reveals Hack the Doors, Pack Mule, One Man's Junk.
  67. Regular Room...OF DOOM triggers: Red Levels Up and reveals Set 'Em Up, Momentum Shift, Break Through.
  68. Gray takes Hack the Doors for their Level Up.
  69. Duck Under is Scrapped.
  70. Red takes Momentum Shift for their Level Up.
  71. Lean In is Scrapped.
  72. Outcome phase ends.
  73. Cleanup phase starts.
  74. Red discards Charge from their play zone.
  75. Gray discards Pick The Lock from their play zone.
  76. Cleanup phase ends.
  77. — end of turn 2 —
  78. NOTE — Level Up scrap: I meant to scrap the Duck Under in my discard pile and keep the one in hand, but 'choose Duck Under' took the copy from my hand. The CLI gave no way to say which copy or which zone.
  79. Turn Start phase starts.
  80. Revealed: Tunnel of Rubble, Ventilation Shaft, Gross Thing.
  81. You are in: Tunnel of Rubble.
  82. To the bottom of the Floor deck: Ventilation Shaft, Gross Thing.
  83. Red draws Shove.
  84. Red draws Charge.
  85. Red draws Overdrive.
  86. Gray draws Pick The Lock.
  87. Gray draws Duck Under.
  88. Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
  89. Gray draws Pick The Lock.
  90. Gray draws Duck Under.
  91. Turn Start phase ends.
  92. Play phase starts.
  93. Red pays with Shove, Charge, discarding them.
  94. Red plays Charge.
  95. Gray pays with Duck Under, Duck Under, discarding them.
  96. Gray plays Pick The Lock.
  97. Play phase ends.
  98. Outcome phase starts.
  99. Oomph 4 and Scramble 4 met — Both players Level Up.
 100. Tunnel of Rubble is Cleared.
 101. Tunnel of Rubble triggers: Red Levels Up and reveals Tag Team, Fast Follow, Zen Mode.
 102. Tunnel of Rubble triggers: Gray Levels Up and reveals Pivot, Quick Vault, One Man's Junk.
 103. Red takes Fast Follow for their Level Up.
 104. Shove is Scrapped.
 105. Gray takes Pivot for their Level Up.
 106. Duck Under is Scrapped.
 107. Outcome phase ends.
 108. Cleanup phase starts.
 109. Red discards Charge from their play zone.
 110. Gray discards Pick The Lock from their play zone.
 111. Cleanup phase ends.
 112. — end of turn 3 —
 113. Turn Start phase starts.
 114. Revealed: The Sentry Drone, Puzzle Room, Ventilation Shaft.
 115. You are in: Ventilation Shaft.
 116. To the bottom of the Floor deck: The Sentry Drone, Puzzle Room.
 117. Red's deck is empty — the discard pile shuffles in to make a new one (9 cards).
 118. Red draws Charge.
 119. Red draws Momentum Shift.
 120. Red draws Charge.
 121. Gray draws Pick The Lock.
 122. Gray draws Peek Around Corner.
 123. Gray draws Duck Under.
 124. Turn Start phase ends.
 125. Play phase starts.
 126. Red pays with Charge, Overdrive, discarding them.
 127. Red plays Charge.
 128. Gray pays with Duck Under, Peek Around Corner, discarding them.
 129. Gray plays Pick The Lock.
 130. Play phase ends.
 131. Outcome phase starts.
 132. Oomph 4 and Scramble 4 met — Both players Level Up.
 133. Ventilation Shaft is Cleared.
 134. Ventilation Shaft triggers: Red Levels Up and reveals Rhythm & Bruise, Cross Punch, Reckless Swing.
 135. Ventilation Shaft triggers: Gray Levels Up and reveals Hack the Doors, I'll Take That, Pivot.
 136. Red takes Reckless Swing for their Level Up.
 137. Charge is Scrapped.
 138. Gray takes Pivot for their Level Up.
 139. Duck Under is Scrapped.
 140. Outcome phase ends.
 141. Cleanup phase starts.
 142. Red discards Charge from their play zone.
 143. Gray discards Pick The Lock from their play zone.
 144. Cleanup phase ends.
 145. — end of turn 4 —
 146. Turn Start phase starts.
 147. Revealed: Gross Thing, The Sentry Drone, Puzzle Room.
 148. You are in: Puzzle Room.
 149. To the bottom of the Floor deck: Gross Thing, The Sentry Drone.
 150. Red draws Charge.
 151. Red draws Charge.
 152. Red draws Fast Follow.
 153. Gray draws Pick The Lock.
 154. Gray draws Covering Fire.
 155. Gray draws Peek Around Corner.
 156. Turn Start phase ends.
 157. Play phase starts.
 158. Gray pays with Pick The Lock, discarding it.
 159. Gray plays Peek Around Corner.
 160. Peek Around Corner triggers: Gray draws Hack the Doors.
 161. Red plays Fast Follow.
 162. Gray pays with Pick The Lock, Covering Fire, discarding them.
 163. Gray plays Pick The Lock.
 164. Play phase ends.
 165. Outcome phase starts.
 166. Oomph 3 and Scramble 5 met — Both players Level Up.
 167. Puzzle Room is Cleared.
 168. Puzzle Room triggers: Gray Levels Up and reveals In Step, Catch Your Breath, I Know Kung Fu.
 169. Puzzle Room triggers: Red Levels Up and reveals Reckless Swing, Rhythm & Bruise, Second Wind.
 170. Gray takes I Know Kung Fu for their Level Up.
 171. Peek Around Corner is Scrapped.
 172. Red takes Reckless Swing for their Level Up.
 173. Charge is Scrapped.
 174. Outcome phase ends.
 175. Cleanup phase starts.
 176. Red discards Fast Follow from their play zone.
 177. Gray discards Peek Around Corner from their play zone.
 178. Gray discards Pick The Lock from their play zone.
 179. Cleanup phase ends.
 180. — end of turn 5 —
 181. Turn Start phase starts.
 182. Revealed: Gross Thing, The Sentry Drone.
 183. You are in: Gross Thing.
 184. To the bottom of the Floor deck: The Sentry Drone.
 185. Red draws Shove.
 186. Red draws Fast Follow.
 187. Gray's deck is empty — the discard pile shuffles in to make a new one (11 cards).
 188. Gray draws Duck Under.
 189. Gray draws Pick The Lock.
 190. Gray draws Pick The Lock.
 191. Gray draws Pick The Lock.
 192. Turn Start phase ends.
 193. Play phase starts.
 194. Gray pays with Pick The Lock, discarding it.
 195. Gray plays Hack the Doors.
 196. Hack the Doors triggers: A look at the Gray reward pool: Quick Vault, Synergy Link, In Step.
 197. Hack the Doors triggers: Gray moves In Step to the bottom of the Gray reward pool.
 198. Gray pays with Pick The Lock, discarding it.
 199. Gray plays Duck Under.
 200. Red plays Fast Follow.
 201. Red pays with Charge, discarding it.
 202. Red plays Shove.
 203. Play phase ends.
 204. Outcome phase starts.
 205. Oomph 5 met — Red gets Good Stuff.
 206. Scramble 5 met — Gray Levels Up.
 207. Gross Thing is Cleared.
 208. Gross Thing triggers: Red reveals Good Stuff: Duct Tape & Wire, Power Glove, A Pair Of Stitch-Em-Ups.
 209. Red gets Power Glove.
 210. Red takes Power Glove into hand.
 211. Gross Thing triggers: Gray Levels Up and reveals Quick Vault, Synergy Link, Synergy Link.
 212. Gray takes Synergy Link for their Level Up.
 213. Duck Under is Scrapped.
 214. Outcome phase ends.
 215. Cleanup phase starts.
 216. Red discards Fast Follow from their play zone.
 217. Red discards Shove from their play zone.
 218. Gray discards Hack the Doors from their play zone.
 219. Cleanup phase ends.
 220. — end of turn 6 —
 221. Turn Start phase starts.
 222. You are in: The Sentry Drone.
 223. Red draws Overdrive.
 224. Red's deck is empty — the discard pile shuffles in to make a new one (8 cards).
 225. Red draws Overdrive.
 226. Gray draws Pivot.
 227. Gray draws Pivot.
 228. Gray draws I Know Kung Fu.
 229. Gray draws Pick The Lock.
 230. Turn Start phase ends.
 231. Play phase starts.
 232. Gray pays with Pick The Lock, discarding it.
 233. Gray plays I Know Kung Fu.
 234. Play phase ends.
 235. Outcome phase starts.
 236. Oomph 8 met — Ascend, and both players Level Up.
 237. The Sentry Drone is Cleared.
 238. The Sentry Drone triggers: Gray Levels Up and reveals Hit 'n Run, Hit 'n Run, Catch Your Breath.
 239. The Sentry Drone triggers: Red Levels Up and reveals Cross Punch, Bull Rush, Bull Rush.
 240. Gray takes Hit 'n Run for their Level Up.
 241. Pick The Lock is Scrapped.
 242. Red takes Bull Rush for their Level Up.
 243. Outcome phase ends.
 244. Cleanup phase starts.
 245. Gray discards I Know Kung Fu from their play zone.
 246. Cleanup phase ends.
 247. — end of turn 7 —
 248. Floor 1 is clear.
 249. Red shuffles 7 cards back in.
 250. Gray shuffles 9 cards back in.
 251. Floor 2 is built: 7 rooms.
 252. Turn Start phase starts.
 253. Revealed: Regular Monster 2, Dark Room, Automated Defense Turret.
 254. You are in: Regular Monster 2.
 255. To the bottom of the Floor deck: Automated Defense Turret, Dark Room.
 256. Red draws Shove.
 257. Red draws Power Glove.
 258. Red draws Reckless Swing.
 259. Red draws Momentum Shift.
 260. Red draws Fast Follow.
 261. Gray draws Peek Around Corner.
 262. Gray draws Covering Fire.
 263. Gray draws Pivot.
 264. Gray draws Hit 'n Run.
 265. Gray draws Pick The Lock.
 266. Turn Start phase ends.
 267. Play phase starts.
 268. Gray pays with Peek Around Corner, discarding it.
 269. Gray plays Covering Fire.
 270. Red plays Fast Follow.
 271. Covering Fire triggers: Gray draws Pick The Lock.
 272. Red pays with Shove, discarding it.
 273. Red plays Momentum Shift.
 274. Momentum Shift triggers: Red draws Shove.
 275. Momentum Shift triggers: Red draws Charge.
 276. Momentum Shift triggers: Red Exhausts Shove.
 277. Covering Fire triggers: Gray draws Pivot.
 278. Gray pays with Pick The Lock, Hit 'n Run, discarding them.
 279. Gray plays Pivot.
 280. Red pays with Reckless Swing, discarding it.
 281. Red plays Charge.
 282. Covering Fire triggers: Gray draws Hack the Doors.
 283. Gray pays with Pick The Lock, Hack the Doors, discarding them.
 284. Gray plays Pivot.
 285. Play phase ends.
 286. Outcome phase starts.
 287. Oomph 8 and Scramble 8 met — Both players Level Up.
 288. Regular Monster 2 is Cleared.
 289. Regular Monster 2 triggers: Red Levels Up and reveals Tag Team, Heavy Pockets, Brute Recycle.
 290. Regular Monster 2 triggers: Gray Levels Up and reveals Covering Fire, Sharing Is Caring, I'll Take That.
 291. Red takes Heavy Pockets for their Level Up.
 292. Charge is Scrapped.
 293. Gray takes Covering Fire for their Level Up.
 294. Peek Around Corner is Scrapped.
 295. Outcome phase ends.
 296. Cleanup phase starts.
 297. Red discards Fast Follow from their play zone.
 298. Red discards Momentum Shift from their play zone.
 299. Gray discards Covering Fire from their play zone.
 300. Gray discards Pivot from their play zone.
 301. Gray discards Pivot from their play zone.
 302. Cleanup phase ends.
 303. — end of turn 8 —
 304. Turn Start phase starts.
 305. Revealed: Overgrown Hydroponics Bay, Gears & Glitch, Room 1-3.
 306. You are in: Room 1-3.
 307. To the bottom of the Floor deck: Overgrown Hydroponics Bay, Gears & Glitch.
 308. Red draws Charge.
 309. Red draws Overdrive.
 310. Red draws Bull Rush.
 311. Gray draws Pick The Lock.
 312. Gray draws Pick The Lock.
 313. Gray draws I Know Kung Fu.
 314. Gray draws Synergy Link.
 315. Turn Start phase ends.
 316. Play phase starts.
 317. Red pays with Charge, discarding it.
 318. Red plays Bull Rush.
 319. Gray pays with I Know Kung Fu, discarding it.
 320. Gray plays Synergy Link.
 321. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
 322. Synergy Link triggers: Gray draws Pick The Lock.
 323. Synergy Link triggers: Gray draws Hit 'n Run.
 324. Gray pays with Pick The Lock, discarding it.
 325. Gray plays Hit 'n Run.
 326. Play phase ends.
 327. Outcome phase starts.
 328. Oomph 4 and Scramble 7 met — Both players Level Up.
 329. Room 1-3 is Cleared.
 330. Room 1-3 triggers: Red Levels Up and reveals Heavy Pockets, Brute Recycle, Break Through.
 331. Room 1-3 triggers: Gray Levels Up and reveals Pack Mule, One Man's Junk, One Man's Junk.
 332. Red takes Heavy Pockets for their Level Up.
 333. Charge is Scrapped.
 334. Gray takes Pack Mule for their Level Up.
 335. Pick The Lock is Scrapped.
 336. Outcome phase ends.
 337. Cleanup phase starts.
 338. Red discards Bull Rush from their play zone.
 339. Gray discards Synergy Link from their play zone.
 340. Gray discards Hit 'n Run from their play zone.
 341. Cleanup phase ends.
 342. — end of turn 9 —
 343. Turn Start phase starts.
 344. Revealed: Maintenance, Automated Defense Turret, Dark Room.
 345. You are in: Maintenance.
 346. To the bottom of the Floor deck: Automated Defense Turret, Dark Room.
 347. Red draws Reckless Swing.
 348. Red draws Overdrive.
 349. Red draws Fast Follow.
 350. Gray draws Pivot.
 351. Gray draws I Know Kung Fu.
 352. Gray draws Covering Fire.
 353. Gray draws Hack the Doors.
 354. Turn Start phase ends.
 355. Play phase starts.
 356. Gray pays with Pick The Lock, Covering Fire, discarding them.
 357. Gray plays Pivot.
 358. Gray pays with I Know Kung Fu, discarding it.
 359. Gray plays Hack the Doors.
 360. Hack the Doors triggers: A look at the Gray reward pool: Quick Vault, Hack the Doors, I'll Take That.
 361. Hack the Doors triggers: Gray moves I'll Take That to the bottom of the Gray reward pool.
 362. Play phase ends.
 363. Outcome phase starts.
 364. Oomph 7 met — Red Levels Up twice.
 365. Scramble 7 met — Gray Levels Up twice.
 366. Maintenance is Cleared.
 367. Maintenance triggers: Gray Levels Up and reveals Hack the Doors, Quick Vault, Catch Your Breath.
 368. Gray takes Quick Vault for their Level Up.
 369. Pick The Lock is Scrapped.
 370. Maintenance triggers: Gray Levels Up and reveals In Step, In Step, Quick Vault.
 371. Gray takes In Step for their Level Up.
 372. Maintenance triggers: Red Levels Up and reveals Fast Follow, Momentum Shift, Set 'Em Up.
 373. Red takes Fast Follow for their Level Up.
 374. Shove is Scrapped.
 375. Maintenance triggers: Red Levels Up and reveals Reckless Swing, Junk Launcher, It Pays To Be Reckless.
 376. Red takes It Pays To Be Reckless for their Level Up.
 377. Outcome phase ends.
 378. Cleanup phase starts.
 379. Gray discards Pivot from their play zone.
 380. Gray discards Hack the Doors from their play zone.
 381. Cleanup phase ends.
 382. — end of turn 10 —
 383. Turn Start phase starts.
 384. Revealed: Overgrown Hydroponics Bay, Gears & Glitch, Automated Defense Turret.
 385. You are in: Automated Defense Turret.
 386. To the bottom of the Floor deck: Gears & Glitch, Overgrown Hydroponics Bay.
 387. Gray draws Pivot.
 388. Gray draws Pick The Lock.
 389. Gray draws Covering Fire.
 390. Gray's deck is empty — the discard pile shuffles in to make a new one (10 cards).
 391. Gray draws Covering Fire.
 392. Gray draws I Know Kung Fu.
 393. Turn Start phase ends.
 394. Play phase starts.
 395. Gray pays with Covering Fire, discarding it.
 396. Gray plays Covering Fire.
 397. Red plays Fast Follow.
 398. Covering Fire triggers: Gray draws Quick Vault.
 399. Red plays Overdrive.
 400. Overdrive triggers: Red Exhausts Overdrive.
 401. Covering Fire triggers: Gray draws Hack the Doors.
 402. Gray plays Quick Vault.
 403. Quick Vault triggers: Gray draws Pack Mule.
 404. Quick Vault triggers: Gray draws In Step.
 405. Gray pays with Pick The Lock, discarding it.
 406. Gray plays I Know Kung Fu.
 407. Gray pays with In Step, discarding it.
 408. Gray plays Hack the Doors.
 409. Hack the Doors triggers: A look at the Gray deck: Pivot, Synergy Link, Hit 'n Run.
 410. I Know Kung Fu triggers: Gray draws Synergy Link.
 411. Gray pays with Pack Mule, discarding it.
 412. Gray plays Synergy Link.
 413. Synergy Link triggers: Gray draws Hit 'n Run.
 414. Synergy Link triggers: Gray draws Pivot.
 415. I Know Kung Fu triggers: Gray draws Pick The Lock.
 416. Gray pays with Pick The Lock, discarding it.
 417. Gray plays Hit 'n Run.
 418. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (5 cards).
 419. I Know Kung Fu triggers: Gray draws Covering Fire.
 420. Play phase ends.
 421. Outcome phase starts.
 422. Scramble 8 met — Both players get Good Stuff.
 423. Oomph 10 met — Both players may Scrap a card from their hand or discard pile.
 424. Automated Defense Turret is Cleared.
 425. Automated Defense Turret triggers: Gray reveals Good Stuff: Crowbar, Cutting Torch, Scrap Magnet.
 426. Automated Defense Turret triggers: Red reveals Good Stuff: Scrap Magnet, High-Frequency Scanner, Crowbar.
 427. Gray gets Crowbar.
 428. Gray takes Crowbar into hand.
 429. Red gets High-Frequency Scanner.
 430. Red takes High-Frequency Scanner into hand.
 431. Outcome phase ends.
 432. Cleanup phase starts.
 433. Red discards Fast Follow from their play zone.
 434. Red discards Overdrive from their play zone.
 435. Gray discards Covering Fire from their play zone.
 436. Gray discards Quick Vault from their play zone.
 437. Gray discards I Know Kung Fu from their play zone.
 438. Gray discards Hack the Doors from their play zone.
 439. Gray discards Synergy Link from their play zone.
 440. Gray discards Hit 'n Run from their play zone.
 441. Cleanup phase ends.
 442. — end of turn 11 —
 443. Turn Start phase starts.
 444. Revealed: Dark Room, Gears & Glitch, Overgrown Hydroponics Bay.
 445. You are in: Overgrown Hydroponics Bay.
 446. To the bottom of the Floor deck: Gears & Glitch, Dark Room.
 447. Red's deck is empty — the discard pile shuffles in to make a new one (10 cards).
 448. Red draws Reckless Swing.
 449. Gray draws Pick The Lock.
 450. Turn Start phase ends.
 451. Play phase starts.
 452. High-Frequency Scanner triggers: A look at the Good Stuff pool: Overcharged Battery, Springy Boots, Stim Pack.
 453. Gray pays with Pick The Lock, discarding it.
 454. Gray plays Covering Fire.
 455. Red plays Overdrive.
 456. Overdrive triggers: Red Exhausts Overdrive.
 457. Covering Fire triggers: Gray draws Pack Mule.
 458. Red plays High-Frequency Scanner.
 459. Covering Fire triggers: Gray draws In Step.
 460. Red pays with Reckless Swing, discarding it.
 461. Red plays Reckless Swing.
 462. Reckless Swing triggers: Red Exhausts Fast Follow.
 463. Covering Fire triggers: Gray draws Pick The Lock.
 464. Gray plays Crowbar.
 465. Gray pays with Pick The Lock, discarding it.
 466. Gray plays Pack Mule.
 467. Gray pays with Pivot, Pivot, discarding them.
 468. Gray plays In Step.
 469. Play phase ends.
 470. Outcome phase starts.
 471. Scramble 11 met — Both players get Good Stuff.
 472. Overgrown Hydroponics Bay is Cleared.
 473. Overgrown Hydroponics Bay triggers: Gray reveals Good Stuff: Stim Pack, Overcharged Battery, Springy Boots.
 474. Overgrown Hydroponics Bay triggers: Red reveals Good Stuff: Power Glove, Scrap Magnet, Duct Tape & Wire.
 475. Gray gets Springy Boots.
 476. Gray takes Springy Boots into hand.
 477. Red gets Duct Tape & Wire.
 478. Red takes Duct Tape & Wire into hand.
 479. Crowbar triggers: Gray reveals Good Stuff: Pocket Dynamo, Automated Salvage Kit, Stim Pack.
 480. Gray gets Pocket Dynamo.
 481. Gray takes Pocket Dynamo into hand.
 482. Outcome phase ends.
 483. Cleanup phase starts.
 484. Red discards Overdrive from their play zone.
 485. Red discards High-Frequency Scanner from their play zone.
 486. Red discards Reckless Swing from their play zone.
 487. Gray discards Covering Fire from their play zone.
 488. Gray discards Crowbar from their play zone.
 489. Gray discards Pack Mule from their play zone.
 490. Gray discards In Step from their play zone.
 491. Cleanup phase ends.
 492. — end of turn 12 —
 493. Turn Start phase starts.
 494. Revealed: Gears & Glitch, Dark Room.
 495. You are in: Dark Room.
 496. To the bottom of the Floor deck: Gears & Glitch.
 497. Red draws Heavy Pockets.
 498. Red draws Bull Rush.
 499. Gray's deck is empty — the discard pile shuffles in to make a new one (14 cards).
 500. Gray draws Pick The Lock.
 501. Gray draws Pivot.
 502. Turn Start phase ends.
 503. Play phase starts.
 504. Red pays with Bull Rush, discarding it.
 505. Red plays Duct Tape & Wire.
 506. Gray plays Pocket Dynamo.
 507. Pocket Dynamo triggers: Gray draws Quick Vault.
 508. Gray plays Quick Vault.
 509. Quick Vault triggers: Gray draws I Know Kung Fu.
 510. Quick Vault triggers: Gray draws Synergy Link.
 511. Gray pays with Pick The Lock, discarding it.
 512. Gray plays Synergy Link.
 513. Synergy Link triggers: Gray draws Covering Fire.
 514. Synergy Link triggers: Gray draws Hack the Doors.
 515. Play phase ends.
 516. Outcome phase starts.
 517. Scramble 12 met — Both players Level Up.
 518. Dark Room is Cleared.
 519. Dark Room triggers: Red Levels Up and reveals Junk Launcher, Second Wind, Break Through.
 520. Dark Room triggers: Gray Levels Up and reveals Synergy Link, Hit 'n Run, Catch Your Breath.
 521. Red declines to take a Level Up card.
 522. Gray takes Synergy Link for their Level Up.
 523. Pick The Lock is Scrapped.
 524. Outcome phase ends.
 525. Cleanup phase starts.
 526. Red discards Duct Tape & Wire from their play zone.
 527. Gray discards Pocket Dynamo from their play zone.
 528. Gray discards Quick Vault from their play zone.
 529. Gray discards Synergy Link from their play zone.
 530. Cleanup phase ends.
 531. — end of turn 13 —
 532. Turn Start phase starts.
 533. You are in: Gears & Glitch.
 534. Red draws Heavy Pockets.
 535. Red draws Momentum Shift.
 536. Red draws Fast Follow.
 537. Turn Start phase ends.
 538. Play phase starts.
 539. Gray pays with I Know Kung Fu, Covering Fire, discarding them.
 540. Gray plays Pivot.
 541. Red plays Fast Follow.
 542. NOTE — Pivot's 'next card Red plays costs 1 fewer' was used up by Fast Follow, which was already free. I played them in the wrong order; the text is clear, but nothing on the table showed the discount was pending or spent until the Heavy Pockets was refused.
 543. Red pays with Momentum Shift, discarding it.
 544. Red plays Heavy Pockets.
 545. Heavy Pockets triggers: Heavy Pockets goes to Red's deck.
 546. Play phase ends.
 547. Outcome phase starts.
 548. Oomph 12 met — Ascend, and both players Level Up.
 549. Oomph 7 and Scramble 7 met — Ascend; one player Levels Up, and the other may Scrap a card from their hand or discard pile.
 550. Gears & Glitch is Cleared.
 551. Gears & Glitch triggers: Red Levels Up and reveals Set 'Em Up, Tag Team, Zen Mode.
 552. Gears & Glitch triggers: Gray Levels Up and reveals Sharing Is Caring, I'll Take That, One Man's Junk.
 553. Red takes Tag Team for their Level Up.
 554. Gray declines to take a Level Up card.
 555. Gears & Glitch triggers: Red Levels Up and reveals Cross Punch, Rhythm & Bruise, Rhythm & Bruise.
 556. Red takes Rhythm & Bruise for their Level Up.
 557. Outcome phase ends.
 558. Cleanup phase starts.
 559. Red discards Fast Follow from their play zone.
 560. Red discards Heavy Pockets from their play zone.
 561. Gray discards Pivot from their play zone.
 562. Cleanup phase ends.
 563. — end of turn 14 —
 564. Floor 2 is clear.
 565. Red shuffles 16 cards back in.
 566. Gray shuffles 9 cards back in.
 567. Floor 3 is built: 7 rooms.
 568. Turn Start phase starts.
 569. Revealed: Mercenaries, Scrap Pile, Slimy Bio-Hazard Containment.
 570. You are in: Mercenaries.
 571. To the bottom of the Floor deck: Slimy Bio-Hazard Containment, Scrap Pile.
 572. Red draws Heavy Pockets.
 573. Red draws High-Frequency Scanner.
 574. Red draws Fast Follow.
 575. Red draws Fast Follow.
 576. Red draws Overdrive.
 577. Gray draws Crowbar.
 578. Gray draws Pivot.
 579. Gray draws Pocket Dynamo.
 580. Gray draws Quick Vault.
 581. Gray draws I Know Kung Fu.
 582. Turn Start phase ends.
 583. Play phase starts.
 584. High-Frequency Scanner triggers: A look at the Good Stuff pool: Salvaged Blueprint, Cutting Torch, Electric Surge Suit.
 585. Gray plays Quick Vault.
 586. Quick Vault triggers: Gray draws Hit 'n Run.
 587. Quick Vault triggers: Gray draws Springy Boots.
 588. Gray plays Crowbar.
 589. Red plays Fast Follow.
 590. Red plays Fast Follow.
 591. Gray plays Pocket Dynamo.
 592. Pocket Dynamo triggers: Gray draws Pivot.
 593. Gray pays with Pivot, discarding it.
 594. Gray plays I Know Kung Fu.
 595. Gray pays with Pivot, discarding it.
 596. Gray plays Hit 'n Run.
 597. I Know Kung Fu triggers: Gray draws Synergy Link.
 598. Play phase ends.
 599. Outcome phase starts.
 600. Oomph 15 met — Both players Level Up. Both players get Good Stuff.
 601. Mercenaries is Cleared.
 602. Mercenaries triggers: Red Levels Up and reveals Second Wind, Bull Rush, Cross Punch.
 603. Mercenaries triggers: Gray Levels Up and reveals One Man's Junk, I'll Take That, Catch Your Breath.
 604. Red takes Bull Rush for their Level Up.
 605. Gray declines to take a Level Up card.
 606. Mercenaries triggers: Gray reveals Good Stuff: Cutting Torch, Electric Surge Suit, Salvaged Blueprint.
 607. Mercenaries triggers: Red reveals Good Stuff: Duct Tape & Wire, Crowbar, Cutting Torch.
 608. Gray gets Electric Surge Suit.
 609. Gray takes Electric Surge Suit into hand.
 610. Red gets Duct Tape & Wire.
 611. Red takes Duct Tape & Wire into hand.
 612. Crowbar triggers: Gray reveals Good Stuff: Overcharged Battery, A Pair Of Stitch-Em-Ups, Pocket Dynamo.
 613. Gray gets Pocket Dynamo.
 614. Gray takes Pocket Dynamo into hand.
 615. Outcome phase ends.
 616. Cleanup phase starts.
 617. Red discards Fast Follow from their play zone.
 618. Red discards Fast Follow from their play zone.
 619. Gray discards Quick Vault from their play zone.
 620. Gray discards Crowbar from their play zone.
 621. Gray discards Pocket Dynamo from their play zone.
 622. Gray discards I Know Kung Fu from their play zone.
 623. Gray discards Hit 'n Run from their play zone.
 624. Cleanup phase ends.
 625. — end of turn 15 —
 626. Turn Start phase starts.
 627. Electric Surge Suit triggers: Gray Exhausts Hit 'n Run.
 628. Revealed: The Iron Sentinel, Gravity...Room, Crumbling Armory.
 629. You are in: Crumbling Armory.
 630. To the bottom of the Floor deck: The Iron Sentinel, Gravity...Room.
 631. Red draws Power Glove.
 632. Gray draws In Step.
 633. Turn Start phase ends.
 634. Play phase starts.
 635. High-Frequency Scanner triggers: A look at the Good Stuff pool: Overcharged Battery, Springy Boots, Power Glove.
 636. Red plays Overdrive.
 637. Overdrive triggers: Red Exhausts Reckless Swing.
 638. Gray pays with In Step, discarding it.
 639. Gray plays Synergy Link.
 640. Synergy Link triggers: Gray draws Hack the Doors.
 641. Synergy Link triggers: Gray draws Pack Mule.
 642. Gray plays Pocket Dynamo.
 643. Pocket Dynamo triggers: Gray draws Covering Fire.
 644. Gray pays with Covering Fire, discarding it.
 645. Gray plays Hack the Doors.
 646. Hack the Doors triggers: A look at the Gray reward pool: Hack the Doors, Quick Vault, In Step.
 647. Hack the Doors triggers: Gray moves Hack the Doors, In Step to the bottom of the Gray reward pool.
 648. Play phase ends.
 649. Outcome phase starts.
 650. Oomph 10 met — Both players get Good Stuff.
 651. Scramble 8 met — Both players Level Up.
 652. Crumbling Armory is Cleared.
 653. Crumbling Armory triggers: Gray Levels Up and reveals Quick Vault, Hit 'n Run, Catch Your Breath.
 654. Crumbling Armory triggers: Red Levels Up and reveals Tag Team, Brute Recycle, Break Through.
 655. Gray takes Quick Vault for their Level Up.
 656. Covering Fire is Scrapped.
 657. Red takes Tag Team for their Level Up.
 658. Crumbling Armory triggers: Gray reveals Good Stuff: Power Glove, Overcharged Battery, Springy Boots.
 659. Crumbling Armory triggers: Red reveals Good Stuff: Stim Pack, Duct Tape & Wire, Pocket Dynamo.
 660. Gray gets Springy Boots.
 661. Gray takes Springy Boots into hand.
 662. Red gets Duct Tape & Wire.
 663. Red takes Duct Tape & Wire into hand.
 664. Outcome phase ends.
 665. Cleanup phase starts.
 666. Red discards Overdrive from their play zone.
 667. Gray discards Synergy Link from their play zone.
 668. Gray discards Pocket Dynamo from their play zone.
 669. Gray discards Hack the Doors from their play zone.
 670. Cleanup phase ends.
 671. — end of turn 16 —
 672. Turn Start phase starts.
 673. Electric Surge Suit triggers: Gray Exhausts In Step.
 674. Revealed: Outrun The Laser, Slimy Bio-Hazard Containment, Scrap Pile.
 675. You are in: Outrun The Laser.
 676. To the bottom of the Floor deck: Slimy Bio-Hazard Containment, Scrap Pile.
 677. Gray draws Pick The Lock.
 678. Turn Start phase ends.
 679. Play phase starts.
 680. High-Frequency Scanner triggers: A look at the Red reward pool: Brute Recycle, Set 'Em Up, Momentum Shift.
 681. High-Frequency Scanner triggers: Red moves Set 'Em Up, Momentum Shift to the bottom of the Red reward pool.
 682. Gray pays with Pick The Lock, discarding it.
 683. Gray plays Pack Mule.
 684. Red plays High-Frequency Scanner.
 685. Play phase ends.
 686. Outcome phase starts.
 687. Scramble 14 met — Both players Level Up.
 688. Outrun The Laser is Cleared.
 689. Outrun The Laser triggers: Gray Levels Up and reveals I'll Take That, Sharing Is Caring, One Man's Junk.
 690. Outrun The Laser triggers: Red Levels Up and reveals Brute Recycle, Reckless Swing, Junk Launcher.
 691. Gray takes Sharing Is Caring for their Level Up.
 692. Pick The Lock is Scrapped.
 693. Red takes Reckless Swing for their Level Up.
 694. Outcome phase ends.
 695. Cleanup phase starts.
 696. Red discards High-Frequency Scanner from their play zone.
 697. Gray discards Pack Mule from their play zone.
 698. Cleanup phase ends.
 699. — end of turn 17 —
 700. Turn Start phase starts.
 701. Electric Surge Suit triggers: Gray Exhausts Sharing Is Caring.
 702. Revealed: The Iron Sentinel, Gravity...Room, Slimy Bio-Hazard Containment.
 703. You are in: Gravity...Room.
 704. To the bottom of the Floor deck: Slimy Bio-Hazard Containment, The Iron Sentinel.
 705. Red draws Overdrive.
 706. Gray draws Covering Fire.
 707. Gray draws Synergy Link.
 708. Turn Start phase ends.
 709. Play phase starts.
 710. Red plays Overdrive.
 711. Overdrive triggers: Red Exhausts Overdrive.
 712. Heavy triggers: Red Exhausts Shove.
 713. Play phase ends.
 714. Outcome phase starts.
 715. Oomph 8 and Scramble 8 met — Both players Level Up.
 716. Gravity...Room is Cleared.
 717. Gravity...Room triggers: Red Levels Up and reveals Break Through, Second Wind, Junk Launcher.
 718. Gravity...Room triggers: Gray Levels Up and reveals Catch Your Breath, I'll Take That, One Man's Junk.
 719. Red declines to take a Level Up card.
 720. Gray declines to take a Level Up card.
 721. Outcome phase ends.
 722. Cleanup phase starts.
 723. Red discards Overdrive from their play zone.
 724. Cleanup phase ends.
 725. — end of turn 18 —
 726. Turn Start phase starts.
 727. Electric Surge Suit triggers: Gray Exhausts Pack Mule.
 728. Revealed: Scrap Pile, Slimy Bio-Hazard Containment, The Iron Sentinel.
 729. You are in: Scrap Pile.
 730. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
 731. Red draws Duct Tape & Wire.
 732. Turn Start phase ends.
 733. Play phase starts.
 734. Red pays with Duct Tape & Wire, discarding it.
 735. Red plays Heavy Pockets.
 736. Heavy Pockets triggers: Duct Tape & Wire goes to Red's deck.
 737. Gray pays with Covering Fire, discarding it.
 738. Gray plays Synergy Link.
 739. Synergy Link triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (11 cards).
 740. Synergy Link triggers: Gray draws Quick Vault.
 741. Synergy Link triggers: Gray draws Pivot.
 742. Gray plays Quick Vault.
 743. Quick Vault triggers: Gray draws Hack the Doors.
 744. Quick Vault triggers: Gray draws Pivot.
 745. Play phase ends.
 746. Outcome phase starts.
 747. Scramble 15 met — Both players may Scrap a card from their hand or discard pile.
 748. Scrap Pile is Cleared.
 749. Outcome phase ends.
 750. Cleanup phase starts.
 751. Red discards Heavy Pockets from their play zone.
 752. Gray discards Synergy Link from their play zone.
 753. Gray discards Quick Vault from their play zone.
 754. Cleanup phase ends.
 755. — end of turn 19 —
 756. Turn Start phase starts.
 757. Electric Surge Suit triggers: Gray Exhausts Crowbar.
 758. Revealed: The Iron Sentinel, Slimy Bio-Hazard Containment.
 759. You are in: Slimy Bio-Hazard Containment.
 760. To the bottom of the Floor deck: The Iron Sentinel.
 761. Slimy Bio-Hazard Containment triggers: Gray gets Panic.
 762. Slimy Bio-Hazard Containment triggers: Gray takes Panic into hand.
 763. Slimy Bio-Hazard Containment triggers: Red gets Corrosive Acid.
 764. Slimy Bio-Hazard Containment triggers: Red takes Corrosive Acid into hand.
 765. Red draws Heavy Pockets.
 766. Red draws Bull Rush.
 767. Turn Start phase ends.
 768. Play phase starts.
 769. Gray pays with Hack the Doors, Pivot, discarding them.
 770. Gray plays Pivot.
 771. Red plays Bull Rush.
 772. Red pays with Duct Tape & Wire, discarding it.
 773. Red plays Heavy Pockets.
 774. Heavy Pockets triggers: Corrosive Acid goes to Red's deck.
 775. Play phase ends.
 776. Outcome phase starts.
 777. Oomph 15 met — Red gets Good Stuff. Gray may Scrap a card from their hand or discard pile.
 778. Scramble 15 met — Gray gets Good Stuff. Red may Scrap a card from their hand or discard pile.
 779. Slimy Bio-Hazard Containment is Cleared.
 780. Slimy Bio-Hazard Containment triggers: Red reveals Good Stuff: Grav Harness, Emergency Breaker, Riot Shield.
 781. Red gets Riot Shield.
 782. Red takes Riot Shield into hand.
 783. Panic is Scrapped.
 784. Slimy Bio-Hazard Containment triggers: Gray reveals Good Stuff: Power Glove, Springy Boots, Emergency Breaker.
 785. Gray gets Power Glove.
 786. Gray takes Power Glove into hand.
 787. Outcome phase ends.
 788. Cleanup phase starts.
 789. Red discards Bull Rush from their play zone.
 790. Red discards Heavy Pockets from their play zone.
 791. Gray discards Pivot from their play zone.
 792. Cleanup phase ends.
 793. — end of turn 20 —
 794. Turn Start phase starts.
 795. Electric Surge Suit triggers: Gray Exhausts Hack the Doors.
 796. You are in: The Iron Sentinel.
 797. Red draws Reckless Swing.
 798. Red draws It Pays To Be Reckless.
 799. Red draws Fast Follow.
 800. Gray draws Quick Vault.
 801. Turn Start phase ends.
 802. Play phase starts.
 803. Red pays with Fast Follow, discarding it.
 804. Red plays Riot Shield.
 805. Play phase ends.
 806. Outcome phase starts.
 807. Oomph 10 and Scramble 10 met — Ascend, and both players Level Up.
 808. The Iron Sentinel is Cleared.
 809. The Iron Sentinel triggers: Red Levels Up and reveals Zen Mode, Set 'Em Up, Rhythm & Bruise.
 810. The Iron Sentinel triggers: Gray Levels Up and reveals Hack the Doors, In Step, Hit 'n Run.
 811. Red declines to take a Level Up card.
 812. Gray takes Hit 'n Run for their Level Up.
 813. Riot Shield triggers: Red takes Riot Shield into hand.
 814. Outcome phase ends.
 815. Cleanup phase starts.
 816. Cleanup phase ends.
 817. — end of turn 21 —
 818. Floor 3 is clear.
 819. Red shuffles 21 cards back in.
 820. Gray shuffles 16 cards back in.
 821. Floor 4 is built: 7 rooms.
 822. Turn Start phase starts.
 823. Revealed: Sexy Blob, Regular Monster 4, Ticking Time Bomb.
 824. You are in: Regular Monster 4.
 825. To the bottom of the Floor deck: Ticking Time Bomb, Sexy Blob.
 826. Red draws High-Frequency Scanner.
 827. Red draws Duct Tape & Wire.
 828. Red draws Overdrive.
 829. Red draws Corrosive Acid.
 830. Red draws It Pays To Be Reckless.
 831. Gray draws Hack the Doors.
 832. Gray draws Hit 'n Run.
 833. Gray draws Hit 'n Run.
 834. Gray draws In Step.
 835. Gray draws Covering Fire.
 836. Turn Start phase ends.
 837. Play phase starts.
 838. High-Frequency Scanner triggers: A look at the Red deck: Fast Follow, Rhythm & Bruise, Fast Follow.
 839. Gray pays with Hit 'n Run, discarding it.
 840. Gray plays Covering Fire.
 841. Red plays Overdrive.
 842. Overdrive triggers: Red Exhausts Fast Follow.
 843. Covering Fire triggers: Gray draws Synergy Link.
 844. Red pays with Duct Tape & Wire, discarding it.
 845. Corrosive Acid is Scrapped.
 846. Corrosive Acid triggers: Red Exhausts Fast Follow.
 847. Red plays High-Frequency Scanner.
 848. Covering Fire triggers: Gray draws Power Glove.
 849. NOTE — Covering Fire was in play. Red played Overdrive and got the draw offer; Red played Corrosive Acid (paid Duct Tape) and no draw was offered; Red played the Scanner and the offer came back. Covering Fire says 'Every time Red plays a card this turn'. The log also printed no 'Red plays Corrosive Acid' line. Expected a draw for the Acid.
 850. Red plays It Pays To Be Reckless.
 851. It Pays To Be Reckless triggers: Red Exhausts Rhythm & Bruise.
 852. Covering Fire triggers: Gray draws I Know Kung Fu.
 853. Gray pays with In Step, discarding it.
 854. Gray plays I Know Kung Fu.
 855. Gray pays with Hack the Doors, discarding it.
 856. Gray plays Synergy Link.
 857. Synergy Link triggers: Gray draws Pack Mule.
 858. Synergy Link triggers: Gray draws Springy Boots.
 859. I Know Kung Fu triggers: Gray draws Crowbar.
 860. Gray plays Crowbar.
 861. I Know Kung Fu triggers: Gray draws Electric Surge Suit.
 862. Gray pays with Pack Mule, discarding it.
 863. Gray plays Hit 'n Run.
 864. I Know Kung Fu triggers: Gray draws Synergy Link.
 865. Play phase ends.
 866. Outcome phase starts.
 867. Oomph 20 met — Both players get Good Stuff. Both players Level Up.
 868. Regular Monster 4 is Cleared.
 869. Regular Monster 4 triggers: Gray reveals Good Stuff: Riot Shield, A Pair Of Stitch-Em-Ups, Power Glove.
 870. Regular Monster 4 triggers: Red reveals Good Stuff: Crowbar, Springy Boots, Springy Boots.
 871. Gray gets Power Glove.
 872. Gray takes Power Glove into hand.
 873. Red gets Springy Boots.
 874. Red takes Springy Boots into hand.
 875. Crowbar triggers: Gray reveals Good Stuff: Crowbar, Riot Shield, High-Frequency Scanner.
 876. Gray gets Riot Shield.
 877. Gray takes Riot Shield into hand.
 878. Regular Monster 4 triggers: Gray Levels Up and reveals Catch Your Breath, I'll Take That, One Man's Junk.
 879. Regular Monster 4 triggers: Red Levels Up and reveals Cross Punch, Cross Punch, Second Wind.
 880. Gray declines to take a Level Up card.
 881. Red declines to take a Level Up card.
 882. Outcome phase ends.
 883. Cleanup phase starts.
 884. Red discards Overdrive from their play zone.
 885. Red discards High-Frequency Scanner from their play zone.
 886. Red discards It Pays To Be Reckless from their play zone.
 887. Gray discards Covering Fire from their play zone.
 888. Gray discards I Know Kung Fu from their play zone.
 889. Gray discards Synergy Link from their play zone.
 890. Gray discards Crowbar from their play zone.
 891. Gray discards Hit 'n Run from their play zone.
 892. Cleanup phase ends.
 893. — end of turn 22 —
 894. Turn Start phase starts.
 895. Electric Surge Suit triggers: Gray Exhausts In Step.
 896. Revealed: Oasis of Doom, Vacuum Chamber, Communist Botox Lab.
 897. You are in: Oasis of Doom.
 898. To the bottom of the Floor deck: Communist Botox Lab, Vacuum Chamber.
 899. Red draws Power Glove.
 900. Red draws Fast Follow.
 901. Red draws Bull Rush.
 902. Red draws Duct Tape & Wire.
 903. Turn Start phase ends.
 904. Play phase starts.
 905. Gray pays with Synergy Link, discarding it.
 906. Gray plays Riot Shield.
 907. Play phase ends.
 908. Outcome phase starts.
 909. Oomph 10 and Scramble 10 met — Both players may Scrap a card from their hand or discard pile. Both players may Scrap a card from their hand or discard pile.
 910. Oasis of Doom is Cleared.
 911. Covering Fire is Scrapped.
 912. High-Frequency Scanner is Scrapped.
 913. Pack Mule is Scrapped.
 914. Riot Shield triggers: Gray takes Riot Shield into hand.
 915. Outcome phase ends.
 916. Cleanup phase starts.
 917. Cleanup phase ends.
 918. — end of turn 23 —
 919. Turn Start phase starts.
 920. Electric Surge Suit triggers: Gray Exhausts Hack the Doors.
 921. Revealed: Laser Grid, Ticking Time Bomb, Sexy Blob.
 922. You are in: Ticking Time Bomb.
 923. To the bottom of the Floor deck: Sexy Blob, Laser Grid.
 924. Turn Start phase ends.
 925. Play phase starts.
 926. Red pays with Fast Follow, discarding it.
 927. Red plays Duct Tape & Wire.
 928. Play phase ends.
 929. Outcome phase starts.
 930. Oomph 10 met — Both players Level Up.
 931. Scramble 10 met — Both players Level Up.
 932. Ticking Time Bomb is Cleared.
 933. Ticking Time Bomb triggers: Gray Levels Up and reveals Catch Your Breath, One Man's Junk, I'll Take That.
 934. Ticking Time Bomb triggers: Red Levels Up and reveals Brute Recycle, Break Through, Set 'Em Up.
 935. Gray declines to take a Level Up card.
 936. Red takes Brute Recycle for their Level Up.
 937. Ticking Time Bomb triggers: Red Levels Up and reveals Momentum Shift, Brute Recycle, Junk Launcher.
 938. Ticking Time Bomb triggers: Gray Levels Up and reveals Hack the Doors, In Step, I'll Take That.
 939. Red declines to take a Level Up card.
 940. Gray declines to take a Level Up card.
 941. Outcome phase ends.
 942. Cleanup phase starts.
 943. Red discards Duct Tape & Wire from their play zone.
 944. Cleanup phase ends.
 945. — end of turn 24 —
 946. Turn Start phase starts.
 947. Electric Surge Suit triggers: Gray Exhausts Hit 'n Run.
 948. Revealed: Communist Botox Lab, Vacuum Chamber, Sexy Blob.
 949. You are in: Vacuum Chamber.
 950. To the bottom of the Floor deck: Sexy Blob, Communist Botox Lab.
 951. Red draws Reckless Swing.
 952. Red draws Reckless Swing.
 953. Turn Start phase ends.
 954. Play phase starts.
 955. Red pays with Bull Rush, discarding it.
 956. Red plays Reckless Swing.
 957. Reckless Swing triggers: Red Exhausts Duct Tape & Wire.
 958. Play phase ends.
 959. Outcome phase starts.
 960. Oomph 15 met — Both players Level Up.
 961. Vacuum Chamber is Cleared.
 962. Vacuum Chamber triggers: Gray Levels Up and reveals One Man's Junk, Catch Your Breath, One Man's Junk.
 963. Vacuum Chamber triggers: Red Levels Up and reveals Break Through, Second Wind, Junk Launcher.
 964. Gray declines to take a Level Up card.
 965. Red declines to take a Level Up card.
 966. Outcome phase ends.
 967. Cleanup phase starts.
 968. Red Exhausts Reckless Swing.
 969. Cleanup phase ends.
 970. — end of turn 25 —
 971. Turn Start phase starts.
 972. Electric Surge Suit triggers: Gray Exhausts Hit 'n Run.
 973. Revealed: Laser Grid, Sexy Blob, Communist Botox Lab.
 974. You are in: Laser Grid.
 975. To the bottom of the Floor deck: Communist Botox Lab, Sexy Blob.
 976. Red draws Bull Rush.
 977. Red draws Heavy Pockets.
 978. Turn Start phase ends.
 979. Play phase starts.
 980. NOTE — Floor 4, Laser Grid. Gray's hand is four Holding items and a Riot Shield with nothing to pay for it, so Gray draws nothing and plays nothing; Red's hand is two Holding items and three cards. The passive pool is Oomph 12, Scramble 9 before anyone plays. The Sexy Blob needs Oomph 20 and I cannot see 8 more. I am spending this turn dumping Red's Boots and bottoming a Reckless Swing with Heavy Pockets just to free hand slots for next turn.
 981. Red plays Springy Boots.
 982. Gray pays with Springy Boots, discarding it.
 983. Gray plays Riot Shield.
 984. Red pays with Bull Rush, discarding it.
 985. Red plays Heavy Pockets.
 986. Heavy Pockets triggers: Reckless Swing goes to Red's deck.
 987. Play phase ends.
 988. Outcome phase starts.
 989. Scramble 12 met — Both players Level Up.
 990. Laser Grid is Cleared.
 991. Laser Grid triggers: Red Levels Up and reveals Zen Mode, Rhythm & Bruise, Set 'Em Up.
 992. Laser Grid triggers: Gray Levels Up and reveals Catch Your Breath, I'll Take That, In Step.
 993. Red declines to take a Level Up card.
 994. Gray declines to take a Level Up card.
 995. Riot Shield triggers: Gray takes Riot Shield into hand.
 996. Outcome phase ends.
 997. Cleanup phase starts.
 998. Red discards Springy Boots from their play zone.
 999. Red discards Heavy Pockets from their play zone.
1000. Cleanup phase ends.
1001. — end of turn 26 —
1002. Turn Start phase starts.
1003. Electric Surge Suit triggers: Gray Exhausts Synergy Link.
1004. Revealed: Communist Botox Lab, Sexy Blob.
1005. You are in: Sexy Blob.
1006. To the bottom of the Floor deck: Communist Botox Lab.
1007. Red draws Momentum Shift.
1008. Red draws Overdrive.
1009. Red draws Riot Shield.
1010. Red draws Reckless Swing.
1011. Gray draws Pivot.
1012. Turn Start phase ends.
1013. Play phase starts.
1014. Red plays Overdrive.
1015. Overdrive triggers: Red Exhausts Tag Team.
1016. Red pays with Momentum Shift, discarding it.
1017. Red plays Reckless Swing.
1018. Reckless Swing triggers: Red Exhausts Tag Team.
1019. Gray pays with Pivot, discarding it.
1020. Gray plays Riot Shield.
1021. Play phase ends.
1022. Outcome phase starts.
1023. Oomph 20 met — Both players get Good Stuff. Both players get Good Stuff. Ascend.
1024. Sexy Blob is Cleared.
1025. Sexy Blob triggers: Red reveals Good Stuff: Salvaged Blueprint, Duct Tape & Wire, High-Frequency Scanner.
1026. Sexy Blob triggers: Gray reveals Good Stuff: A Pair Of Stitch-Em-Ups, Duct Tape & Wire, Cutting Torch.
1027. Red gets Duct Tape & Wire.
1028. Red takes Duct Tape & Wire into hand.
1029. Gray gets Duct Tape & Wire.
1030. Gray takes Duct Tape & Wire into hand.
1031. Sexy Blob triggers: Red reveals Good Stuff: Scrap Magnet, Scrap Magnet, Crowbar.
1032. Sexy Blob triggers: Gray reveals Good Stuff: Stim Pack, Overcharged Battery, Scrap Magnet.
1033. Red gets Crowbar.
1034. Red takes Crowbar into hand.
1035. Gray gets Overcharged Battery.
1036. Gray takes Overcharged Battery into hand.
1037. Riot Shield triggers: Gray takes Riot Shield into hand.
1038. Outcome phase ends.
1039. Cleanup phase starts.
1040. Red discards Overdrive from their play zone.
1041. Red discards Reckless Swing from their play zone.
1042. Cleanup phase ends.
1043. — end of turn 27 —
1044. Floor 4 is clear.
1045. Red shuffles 24 cards back in.
1046. Gray shuffles 16 cards back in.
1047. Floor 5 is built: 7 rooms.
1048. Turn Start phase starts.
1049. Revealed: Monster 5-3, Comrade Black, Monster 5-4.
1050. You are in: Monster 5-3.
1051. To the bottom of the Floor deck: Monster 5-4, Comrade Black.
1052. Red draws Heavy Pockets.
1053. Red draws Bull Rush.
1054. Red draws Tag Team.
1055. Red draws Reckless Swing.
1056. Red draws Overdrive.
1057. Gray draws Riot Shield.
1058. Gray draws Springy Boots.
1059. Gray draws Pocket Dynamo.
1060. Gray draws Quick Vault.
1061. Gray draws Synergy Link.
1062. Turn Start phase ends.
1063. Play phase starts.
1064. Red plays Overdrive.
1065. Overdrive triggers: Red Exhausts Fast Follow.
1066. Heavy triggers: Red Exhausts Duct Tape & Wire.
1067. Gray plays Quick Vault.
1068. Quick Vault triggers: Gray draws Pocket Dynamo.
1069. Quick Vault triggers: Gray draws Sharing Is Caring.
1070. Heavy triggers: Gray Exhausts Hit 'n Run.
1071. Gray plays Pocket Dynamo.
1072. Pocket Dynamo triggers: Gray draws In Step.
1073. Heavy triggers: Gray Exhausts I Know Kung Fu.
1074. Gray plays Pocket Dynamo.
1075. Pocket Dynamo triggers: Gray draws Hit 'n Run.
1076. Heavy triggers: Gray Exhausts Duct Tape & Wire.
1077. Gray pays with Sharing Is Caring, discarding it.
1078. Gray plays Synergy Link.
1079. Synergy Link triggers: Gray draws Pivot.
1080. Synergy Link triggers: Gray draws Overcharged Battery.
1081. Heavy triggers: Gray Exhausts Springy Boots.
1082. Gray pays with In Step, Overcharged Battery, discarding them.
1083. Gray plays Pivot.
1084. Heavy triggers: Gray Exhausts Pivot.
1085. Red plays Reckless Swing.
1086. Reckless Swing triggers: Red Exhausts Reckless Swing.
1087. Heavy triggers: Red Exhausts Riot Shield.
1088. Play phase ends.
1089. Outcome phase starts.
1090. Oomph 12 and Scramble 12 met — Both players Level Up.
1091. Monster 5-3 is Cleared.
1092. Monster 5-3 triggers: Gray Levels Up and reveals I'll Take That, Hack the Doors, Catch Your Breath.
1093. Monster 5-3 triggers: Red Levels Up and reveals Cross Punch, Cross Punch, Second Wind.
1094. Gray declines to take a Level Up card.
1095. Red declines to take a Level Up card.
1096. Outcome phase ends.
1097. Cleanup phase starts.
1098. Red discards Overdrive from their play zone.
1099. Red discards Reckless Swing from their play zone.
1100. Gray discards Quick Vault from their play zone.
1101. Gray discards Pocket Dynamo from their play zone.
1102. Gray discards Pocket Dynamo from their play zone.
1103. Gray discards Synergy Link from their play zone.
1104. Gray discards Pivot from their play zone.
1105. Cleanup phase ends.
1106. — end of turn 28 —
1107. Turn Start phase starts.
1108. Revealed: The Authorities, Monster 5-2, Bubbly Slime Monster.
1109. You are in: Bubbly Slime Monster.
1110. To the bottom of the Floor deck: The Authorities, Monster 5-2.
1111. Red draws Duct Tape & Wire.
1112. Red draws Crowbar.
1113. Gray draws Electric Surge Suit.
1114. Gray draws Power Glove.
1115. Turn Start phase ends.
1116. Play phase starts.
1117. Red pays with Tag Team, Scrapping it.
1118. Red plays Bull Rush.
1119. Gray pays with Hit 'n Run, Scrapping it.
1120. Gray plays Riot Shield.
1121. Play phase ends.
1122. Outcome phase starts.
1123. Oomph 6 and Scramble 6 met — Both players Level Up.
1124. Bubbly Slime Monster is Cleared.
1125. Bubbly Slime Monster triggers: Gray Levels Up and reveals One Man's Junk, One Man's Junk, Catch Your Breath.
1126. Bubbly Slime Monster triggers: Red Levels Up and reveals Set 'Em Up, Break Through, Brute Recycle.
1127. Gray declines to take a Level Up card.
1128. Red takes Brute Recycle for their Level Up.
1129. Riot Shield triggers: Gray takes Riot Shield into hand.
1130. Outcome phase ends.
1131. Cleanup phase starts.
1132. Red discards Bull Rush from their play zone.
1133. Cleanup phase ends.
1134. — end of turn 29 —
1135. Turn Start phase starts.
1136. Electric Surge Suit triggers: Gray Exhausts In Step.
1137. Revealed: Double Dark Hallway of Death, Monster 5-4, Comrade Black.
1138. You are in: Monster 5-4.
1139. To the bottom of the Floor deck: Comrade Black, Double Dark Hallway of Death.
1140. Red draws Shove.
1141. Red draws Brute Recycle.
1142. Gray draws Crowbar.
1143. Turn Start phase ends.
1144. Play phase starts.
1145. Gray pays with Crowbar, discarding it.
1146. Gray plays Riot Shield.
1147. Red plays Crowbar.
1148. Play phase ends.
1149. Outcome phase starts.
1150. Scramble 10 met — Both players Level Up.
1151. Monster 5-4 is Cleared.
1152. Monster 5-4 triggers: Gray Levels Up and reveals In Step, I'll Take That, Catch Your Breath.
1153. Monster 5-4 triggers: Red Levels Up and reveals Junk Launcher, Momentum Shift, Second Wind.
1154. Gray declines to take a Level Up card.
1155. Red takes Second Wind for their Level Up.
1156. Shove is Scrapped.
1157. Riot Shield triggers: Gray takes Riot Shield into hand.
1158. Outcome phase ends.
1159. Cleanup phase starts.
1160. Red Exhausts Crowbar.
1161. Cleanup phase ends.
1162. — end of turn 30 —
1163. Turn Start phase starts.
1164. Electric Surge Suit triggers: Gray Exhausts Sharing Is Caring.
1165. Revealed: The Authorities, Monster 5-2, Comrade Black.
1166. You are in: The Authorities.
1167. To the bottom of the Floor deck: Comrade Black, Monster 5-2.
1168. Red draws Reckless Swing.
1169. Red draws Fast Follow.
1170. Gray draws Quick Vault.
1171. Turn Start phase ends.
1172. Play phase starts.
1173. Gray plays Quick Vault.
1174. Quick Vault triggers: Gray draws Power Glove.
1175. Quick Vault triggers: Gray draws Hack the Doors.
1176. Red plays Fast Follow.
1177. Red pays with Heavy Pockets, discarding it.
1178. Red plays Brute Recycle.
1179. Brute Recycle triggers: A look at the Red deck: Tag Team, Heavy Pockets.
1180. Brute Recycle triggers: Tag Team is Scrapped.
1181. Brute Recycle triggers: Red takes Heavy Pockets into hand.
1182. Red pays with Reckless Swing, discarding it.
1183. Red plays Duct Tape & Wire.
1184. Gray pays with Hack the Doors, discarding it.
1185. Gray plays Riot Shield.
1186. Play phase ends.
1187. Outcome phase starts.
1188. Scramble 12 met — Gray Levels Up. Red gets Bad Stuff
1189. Oomph 12 and Scramble 12 met — Both players get 2 Good Stuff
1190. The Authorities is Cleared.
1191. The Authorities triggers: Gray reveals Good Stuff: Power Glove, Stim Pack, Automated Salvage Kit.
1192. The Authorities triggers: Red reveals Good Stuff: Salvaged Blueprint, Cutting Torch, Crowbar.
1193. Gray gets Power Glove.
1194. Gray takes Power Glove into hand.
1195. Red gets Cutting Torch.
1196. Red takes Cutting Torch into hand.
1197. The Authorities triggers: Gray reveals Good Stuff: Cutting Torch, Overcharged Battery, A Pair Of Stitch-Em-Ups.
1198. The Authorities triggers: Red reveals Good Stuff: Overcharged Battery, Power Glove, Pocket Dynamo.
1199. Gray gets A Pair Of Stitch-Em-Ups.
1200. Gray takes A Pair Of Stitch-Em-Ups into hand.
1201. Red gets Power Glove.
1202. Red takes Power Glove into hand.
1203. The Authorities triggers: Gray Levels Up and reveals I'll Take That, Hack the Doors, One Man's Junk.
1204. Gray declines to take a Level Up card.
1205. The Authorities triggers: Red gets Corrosive Acid.
1206. The Authorities triggers: Red takes Corrosive Acid into hand.
1207. Riot Shield triggers: Gray takes Riot Shield into hand.
1208. Outcome phase ends.
1209. Cleanup phase starts.
1210. Red discards Fast Follow from their play zone.
1211. Red discards Brute Recycle from their play zone.
1212. Red discards Duct Tape & Wire from their play zone.
1213. Gray discards Quick Vault from their play zone.
1214. Cleanup phase ends.
1215. — end of turn 31 —
1216. Turn Start phase starts.
1217. Electric Surge Suit triggers: Gray Exhausts Hack the Doors.
1218. Corrosive Acid triggers: Red Exhausts Second Wind.
1219. Revealed: Double Dark Hallway of Death, Comrade Black, Monster 5-2.
1220. You are in: Double Dark Hallway of Death.
1221. To the bottom of the Floor deck: Monster 5-2, Comrade Black.
1222. Turn Start phase ends.
1223. Play phase starts.
1224. Red pays with Heavy Pockets, discarding it.
1225. Corrosive Acid is Scrapped.
1226. Corrosive Acid triggers: Red Exhausts Power Glove.
1227. Gray pays with A Pair Of Stitch-Em-Ups, discarding it.
1228. Gray plays Riot Shield.
1229. Play phase ends.
1230. Outcome phase starts.
1231. Oomph 16 met — Both players get Good Stuff.
1232. Double Dark Hallway of Death is Cleared.
1233. Double Dark Hallway of Death triggers: Gray reveals Good Stuff: Stim Pack, Grav Harness, Emergency Breaker.
1234. Double Dark Hallway of Death triggers: Red reveals Good Stuff: Emergency Breaker, Springy Boots, A Pair Of Stitch-Em-Ups.
1235. Gray gets Emergency Breaker.
1236. Gray takes Emergency Breaker into hand.
1237. Red gets Springy Boots.
1238. Red takes Springy Boots into hand.
1239. Riot Shield triggers: Gray takes Riot Shield into hand.
1240. Outcome phase ends.
1241. Cleanup phase starts.
1242. Cleanup phase ends.
1243. — end of turn 32 —
1244. Turn Start phase starts.
1245. Electric Surge Suit triggers: Gray Exhausts Overcharged Battery.
1246. Revealed: Monster 5-2, Comrade Black.
1247. NOTE — Before Comrade Black. Passive pool is Oomph 15, Scramble 9 from eight Holding items across both hands. Black wants 20 and 13. A Flee here would discard all eight under this rule set, so I am counting hard before going in; the other choice is Monster 5-2, which is Toxic and wants Scramble 14.
1248. You are in: Comrade Black.
1249. To the bottom of the Floor deck: Monster 5-2.
1250. Red draws Duct Tape & Wire.
1251. Red draws Overdrive.
1252. Turn Start phase ends.
1253. Play phase starts.
1254. Red plays Overdrive.
1255. Overdrive triggers: Red Exhausts Springy Boots.
1256. Heavy triggers: Red Exhausts It Pays To Be Reckless.
1257. Red pays with Cutting Torch, discarding it.
1258. Red plays Duct Tape & Wire.
1259. Heavy triggers: Red Exhausts Fast Follow.
1260. Gray pays with Riot Shield, discarding it.
1261. Gray plays Emergency Breaker.
1262. Emergency Breaker triggers: Springy Boots is Scrapped.
1263. Emergency Breaker triggers: Red draws Momentum Shift.
1264. Heavy triggers: Gray Exhausts Synergy Link.
1265. NOTE — Emergency Breaker's 'Scrap 1 card from your hand' is forced, and Gray's hand was only Holding items, so it cost a Springy Boots for good. The rulebook's Scrap keyword does not say whether a bare 'Scrap 1 card' is a may.
1266. Play phase ends.
1267. Outcome phase starts.
1268. Oomph 20 and Scramble 13 met — Both players Level Up. Both players may Scrap a card from their hand or discard pile. Ascend.
1269. Comrade Black is Cleared.
1270. Comrade Black triggers: Gray Levels Up and reveals Catch Your Breath, One Man's Junk, I'll Take That.
1271. Comrade Black triggers: Red Levels Up and reveals Break Through, Junk Launcher, Set 'Em Up.
1272. Gray declines to take a Level Up card.
1273. Red declines to take a Level Up card.
1274. A Pair Of Stitch-Em-Ups is Scrapped.
1275. Outcome phase ends.
1276. Cleanup phase starts.
1277. Red discards Overdrive from their play zone.
1278. Red discards Duct Tape & Wire from their play zone.
1279. Gray discards Emergency Breaker from their play zone.
1280. Cleanup phase ends.
1281. — end of turn 33 —
1282. Floor 5 is clear.
1283. Red shuffles 26 cards back in.
1284. Gray shuffles 23 cards back in.
1285. The Roof is built: 1 rooms.
1286. Turn Start phase starts.
1287. You are in: The Supreme Commander.
1288. Red draws Brute Recycle.
1289. Red draws Heavy Pockets.
1290. Red draws Duct Tape & Wire.
1291. Red draws Reckless Swing.
1292. Red draws Bull Rush.
1293. Gray draws Overcharged Battery.
1294. Gray draws Pocket Dynamo.
1295. Gray draws Quick Vault.
1296. Gray draws Duct Tape & Wire.
1297. Gray draws Hit 'n Run.
1298. Turn Start phase ends.
1299. Play phase starts.
1300. Gray plays Quick Vault.
1301. Quick Vault triggers: Gray draws Electric Surge Suit.
1302. Quick Vault triggers: Gray draws Emergency Breaker.
1303. Red pays with Bull Rush, discarding it.
1304. Red plays Brute Recycle.
1305. Brute Recycle triggers: A look at the Red deck: Rhythm & Bruise, It Pays To Be Reckless.
1306. Brute Recycle triggers: Rhythm & Bruise is Scrapped.
1307. Brute Recycle triggers: Red takes It Pays To Be Reckless into hand.
1308. Gray plays Pocket Dynamo.
1309. Pocket Dynamo triggers: Gray draws Synergy Link.
1310. Red pays with Reckless Swing, discarding it.
1311. Red plays Duct Tape & Wire.
1312. Red plays It Pays To Be Reckless.
1313. It Pays To Be Reckless triggers: Red Exhausts Duct Tape & Wire.
1314. Gray pays with Hit 'n Run, discarding it.
1315. Gray plays Overcharged Battery.
1316. Overcharged Battery triggers: Gray draws Power Glove.
1317. Gray plays Duct Tape & Wire.
1318. NOTE — The Roof at 15 and 15 fell on the first turn from two fresh five-card hands: Oomph 17, Scramble 16, with a Heavy Pockets and an Emergency Breaker still unplayed. It asked less than Comrade Black (20 and 13) one turn earlier.
1319. Play phase ends.
1320. Outcome phase starts.
1321. Oomph 15 and Scramble 15 met — You Win!
1322. The Supreme Commander is Cleared.
1323. Outcome phase ends.
1324. Cleanup phase starts.
1325. Red discards Brute Recycle from their play zone.
1326. Red discards Duct Tape & Wire from their play zone.
1327. Red discards It Pays To Be Reckless from their play zone.
1328. Gray discards Quick Vault from their play zone.
1329. Gray discards Pocket Dynamo from their play zone.
1330. Gray discards Overcharged Battery from their play zone.
1331. Gray discards Duct Tape & Wire from their play zone.
1332. Cleanup phase ends.
1333. — end of turn 34 —
1334. The Roof is clear.
1335. You reach the rooftop. You win.

The Roof · turn 34 · GameOver   floor deck 0, cleared 34   Good Stuff 25, Bad Stuff 17
Red: live 28 (deck 22, discard 5, hand 1), exhaust 1
    Heavy Pockets [cost 1; Oomph 3, Scramble 3] — Put 1 card from your hand on the bottom of your deck.
Gray: live 23 (deck 14, discard 5, hand 4), exhaust 0
    Electric Surge Suit [cost 0; Good Stuff] — Holding: +3 Oomph and +3 Scramble. Start of Turn: Exhaust 1.
    Emergency Breaker [cost 1; Oomph 3, Scramble 3; Good Stuff] — Play: Scrap 1 card from your hand. Your partner draws 1 card.
    Synergy Link [cost 1; Scramble 3] — Play: You may draw 1 card. If Red has played a card this turn, you may draw 1 more.
    Power Glove [cost 0; Oomph 3; Good Stuff] — Holding: +3 Oomph.
Outcome: Victory

seed 770004, 413 commands replayed, recorded on R46.C71-v42, under rule set p-roof-half (hash 73214a960e68; proposed, not a ruling), floor 6, turn 34, Victory.
```
