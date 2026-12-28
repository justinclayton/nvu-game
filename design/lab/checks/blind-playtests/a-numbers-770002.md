# Blind playtest: rule set a-numbers, seed 770002

- **When:** 2026-12-28.
- **Kit revision:** `R46.C71-v40`, under the PROPOSED rule set `a-numbers` (hash `2b2a5ac3b7e5`).
- **How:** one whole run through `bin/nvu play`, by an agent standing in for a pair of new-ish
  players who read their cards and play to win. Source-blind: the agent read `rulebook.md`, the
  playtest skill, `bin/nvu help`, `bin/nvu rules --ruleset a-numbers`, `bin/nvu card` and what
  the CLI printed. Nothing under `app/src`, `design/lab`, `design/playtests`, no test or sim
  code, no sim or bot, no peeking at hidden piles.
- **Seed:** 770002.
- **Outcome:** Victory on turn 28. Every room entered was cleared. No Flee.

The notes are the agent's, tagged `[agent]`. Nothing here is a ruling. Suspected problems were
checked against the rulebook and the printed card text only.

## Summary table

| Measure | Value |
| --- | --- |
| Outcome | Victory |
| Floor reached | The Roof, cleared (all 5 Floors and the Roof) |
| Turns | 28 |
| Flees | 0 |
| Turns where a Flee directly followed a Flee | 0 |
| Turns where both characters played at least one card | 16 of 28 (turns 1-11, 15, 16, 23, 24, 28) |
| Turns where only one character played a card | 7 (turns 12, 13, 14, 19, 22, 26, 27) |
| Turns where nobody played a card and the room still cleared | 5 (turns 17, 18, 20, 21, 25) |
| Feel | A walkover. Not "in over your head". |

Plain observations behind the last row:

- We were never short. No room was fled, no threshold was missed, and almost every room was
  cleared at its best outcome.
- From Floor 3 on, Good Stuff held in hand (Power Glove, Springy Boots, Electric Surge Suit)
  met most rooms before a card was played. Five rooms, one of them the Floor 3 Stairwell, were
  cleared with no card played by either player.
- Stamina never mattered. Red ended on 29 live cards and Gray on 25, up from 12 each. The most
  either Exhaust pile ever held was 3.
- We stopped wanting rewards. From Floor 3 we skipped 22 of the 25 Level Up offers.
- The choices that felt like choices were "which reward do we want", not "how do we get out of
  this". The one turn with real play in the back half was the Floor 4 Stairwell, and that was
  greed: reaching for both of its rewards.
- Thresholds go down as you climb past Floor 4. Floor 5 rooms asked 3 and 3, 6 and 6, 7 and 7.
  The Roof asked 11 and 11 and fell on its first turn.

## How the run went

**Floor 1 (turns 1-7).** Seven rooms, seven turns, all cleared. Starter hands met Oomph 4 and
Scramble 4 on the nose with one card each and two payers. Each clear gave Level Ups, and we
swapped starters out one for one: Fast Follow, Heavy Pockets, Momentum Shift for Red; Pivot,
Pack Mule, Hit 'n Run, I Know Kung Fu, Synergy Link for Gray. Red got a Cutting Torch from Gross
Thing. The Sentry Drone was met on both sides (Oomph 10, Scramble 8). Both players played cards
every turn. It felt like a shopping trip with a little arithmetic. Nothing was at risk.

**Floor 2 (turns 8-14).** Again all seven rooms. Room 1-3 and Regular Monster 2 (an Ambush) took
real hands: four or five cards between us. Automated Defense Turret gave Red Springy Boots and
Gray a Power Glove, and the game changed there. On turn 11 Maintenance (Cap 3, Oomph 6 or
Scramble 6 for two Level Ups each) was met by three cards that cost nothing, because the two
held Stuff cards already gave 3 and 3. Hydroponics Bay then gave Red the Electric Surge Suit and
Gray a second pair of Boots. By the Stairwell the pool read Oomph 6, Scramble 9 at the start of
Play.

**Floor 3 (turns 15-20).** Six turns. Mercenaries and Crumbling Armory were cleared at their top
thresholds with three or four cards, and the Armory paid out four Good Stuff and two Level Ups in
one turn. After that the hands were mostly held Stuff: Oomph 12, Scramble 6 to 9 before playing.
Gravity...Room, Scrap Pile and The Iron Sentinel (the Stairwell) were cleared with no card
played. We skipped the one Toxic room because we did not need it.

**Floor 4 (turns 21-23).** Three turns. Laser Grid cleared with no card played. Regular Monster 4
took two Gray cards for its top line. Sexy Blob, the Stairwell, was shown on turn 23 and we went
for both Oomph 14 and Scramble 14: four cards, a lucky Hit 'n Run for the last 2 Oomph. That was
the one tense-ish turn of the back half and nothing bad would have happened if it fell short of
the second line.

**Floor 5 (turns 24-27).** Four turns. Double Dark Hallway (Lockstep, Dim) took three cards for
both lines. The Authorities cleared with no card played and handed Red a Corrosive Acid because
the rule picks the lower-printed threshold. Monster 5-3 (Ambush, Heavy) was met before playing;
Red played one Emergency Breaker only to Scrap the Acid. Comrade Black took one Pivot.

**The Roof (turn 28).** Fresh five-card hands, pool at Scramble 3. Blueprint, Overcharged Battery,
Cutting Torch for free, Duct Tape & Wire, Riot Shield: Oomph 12, Scramble 11. Win on the first
turn.

## Notes

1. `[agent]` log line 72: "After a Level Up the log says the card was taken and the old card was
   Scrapped, but never says where the new card went. I had to add up deck/discard/hand to confirm
   it landed in the discard pile as the rulebook says."

   The counts agree with the rulebook ("Then add the new card to your discard pile"). This is a
   log gap, not a rules mismatch.

2. `[agent]` log line 251: "Floor 1 took 7 turns and we cleared all 7 rooms, 6 of them with a
   Level Up or Good Stuff. Nothing pushed us to hurry: no Flee, no Exhaust except none at all. It
   felt like a shopping trip, not danger. Every room was met on the nose with 2 to 4 cards."

   Floor 1 is unchanged by `a-numbers`. Nothing in the rules costs a turn spent on a floor, so
   clearing every room before the Stairwell is free. Question for the designer: is a full sweep of
   each early floor intended?

3. `[agent]` log line 333: "Level Up scrap: I typed 'choose Pick The Lock' meaning the copy in my
   discard pile, and the copy in Gray's hand was scrapped (hand went 3 to 2). With copies in hand
   and discard the CLI gives no way to say which pile, and does not say which it took."

   The Exhaust prompt does offer `choose hand <Name>` and `choose discard <Name>`. The Level Up
   scrap prompt and the "may Scrap" prompt do not say so. I did not test whether they accept it.

4. `[agent]` log line 394: "Maintenance (Cap 3, Oomph 6 / Scramble 6 for two Level Ups each) was
   met with three cards that cost nothing to play: Quick Vault, Fast Follow free, Synergy Link.
   Power Glove and Springy Boots held in hand already gave 3 and 3 before a card was played. Four
   Level Ups for one discarded card felt far too cheap."

   Under `a-numbers` Maintenance asks 6 and 6, down from 7 and 7. A held Power Glove and Springy
   Boots are half of each line.

5. `[agent]` log line 584: "Floor 3, two rooms in: every room so far has been cleared at its top
   threshold. Held Good Stuff (Power Glove, Springy Boots) gives 6 Oomph and 6 Scramble before we
   play. I am starting to skip Level Up cards because the deck does not need them."

6. `[agent]` log line 597: "Gravity...Room (Heavy, Oomph 6 and Scramble 6) was cleared without
   playing a card. Held Good Stuff alone made Oomph 12, Scramble 6. Neither player did anything
   this turn. Heavy never mattered because nothing was played."

   The rulebook counts stats "on played cards" in the Play section, and `Holding:` as "a passive
   effect that applies while the card is in your hand". The CLI adds Holding stats to the pool.
   That reads as intended. Question for the designer: should a room be clearable with an empty
   play zone? Room keywords that key on playing (Heavy, Cap, Lockstep, Draining, Corrosive) do
   nothing on such a turn.

7. `[agent]` log line 660: "The Iron Sentinel, the Floor 3 Stairwell (Oomph 7 and Scramble 7), was
   cleared without playing a card: held Good Stuff made Oomph 12, Scramble 9. That is three of the
   last four turns with no card needed from either player. Also: 'choose Iron Sentinel' was
   refused with only 'Waiting on: Enter which room?'; the name needs its leading The and the
   refusal did not say the name was the problem."

   Under `a-numbers` this Stairwell asks 7 and 7, down from 10 and 10. With the old numbers the
   same hands would have needed one or two cards.

8. `[agent]` log line 750: "Sexy Blob, the Floor 4 Stairwell: first turn since Floor 2 that needed
   real play. Held stuff gave Oomph 6, Scramble 12; we played four cards to reach 15 and 21 and
   take both rewards. It was a puzzle about greed, not about survival. Bull Rush got its +3 from
   the Electric Surge Suit's Start of Turn Exhaust from the deck, which I did not expect but which
   matches its text."

   Bull Rush reads "If a card was Exhausted from your deck this turn". The Suit's Exhaust 1 was
   taken from the top of the deck at Turn Start of the same turn, so the +3 fits the text.

9. `[agent]` log line 790: "Floor 5 opens with rooms asking Oomph 3 and Scramble 3, or 7 and 7, or
   8. These are lower than Floor 2 asked (6 and 6, 10). With 26 and 22 card decks full of Good
   Stuff the top floor reads as the easiest floor in the tower."

   The rule set scales Floor 5 by 0.4 and Floors 3-4 by 0.7. The result is that asks peak on
   Floor 4 (14, 11) and fall on Floor 5 (3 to 10) and the Roof (11 and 11).

10. `[agent]` log line 847: "The Authorities: with Oomph 6 and Scramble 9 from held stuff, both
    thresholds of the first challenge were met, and the rule 'the one printed furthest down'
    forced the Scramble line: Gray Levels Up, Red gets Bad Stuff. We could not choose the Oomph
    line. No card was played this turn either."

    This matches the rulebook: "of the thresholds met in that challenge, the one printed furthest
    down the card". Under `a-numbers` both lines are 6, so any pair that meets the second
    challenge (6 and 6) has also met both lines of the first. Question for the designer: is it
    intended that Red always takes the Bad Stuff here once the team is strong?

11. `[agent]` log line 859: "Question, not a finding: Red's two Good Stuff reveals from The
    Authorities were 'High-Frequency Scanner, Emergency Breaker, Stim Pack' and then, after keeping
    Emergency Breaker, 'Emergency Breaker, High-Frequency Scanner, Stim Pack'. At Crumbling Armory
    Red saw 'Crowbar, Stim Pack, Power Glove' then 'Stim Pack, Power Glove, Stitch-Em-Ups'. The
    rulebook sends the two not chosen to the bottom of the pool. Either the pool has many copies
    or the unchosen cards came back. I cannot tell from the table."

    The rulebook: "Put the rest on the bottom of the Good Stuff pool in any order." It also says
    both players reveal their 3 before either chooses. I could not settle from the rulebook and
    the printed output whether a player's second reveal should be able to show the cards they just
    passed over. It stays a question.

12. `[agent]` log line 945: "The Roof: The Supreme Commander (Oomph 11 and Scramble 11) fell on the
    first turn with five cards from fresh hands. It asked less than the Floor 4 Stairwell (14 or
    14) and was the same size as a Floor 3 room. The final fight had no tension."

## What the run showed

1. Under `a-numbers` this pair was never in danger. 28 turns, 28 clears, 0 Flees, and stamina
   grew from 12 to 29 and 25. The threshold cuts do what the rule set says, the decks make the
   numbers, but in this run they made them with nothing to spare on the other side: there was no
   turn where we reacted to a threat.
2. Held Good Stuff decides the back half. Six to eight held cards gave Oomph 6 to 12 and Scramble
   6 to 12 with an empty play zone. Five rooms cleared with no card played and seven more with
   one player idle. The one rule the set changes (empty Bad Stuff pool means Exhaust 1) never
   came up: the pool ended at 19 of 20.
3. The difficulty curve bends the wrong way after Floor 4. Floor 5 and the Roof asked less than
   Floors 3 and 4 of a team that was by then much stronger.

One run, one seed, one style of play (sweep every floor, take holding Stuff). A pair that rushed
Stairwells would have seen fewer rewards and maybe a different game.

## The CLI as a playtest tool

Friction, worst first:

1. Duplicate names across piles. The Level Up scrap took the copy in hand when I meant the one in
   the discard pile, and the log did not say which pile the card left (note 3).
2. Room names need the leading "The". `choose "Iron Sentinel"` was refused with only "Waiting on:
   Enter which room?", which does not say the name was not understood (note 7).
3. A Level Up never logs where the new card goes (note 1).
4. When only one room is left, `flip` enters it without a `choose`. My next `choose` was refused
   with "Nothing is waiting to be answered." Correct, but a line saying the room was entered for
   us would help.
5. The move list after every move is long. I filtered it with grep on almost every call.
6. When two challenges were met the order was picked for us. That is documented (`--ask-order`),
   and it never mattered here.

What it got right: the stat pool line after each play; the tick on a threshold already met; the
Exhaust prompt that lists hand, discard and deck separately; `bin/nvu rules --ruleset` as a
plain before and after list; `bin/nvu card --ruleset` for reading a reward before taking it.

## Unclear or odd under the rule set

- `bin/nvu rules --ruleset a-numbers` item 5 says "tier roof ... x0.35" while the header says
  "Roof 11 and 11". 30 x 0.35 is 10.5, so the two agree only by rounding. Fine, but it reads as
  two different statements.
- The header line says "Floor 5 x0.4". The effect, Floor 5 asking less than Floor 2, is not
  something a reader would guess from the summary line.
- The Authorities under the rule set has all three thresholds at 6, which makes its first
  challenge's two lines indistinguishable in practice (note 10).
- The changed rule (Bad Stuff pool empty) could not be exercised in this run.

## Candidate issues

A list for the designer. Nothing was filed.

Engine against rulebook:

- None found. Every refusal and resolution I saw matched the rulebook as I read it.

Rulebook questions:

- Can a room be cleared with no card played, on Holding stats alone? The Play section says stats
  come from "played cards"; the Holding keyword says the effect applies in hand (note 6).
- When a player gets 2 Good Stuff from one outcome, may the second reveal show the cards passed
  over in the first (note 11)?
- The Authorities: is the forced lower line intended once both are met (note 10)?

Shape, independent of exact numbers:

- Sweeping every room of a floor costs nothing, so rewards pile up (note 2).
- Turns with an empty play zone: 5 of 28. Turns with one idle player: 7 of 28.
- Asks fall from Floor 4 to Floor 5 to the Roof under this rule set (notes 9, 12).
- Level Ups stop being wanted by Floor 3: 22 of the last 25 offers were skipped.

Card observations, for a later re-tune:

- Power Glove and Springy Boots: +3 while held, at no cost, stacking. We ended with five Gloves and
  five Boots between us.
- Electric Surge Suit: +3 and +3 held, and its Exhaust 1 a turn was never felt on a 23 card deck.
  It also turned on Bull Rush.
- Fast Follow, Quick Vault, Overcharged Battery: free plays that made Cap and cost irrelevant.
- Riot Shield returns to hand on a clear, so it is a free +1 and +3 every turn once you can pay 1.
- Brute Recycle, Zen Mode, Catch Your Breath, One Man's Junk, Covering Fire, I'll Take That,
  Sharing Is Caring: offered many times, never wanted in this run.

## Appendix

The output of `bin/nvu replay design/lab/checks/blind-playtests/a-numbers-770002.json`, verbatim.

```
  1. Floor 1 is built: 7 rooms.
  2. Turn Start phase starts.
  3. Revealed: Gross Thing, Puzzle Room, Tunnel of Rubble.
  4. You are in: Tunnel of Rubble.
  5. To the bottom of the Floor deck: Gross Thing, Puzzle Room.
  6. Red draws Lean In.
  7. Red draws Shove.
  8. Red draws Shove.
  9. Red draws Charge.
 10. Red draws Overdrive.
 11. Gray draws Duck Under.
 12. Gray draws Pick The Lock.
 13. Gray draws Work The Angles.
 14. Gray draws Duck Under.
 15. Gray draws Peek Around Corner.
 16. Turn Start phase ends.
 17. Play phase starts.
 18. Red pays with Lean In, Shove, discarding them.
 19. Red plays Charge.
 20. Gray pays with Work The Angles, Peek Around Corner, discarding them.
 21. Gray plays Pick The Lock.
 22. Play phase ends.
 23. Outcome phase starts.
 24. Oomph 4 and Scramble 4 met — Both players Level Up.
 25. Tunnel of Rubble is Cleared.
 26. Tunnel of Rubble triggers: Red Levels Up and reveals Break Through, Fast Follow, Bull Rush.
 27. Tunnel of Rubble triggers: Gray Levels Up and reveals One Man's Junk, Pivot, In Step.
 28. Red takes Fast Follow for their Level Up.
 29. Lean In is Scrapped.
 30. Gray takes Pivot for their Level Up.
 31. Work The Angles is Scrapped.
 32. Outcome phase ends.
 33. Cleanup phase starts.
 34. Red discards Charge from their play zone.
 35. Gray discards Pick The Lock from their play zone.
 36. Cleanup phase ends.
 37. — end of turn 1 —
 38. Turn Start phase starts.
 39. Revealed: Security Turnstile, The Sentry Drone, Ventilation Shaft.
 40. You are in: Ventilation Shaft.
 41. To the bottom of the Floor deck: The Sentry Drone, Security Turnstile.
 42. Red draws Charge.
 43. Red draws Shove.
 44. Red draws Charge.
 45. Gray draws Pick The Lock.
 46. Gray draws Duck Under.
 47. Gray draws Pick The Lock.
 48. Turn Start phase ends.
 49. Play phase starts.
 50. Red pays with Shove, Shove, discarding them.
 51. Red plays Charge.
 52. Gray pays with Duck Under, Duck Under, discarding them.
 53. Gray plays Pick The Lock.
 54. Play phase ends.
 55. Outcome phase starts.
 56. Oomph 4 and Scramble 4 met — Both players Level Up.
 57. Ventilation Shaft is Cleared.
 58. Ventilation Shaft triggers: Red Levels Up and reveals Set 'Em Up, Heavy Pockets, Rhythm & Bruise.
 59. Ventilation Shaft triggers: Gray Levels Up and reveals Catch Your Breath, Catch Your Breath, Pack Mule.
 60. Red takes Heavy Pockets for their Level Up.
 61. Shove is Scrapped.
 62. Gray takes Pack Mule for their Level Up.
 63. Peek Around Corner is Scrapped.
 64. Outcome phase ends.
 65. Cleanup phase starts.
 66. Red discards Charge from their play zone.
 67. Gray discards Pick The Lock from their play zone.
 68. Cleanup phase ends.
 69. — end of turn 2 —
 70. Turn Start phase starts.
 71. Revealed: Regular Room...OF DOOM, Gross Thing, Puzzle Room.
 72. NOTE — After a Level Up the log says the card was taken and the old card was Scrapped, but never says where the new card went. I had to add up deck/discard/hand to confirm it landed in the discard pile as the rulebook says.
 73. You are in: Regular Room...OF DOOM.
 74. To the bottom of the Floor deck: Gross Thing, Puzzle Room.
 75. Red draws Overdrive.
 76. Red draws Overdrive.
 77. Red draws Shove.
 78. Gray draws Pick The Lock.
 79. Gray draws Pick The Lock.
 80. Gray draws Peek Around Corner.
 81. Turn Start phase ends.
 82. Play phase starts.
 83. Red pays with Shove, Overdrive, discarding them.
 84. Red plays Charge.
 85. Gray pays with Pick The Lock, Peek Around Corner, discarding them.
 86. Gray plays Pick The Lock.
 87. Play phase ends.
 88. Outcome phase starts.
 89. Oomph 4 and Scramble 4 met — Both players Level Up.
 90. Regular Room...OF DOOM is Cleared.
 91. Regular Room...OF DOOM triggers: Red Levels Up and reveals Heavy Pockets, Break Through, Junk Launcher.
 92. Regular Room...OF DOOM triggers: Gray Levels Up and reveals Hit 'n Run, Sharing Is Caring, One Man's Junk.
 93. Red takes Heavy Pockets for their Level Up.
 94. Shove is Scrapped.
 95. Gray takes Hit 'n Run for their Level Up.
 96. Peek Around Corner is Scrapped.
 97. Outcome phase ends.
 98. Cleanup phase starts.
 99. Red discards Charge from their play zone.
100. Gray discards Pick The Lock from their play zone.
101. Cleanup phase ends.
102. — end of turn 3 —
103. Turn Start phase starts.
104. Revealed: The Sentry Drone, Security Turnstile, Gross Thing.
105. You are in: Security Turnstile.
106. To the bottom of the Floor deck: The Sentry Drone, Gross Thing.
107. Red draws Charge.
108. Red's deck is empty — the discard pile shuffles in to make a new one (9 cards).
109. Red draws Shove.
110. Red draws Heavy Pockets.
111. Gray draws Duck Under.
112. Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
113. Gray draws Hit 'n Run.
114. Gray draws Pick The Lock.
115. Turn Start phase ends.
116. Play phase starts.
117. Red pays with Shove, discarding it.
118. Red plays Heavy Pockets.
119. Heavy Pockets triggers: Charge goes to Red's deck.
120. Gray pays with Duck Under, discarding it.
121. Gray plays Hit 'n Run.
122. Play phase ends.
123. Outcome phase starts.
124. Scramble 5 met — Gray Levels Up.
125. Oomph 5 met — Red Levels Up.
126. Security Turnstile is Cleared.
127. Security Turnstile triggers: Red Levels Up and reveals Fast Follow, Reckless Swing, Rhythm & Bruise.
128. Red takes Fast Follow for their Level Up.
129. Shove is Scrapped.
130. Security Turnstile triggers: Gray Levels Up and reveals I Know Kung Fu, Quick Vault, Hack the Doors.
131. Gray takes I Know Kung Fu for their Level Up.
132. Duck Under is Scrapped.
133. Outcome phase ends.
134. Cleanup phase starts.
135. Red discards Heavy Pockets from their play zone.
136. Gray discards Hit 'n Run from their play zone.
137. Cleanup phase ends.
138. — end of turn 4 —
139. Turn Start phase starts.
140. Revealed: Puzzle Room, The Sentry Drone, Gross Thing.
141. You are in: Puzzle Room.
142. To the bottom of the Floor deck: Gross Thing, The Sentry Drone.
143. Red draws Fast Follow.
144. Red draws Overdrive.
145. Red draws Charge.
146. Gray draws Pack Mule.
147. Gray draws Duck Under.
148. Gray draws Pick The Lock.
149. Turn Start phase ends.
150. Play phase starts.
151. Gray pays with Pick The Lock, discarding it.
152. Gray plays Pack Mule.
153. Red plays Fast Follow.
154. Gray pays with Pick The Lock, discarding it.
155. Gray plays Duck Under.
156. Play phase ends.
157. Outcome phase starts.
158. Oomph 3 and Scramble 5 met — Both players Level Up.
159. Puzzle Room is Cleared.
160. Puzzle Room triggers: Red Levels Up and reveals Brute Recycle, Momentum Shift, Tag Team.
161. Puzzle Room triggers: Gray Levels Up and reveals Pivot, Hit 'n Run, Hack the Doors.
162. Red takes Momentum Shift for their Level Up.
163. Charge is Scrapped.
164. Gray takes Pivot for their Level Up.
165. Duck Under is Scrapped.
166. Outcome phase ends.
167. Cleanup phase starts.
168. Red discards Fast Follow from their play zone.
169. Gray discards Pack Mule from their play zone.
170. Gray discards Duck Under from their play zone.
171. Cleanup phase ends.
172. — end of turn 5 —
173. Turn Start phase starts.
174. Revealed: Gross Thing, The Sentry Drone.
175. You are in: Gross Thing.
176. To the bottom of the Floor deck: The Sentry Drone.
177. Red draws Shove.
178. Red draws Charge.
179. Gray draws Duck Under.
180. Gray draws Pick The Lock.
181. Gray draws Pivot.
182. Gray draws Pick The Lock.
183. Turn Start phase ends.
184. Play phase starts.
185. Gray pays with Pick The Lock, Pick The Lock, discarding them.
186. Gray plays Pivot.
187. Red plays Shove.
188. Gray pays with Pick The Lock, discarding it.
189. Gray plays Duck Under.
190. Play phase ends.
191. Outcome phase starts.
192. Oomph 5 met — Red gets Good Stuff.
193. Scramble 5 met — Gray Levels Up.
194. Gross Thing is Cleared.
195. Gross Thing triggers: Gray Levels Up and reveals Covering Fire, I'll Take That, Synergy Link.
196. Gray takes Synergy Link for their Level Up.
197. Duck Under is Scrapped.
198. Gross Thing triggers: Red reveals Good Stuff: Cutting Torch, Crowbar, Salvaged Blueprint.
199. Red gets Cutting Torch.
200. Red takes Cutting Torch into hand.
201. Outcome phase ends.
202. Cleanup phase starts.
203. Red discards Shove from their play zone.
204. Gray discards Pivot from their play zone.
205. Gray discards Duck Under from their play zone.
206. Cleanup phase ends.
207. — end of turn 6 —
208. Turn Start phase starts.
209. You are in: The Sentry Drone.
210. Gray's deck is empty — the discard pile shuffles in to make a new one (12 cards).
211. Gray draws Pack Mule.
212. Gray draws Synergy Link.
213. Gray draws Hit 'n Run.
214. Gray draws Duck Under.
215. Gray draws Pick The Lock.
216. Turn Start phase ends.
217. Play phase starts.
218. Red pays with Charge, Overdrive, discarding them.
219. Red plays Cutting Torch.
220. Gray pays with Duck Under, discarding it.
221. Gray plays Synergy Link.
222. Synergy Link triggers: Gray draws Pivot.
223. Synergy Link triggers: Gray draws I Know Kung Fu.
224. Gray pays with Pick The Lock, discarding it.
225. Gray plays Pack Mule.
226. Gray pays with I Know Kung Fu, discarding it.
227. Gray plays Hit 'n Run.
228. Play phase ends.
229. Outcome phase starts.
230. Oomph 8 met — Ascend, and both players Level Up.
231. Scramble 8 met — Ascend, and both players may Scrap a card from their hand or discard pile.
232. The Sentry Drone is Cleared.
233. Duck Under is Scrapped.
234. Shove is Scrapped.
235. The Sentry Drone triggers: Red Levels Up and reveals Reckless Swing, Fast Follow, Zen Mode.
236. The Sentry Drone triggers: Gray Levels Up and reveals I'll Take That, In Step, Synergy Link.
237. Red takes Fast Follow for their Level Up.
238. Gray takes Synergy Link for their Level Up.
239. Outcome phase ends.
240. Cleanup phase starts.
241. Red discards Cutting Torch from their play zone.
242. Gray discards Synergy Link from their play zone.
243. Gray discards Pack Mule from their play zone.
244. Gray discards Hit 'n Run from their play zone.
245. Cleanup phase ends.
246. — end of turn 7 —
247. Floor 1 is clear.
248. Red shuffles 10 cards back in.
249. Gray shuffles 7 cards back in.
250. Floor 2 is built: 7 rooms.
251. NOTE — Floor 1 took 7 turns and we cleared all 7 rooms, 6 of them with a Level Up or Good Stuff. Nothing pushed us to hurry: no Flee, no Exhaust except none at all. It felt like a shopping trip, not danger. Every room was met on the nose with 2 to 4 cards.
252. Turn Start phase starts.
253. Revealed: Automated Defense Turret, Room 1-3, Overgrown Hydroponics Bay.
254. You are in: Room 1-3.
255. To the bottom of the Floor deck: Automated Defense Turret, Overgrown Hydroponics Bay.
256. Red draws Charge.
257. Red draws Fast Follow.
258. Red draws Charge.
259. Red draws Charge.
260. Gray draws Pick The Lock.
261. Gray draws Pivot.
262. Gray draws Pick The Lock.
263. Gray draws Synergy Link.
264. Turn Start phase ends.
265. Play phase starts.
266. Red pays with Charge, Charge, discarding them.
267. Red plays Charge.
268. Gray pays with Pick The Lock, discarding it.
269. Gray plays Synergy Link.
270. Synergy Link triggers: Gray draws Hit 'n Run.
271. Synergy Link triggers: Gray draws Pivot.
272. Gray pays with Pick The Lock, Hit 'n Run, discarding them.
273. Gray plays Pivot.
274. Play phase ends.
275. Outcome phase starts.
276. Oomph 3 and Scramble 6 met — Both players Level Up.
277. Room 1-3 is Cleared.
278. Room 1-3 triggers: Gray Levels Up and reveals Covering Fire, Quick Vault, One Man's Junk.
279. Room 1-3 triggers: Red Levels Up and reveals Second Wind, Brute Recycle, Second Wind.
280. Gray takes Quick Vault for their Level Up.
281. Pick The Lock is Scrapped.
282. Red takes Brute Recycle for their Level Up.
283. Charge is Scrapped.
284. Outcome phase ends.
285. Cleanup phase starts.
286. Red discards Charge from their play zone.
287. Gray discards Synergy Link from their play zone.
288. Gray discards Pivot from their play zone.
289. Cleanup phase ends.
290. — end of turn 8 —
291. Turn Start phase starts.
292. Revealed: Maintenance, Dark Room, Regular Monster 2.
293. You are in: Regular Monster 2.
294. To the bottom of the Floor deck: Maintenance, Dark Room.
295. Red draws Overdrive.
296. Red draws Fast Follow.
297. Red draws Overdrive.
298. Red draws Cutting Torch.
299. Gray draws Synergy Link.
300. Gray draws Pack Mule.
301. Gray draws Pick The Lock.
302. Gray draws Pick The Lock.
303. Turn Start phase ends.
304. Play phase starts.
305. Gray pays with Pick The Lock, discarding it.
306. Gray plays Pack Mule.
307. Red plays Fast Follow.
308. Red plays Fast Follow.
309. Gray pays with Pick The Lock, discarding it.
310. Gray plays Synergy Link.
311. Synergy Link triggers: Gray draws I Know Kung Fu.
312. Synergy Link triggers: Gray draws Pick The Lock.
313. Play phase ends.
314. Outcome phase starts.
315. Oomph 6 and Scramble 6 met — Both players Level Up.
316. Regular Monster 2 is Cleared.
317. Regular Monster 2 triggers: Red Levels Up and reveals Tag Team, Set 'Em Up, It Pays To Be Reckless.
318. Regular Monster 2 triggers: Gray Levels Up and reveals In Step, Catch Your Breath, Catch Your Breath.
319. Red takes Tag Team for their Level Up.
320. Charge is Scrapped.
321. Gray takes In Step for their Level Up.
322. Pick The Lock is Scrapped.
323. Outcome phase ends.
324. Cleanup phase starts.
325. Red discards Fast Follow from their play zone.
326. Red discards Fast Follow from their play zone.
327. Gray discards Pack Mule from their play zone.
328. Gray discards Synergy Link from their play zone.
329. Cleanup phase ends.
330. — end of turn 9 —
331. Turn Start phase starts.
332. Revealed: Gears & Glitch, Automated Defense Turret, Overgrown Hydroponics Bay.
333. NOTE — Level Up scrap: I typed 'choose Pick The Lock' meaning the copy in my discard pile, and the copy in Gray's hand was scrapped (hand went 3 to 2). With copies in hand and discard the CLI gives no way to say which pile, and does not say which it took.
334. You are in: Automated Defense Turret.
335. To the bottom of the Floor deck: Gears & Glitch, Overgrown Hydroponics Bay.
336. Red draws Heavy Pockets.
337. Red draws Heavy Pockets.
338. Gray's deck is empty — the discard pile shuffles in to make a new one (10 cards).
339. Gray draws Pack Mule.
340. Gray draws Pick The Lock.
341. Gray draws Pick The Lock.
342. Turn Start phase ends.
343. Play phase starts.
344. Gray pays with Pick The Lock, Pick The Lock, discarding them.
345. Gray plays Pivot.
346. Red plays Heavy Pockets.
347. Heavy Pockets triggers: Overdrive goes to Red's deck.
348. Red plays Overdrive.
349. Overdrive triggers: Red Exhausts Momentum Shift.
350. Play phase ends.
351. Outcome phase starts.
352. Scramble 6 met — Both players get Good Stuff.
353. Oomph 8 met — Both players may Scrap a card from their hand or discard pile.
354. Automated Defense Turret is Cleared.
355. Automated Defense Turret triggers: Red reveals Good Stuff: Grav Harness, Crowbar, Springy Boots.
356. Automated Defense Turret triggers: Gray reveals Good Stuff: Power Glove, Crowbar, Power Glove.
357. Red gets Springy Boots.
358. Red takes Springy Boots into hand.
359. Gray gets Power Glove.
360. Gray takes Power Glove into hand.
361. Charge is Scrapped.
362. Pick The Lock is Scrapped.
363. Outcome phase ends.
364. Cleanup phase starts.
365. Red discards Heavy Pockets from their play zone.
366. Red discards Overdrive from their play zone.
367. Gray discards Pivot from their play zone.
368. Cleanup phase ends.
369. — end of turn 10 —
370. Turn Start phase starts.
371. Revealed: Maintenance, Dark Room, Gears & Glitch.
372. You are in: Maintenance.
373. To the bottom of the Floor deck: Dark Room, Gears & Glitch.
374. Red draws Overdrive.
375. Red draws Fast Follow.
376. Gray draws Synergy Link.
377. Gray draws Quick Vault.
378. Turn Start phase ends.
379. Play phase starts.
380. Gray plays Quick Vault.
381. Quick Vault triggers: Gray draws Synergy Link.
382. Quick Vault triggers: Gray draws Hit 'n Run.
383. Red plays Fast Follow.
384. Gray pays with Hit 'n Run, discarding it.
385. Gray plays Synergy Link.
386. Synergy Link triggers: Gray draws Pick The Lock.
387. Synergy Link triggers: Gray draws In Step.
388. Play phase ends.
389. Outcome phase starts.
390. Oomph 6 met — Red Levels Up twice.
391. Scramble 6 met — Gray Levels Up twice.
392. Maintenance is Cleared.
393. Maintenance triggers: Gray Levels Up and reveals One Man's Junk, Sharing Is Caring, Quick Vault.
394. NOTE — Maintenance (Cap 3, Oomph 6 / Scramble 6 for two Level Ups each) was met with three cards that cost nothing to play: Quick Vault, Fast Follow free, Synergy Link. Power Glove and Springy Boots held in hand already gave 3 and 3 before a card was played. Four Level Ups for one discarded card felt far too cheap.
395. Gray takes Quick Vault for their Level Up.
396. Pick The Lock is Scrapped.
397. Maintenance triggers: Gray Levels Up and reveals Hack the Doors, Hit 'n Run, Hack the Doors.
398. Gray takes Hit 'n Run for their Level Up.
399. Pick The Lock is Scrapped.
400. Maintenance triggers: Red Levels Up and reveals Reckless Swing, Cross Punch, Junk Launcher.
401. Red takes Reckless Swing for their Level Up.
402. Maintenance triggers: Red Levels Up and reveals Bull Rush, Momentum Shift, Cross Punch.
403. Red takes Bull Rush for their Level Up.
404. Outcome phase ends.
405. Cleanup phase starts.
406. Red discards Fast Follow from their play zone.
407. Gray discards Quick Vault from their play zone.
408. Gray discards Synergy Link from their play zone.
409. Cleanup phase ends.
410. — end of turn 11 —
411. Turn Start phase starts.
412. Revealed: Overgrown Hydroponics Bay, Dark Room, Gears & Glitch.
413. You are in: Overgrown Hydroponics Bay.
414. To the bottom of the Floor deck: Dark Room, Gears & Glitch.
415. Red draws Overdrive.
416. Turn Start phase ends.
417. Play phase starts.
418. Gray pays with In Step, discarding it.
419. Gray plays Pack Mule.
420. Gray pays with I Know Kung Fu, discarding it.
421. Gray plays Synergy Link.
422. Synergy Link triggers: Gray draws Pivot.
423. Play phase ends.
424. Outcome phase starts.
425. Scramble 9 met — Both players get Good Stuff.
426. Overgrown Hydroponics Bay is Cleared.
427. Overgrown Hydroponics Bay triggers: Red reveals Good Stuff: Cutting Torch, Duct Tape & Wire, Electric Surge Suit.
428. Overgrown Hydroponics Bay triggers: Gray reveals Good Stuff: Springy Boots, Springy Boots, Duct Tape & Wire.
429. Red gets Electric Surge Suit.
430. Red takes Electric Surge Suit into hand.
431. Gray gets Springy Boots.
432. Gray takes Springy Boots into hand.
433. Outcome phase ends.
434. Cleanup phase starts.
435. Gray discards Pack Mule from their play zone.
436. Gray discards Synergy Link from their play zone.
437. Cleanup phase ends.
438. — end of turn 12 —
439. Turn Start phase starts.
440. Electric Surge Suit triggers: Red Exhausts Brute Recycle.
441. Revealed: Dark Room, Gears & Glitch.
442. You are in: Dark Room.
443. To the bottom of the Floor deck: Gears & Glitch.
444. Gray's deck is empty — the discard pile shuffles in to make a new one (10 cards).
445. Gray draws Hit 'n Run.
446. Turn Start phase ends.
447. Play phase starts.
448. Red pays with Overdrive, discarding it.
449. Red plays Heavy Pockets.
450. Heavy Pockets triggers: Overdrive goes to Red's deck.
451. Play phase ends.
452. Outcome phase starts.
453. Scramble 10 met — Both players Level Up.
454. Dark Room is Cleared.
455. Dark Room triggers: Red Levels Up and reveals Bull Rush, Break Through, Set 'Em Up.
456. Dark Room triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, In Step.
457. Red takes Bull Rush for their Level Up.
458. Gray takes In Step for their Level Up.
459. Outcome phase ends.
460. Cleanup phase starts.
461. Red discards Heavy Pockets from their play zone.
462. Cleanup phase ends.
463. — end of turn 13 —
464. Turn Start phase starts.
465. Electric Surge Suit triggers: Red Exhausts Overdrive.
466. You are in: Gears & Glitch.
467. Red draws Overdrive.
468. Red's deck is empty — the discard pile shuffles in to make a new one (10 cards).
469. Red draws Bull Rush.
470. Gray draws Hit 'n Run.
471. Turn Start phase ends.
472. Play phase starts.
473. Red pays with Overdrive, Bull Rush, discarding them.
474. Red plays Cutting Torch.
475. Play phase ends.
476. Outcome phase starts.
477. Oomph 10 met — Ascend, and both players Level Up.
478. Oomph 6 and Scramble 6 met — Ascend; one player Levels Up, and the other may Scrap a card from their hand or discard pile.
479. Gears & Glitch is Cleared.
480. Gears & Glitch triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, One Man's Junk.
481. Gray declines to take a Level Up card.
482. Gears & Glitch triggers: Red Levels Up and reveals Rhythm & Bruise, Junk Launcher, Break Through.
483. Gears & Glitch triggers: Gray Levels Up and reveals Catch Your Breath, Catch Your Breath, One Man's Junk.
484. Red declines to take a Level Up card.
485. Gray declines to take a Level Up card.
486. Outcome phase ends.
487. Cleanup phase starts.
488. Red discards Cutting Torch from their play zone.
489. Cleanup phase ends.
490. — end of turn 14 —
491. Floor 2 is clear.
492. Red shuffles 8 cards back in.
493. Gray shuffles 6 cards back in.
494. Floor 3 is built: 7 rooms.
495. Turn Start phase starts.
496. Revealed: Mercenaries, Gravity...Room, Slimy Bio-Hazard Containment.
497. You are in: Mercenaries.
498. To the bottom of the Floor deck: Gravity...Room, Slimy Bio-Hazard Containment.
499. Red draws Fast Follow.
500. Red draws Springy Boots.
501. Red draws Cutting Torch.
502. Red draws Reckless Swing.
503. Red draws Overdrive.
504. Gray draws In Step.
505. Gray draws Pivot.
506. Gray draws I Know Kung Fu.
507. Gray draws Quick Vault.
508. Gray draws Power Glove.
509. Turn Start phase ends.
510. Play phase starts.
511. Gray plays Quick Vault.
512. Quick Vault triggers: Gray draws Quick Vault.
513. Quick Vault triggers: Gray draws Synergy Link.
514. Gray pays with In Step, discarding it.
515. Gray plays I Know Kung Fu.
516. Red plays Fast Follow.
517. Play phase ends.
518. Outcome phase starts.
519. Oomph 11 met — Both players Level Up. Both players get Good Stuff.
520. Mercenaries is Cleared.
521. Mercenaries triggers: Red Levels Up and reveals Reckless Swing, Rhythm & Bruise, Tag Team.
522. Mercenaries triggers: Gray Levels Up and reveals Sharing Is Caring, Hack the Doors, Hack the Doors.
523. Red takes Tag Team for their Level Up.
524. Gray takes Hack the Doors for their Level Up.
525. Mercenaries triggers: Red reveals Good Stuff: A Pair Of Stitch-Em-Ups, Scrap Magnet, Riot Shield.
526. Mercenaries triggers: Gray reveals Good Stuff: Salvaged Blueprint, High-Frequency Scanner, Emergency Breaker.
527. Red gets A Pair Of Stitch-Em-Ups.
528. Red takes A Pair Of Stitch-Em-Ups into hand.
529. Gray gets Salvaged Blueprint.
530. Gray takes Salvaged Blueprint into hand.
531. Outcome phase ends.
532. Cleanup phase starts.
533. Red discards Fast Follow from their play zone.
534. Gray discards Quick Vault from their play zone.
535. Gray discards I Know Kung Fu from their play zone.
536. Cleanup phase ends.
537. — end of turn 15 —
538. Turn Start phase starts.
539. Revealed: Crumbling Armory, The Iron Sentinel, Scrap Pile.
540. You are in: Crumbling Armory.
541. To the bottom of the Floor deck: Scrap Pile, The Iron Sentinel.
542. Turn Start phase ends.
543. Play phase starts.
544. Gray plays Quick Vault.
545. Quick Vault triggers: Gray draws In Step.
546. Quick Vault triggers: Gray draws Hit 'n Run.
547. Gray plays Salvaged Blueprint.
548. Salvaged Blueprint triggers: Gray draws Springy Boots.
549. Salvaged Blueprint triggers: Gray draws Synergy Link.
550. Salvaged Blueprint triggers: Synergy Link goes to Gray's deck.
551. Gray pays with In Step, Hit 'n Run, discarding them.
552. Gray plays Pivot.
553. Red pays with Overdrive, discarding it.
554. Red plays Cutting Torch.
555. Play phase ends.
556. Outcome phase starts.
557. Oomph 11 met — Both players get 2 Good Stuff.
558. Scramble 6 met — Both players Level Up.
559. Crumbling Armory is Cleared.
560. Crumbling Armory triggers: Red reveals Good Stuff: Crowbar, Stim Pack, Power Glove.
561. Crumbling Armory triggers: Gray reveals Good Stuff: Riot Shield, Overcharged Battery, A Pair Of Stitch-Em-Ups.
562. Red gets Power Glove.
563. Red takes Power Glove into hand.
564. Gray gets Riot Shield.
565. Gray takes Riot Shield into hand.
566. Crumbling Armory triggers: Gray reveals Good Stuff: High-Frequency Scanner, Emergency Breaker, Power Glove.
567. Crumbling Armory triggers: Red reveals Good Stuff: Stim Pack, Power Glove, A Pair Of Stitch-Em-Ups.
568. Gray gets Power Glove.
569. Gray takes Power Glove into hand.
570. Red gets Power Glove.
571. Red takes Power Glove into hand.
572. Crumbling Armory triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, I'll Take That.
573. Crumbling Armory triggers: Red Levels Up and reveals Brute Recycle, Zen Mode, Reckless Swing.
574. Gray declines to take a Level Up card.
575. Red takes Reckless Swing for their Level Up.
576. Outcome phase ends.
577. Cleanup phase starts.
578. Red discards Cutting Torch from their play zone.
579. Gray discards Quick Vault from their play zone.
580. Gray discards Salvaged Blueprint from their play zone.
581. Gray discards Pivot from their play zone.
582. Cleanup phase ends.
583. — end of turn 16 —
584. NOTE — Floor 3, two rooms in: every room so far has been cleared at its top threshold. Held Good Stuff (Power Glove, Springy Boots) gives 6 Oomph and 6 Scramble before we play. I am starting to skip Level Up cards because the deck does not need them.
585. Turn Start phase starts.
586. Revealed: Outrun The Laser, Gravity...Room, Slimy Bio-Hazard Containment.
587. You are in: Gravity...Room.
588. To the bottom of the Floor deck: Outrun The Laser, Slimy Bio-Hazard Containment.
589. Turn Start phase ends.
590. Play phase starts.
591. Play phase ends.
592. Outcome phase starts.
593. Oomph 6 and Scramble 6 met — Both players Level Up.
594. Gravity...Room is Cleared.
595. Gravity...Room triggers: Gray Levels Up and reveals One Man's Junk, Covering Fire, Catch Your Breath.
596. Gravity...Room triggers: Red Levels Up and reveals Second Wind, Second Wind, Set 'Em Up.
597. NOTE — Gravity...Room (Heavy, Oomph 6 and Scramble 6) was cleared without playing a card. Held Good Stuff alone made Oomph 12, Scramble 6. Neither player did anything this turn. Heavy never mattered because nothing was played.
598. Gray declines to take a Level Up card.
599. Red declines to take a Level Up card.
600. Outcome phase ends.
601. Cleanup phase starts.
602. Cleanup phase ends.
603. — end of turn 17 —
604. Turn Start phase starts.
605. Revealed: Scrap Pile, The Iron Sentinel, Outrun The Laser.
606. You are in: Scrap Pile.
607. To the bottom of the Floor deck: Outrun The Laser, The Iron Sentinel.
608. Turn Start phase ends.
609. Play phase starts.
610. Play phase ends.
611. Outcome phase starts.
612. Oomph 11 met — Both Players get Good Stuff.
613. Scrap Pile is Cleared.
614. Scrap Pile triggers: Red reveals Good Stuff: Springy Boots, Scrap Magnet, Duct Tape & Wire.
615. Scrap Pile triggers: Gray reveals Good Stuff: Pocket Dynamo, Overcharged Battery, Overcharged Battery.
616. Red gets Springy Boots.
617. Red takes Springy Boots into hand.
618. Gray gets Overcharged Battery.
619. Gray takes Overcharged Battery into hand.
620. Outcome phase ends.
621. Cleanup phase starts.
622. Cleanup phase ends.
623. — end of turn 18 —
624. Turn Start phase starts.
625. Revealed: Slimy Bio-Hazard Containment, Outrun The Laser, The Iron Sentinel.
626. You are in: Outrun The Laser.
627. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
628. Turn Start phase ends.
629. Play phase starts.
630. Gray pays with Synergy Link, discarding it.
631. Gray plays Overcharged Battery.
632. Overcharged Battery triggers: Gray draws Synergy Link.
633. Gray plays Riot Shield.
634. Play phase ends.
635. Outcome phase starts.
636. Scramble 10 met — Both players Level Up.
637. Outrun The Laser is Cleared.
638. Outrun The Laser triggers: Red Levels Up and reveals It Pays To Be Reckless, Junk Launcher, Cross Punch.
639. Outrun The Laser triggers: Gray Levels Up and reveals One Man's Junk, Catch Your Breath, Hack the Doors.
640. Red declines to take a Level Up card.
641. Gray declines to take a Level Up card.
642. Riot Shield triggers: Gray takes Riot Shield into hand.
643. Outcome phase ends.
644. Cleanup phase starts.
645. Gray discards Overcharged Battery from their play zone.
646. Cleanup phase ends.
647. — end of turn 19 —
648. Turn Start phase starts.
649. Revealed: The Iron Sentinel, Slimy Bio-Hazard Containment.
650. You are in: The Iron Sentinel.
651. To the bottom of the Floor deck: Slimy Bio-Hazard Containment.
652. Turn Start phase ends.
653. Play phase starts.
654. Play phase ends.
655. Outcome phase starts.
656. Oomph 7 and Scramble 7 met — Ascend, and both players Level Up.
657. The Iron Sentinel is Cleared.
658. The Iron Sentinel triggers: Gray Levels Up and reveals Sharing Is Caring, I'll Take That, I'll Take That.
659. The Iron Sentinel triggers: Red Levels Up and reveals Cross Punch, Momentum Shift, Set 'Em Up.
660. NOTE — The Iron Sentinel, the Floor 3 Stairwell (Oomph 7 and Scramble 7), was cleared without playing a card: held Good Stuff made Oomph 12, Scramble 9. That is three of the last four turns with no card needed from either player. Also: 'choose Iron Sentinel' was refused with only 'Waiting on: Enter which room?'; the name needs its leading The and the refusal did not say the name was the problem.
661. Gray declines to take a Level Up card.
662. Red declines to take a Level Up card.
663. Outcome phase ends.
664. Cleanup phase starts.
665. Cleanup phase ends.
666. — end of turn 20 —
667. Floor 3 is clear.
668. Red shuffles 11 cards back in.
669. Gray shuffles 16 cards back in.
670. Floor 4 is built: 7 rooms.
671. Turn Start phase starts.
672. Revealed: Oasis of Doom, Communist Botox Lab, Laser Grid.
673. You are in: Laser Grid.
674. To the bottom of the Floor deck: Communist Botox Lab, Oasis of Doom.
675. Red draws Electric Surge Suit.
676. Red draws Springy Boots.
677. Red draws Tag Team.
678. Red draws Tag Team.
679. Red draws Bull Rush.
680. Gray draws Springy Boots.
681. Gray draws Pivot.
682. Gray draws Power Glove.
683. Gray draws Overcharged Battery.
684. Gray draws I Know Kung Fu.
685. Turn Start phase ends.
686. Play phase starts.
687. Play phase ends.
688. Outcome phase starts.
689. Scramble 8 met — Both players Level Up.
690. Laser Grid is Cleared.
691. Laser Grid triggers: Gray Levels Up and reveals Covering Fire, One Man's Junk, Covering Fire.
692. Laser Grid triggers: Red Levels Up and reveals Break Through, Break Through, Rhythm & Bruise.
693. Gray declines to take a Level Up card.
694. Red declines to take a Level Up card.
695. Outcome phase ends.
696. Cleanup phase starts.
697. Cleanup phase ends.
698. — end of turn 21 —
699. Turn Start phase starts.
700. Electric Surge Suit triggers: Red Exhausts A Pair Of Stitch-Em-Ups.
701. Revealed: Regular Monster 4, Ticking Time Bomb, Vacuum Chamber.
702. You are in: Regular Monster 4.
703. To the bottom of the Floor deck: Vacuum Chamber, Ticking Time Bomb.
704. Turn Start phase ends.
705. Play phase starts.
706. Gray pays with Pivot, discarding it.
707. Gray plays Overcharged Battery.
708. Overcharged Battery triggers: Gray draws Pack Mule.
709. Gray plays I Know Kung Fu.
710. Play phase ends.
711. Outcome phase starts.
712. Oomph 14 met — Both players get Good Stuff. Both players Level Up.
713. Regular Monster 4 is Cleared.
714. Regular Monster 4 triggers: Red reveals Good Stuff: Riot Shield, Stim Pack, Automated Salvage Kit.
715. Regular Monster 4 triggers: Gray reveals Good Stuff: Springy Boots, Cutting Torch, Pocket Dynamo.
716. Red gets Riot Shield.
717. Red takes Riot Shield into hand.
718. Gray gets Springy Boots.
719. Gray takes Springy Boots into hand.
720. Regular Monster 4 triggers: Gray Levels Up and reveals Catch Your Breath, One Man's Junk, Catch Your Breath.
721. Regular Monster 4 triggers: Red Levels Up and reveals Junk Launcher, Rhythm & Bruise, Reckless Swing.
722. Gray declines to take a Level Up card.
723. Red declines to take a Level Up card.
724. Outcome phase ends.
725. Cleanup phase starts.
726. Gray discards Overcharged Battery from their play zone.
727. Gray discards I Know Kung Fu from their play zone.
728. Cleanup phase ends.
729. — end of turn 22 —
730. Turn Start phase starts.
731. Electric Surge Suit triggers: Red Exhausts Reckless Swing.
732. Revealed: Sexy Blob, Communist Botox Lab, Oasis of Doom.
733. You are in: Sexy Blob.
734. To the bottom of the Floor deck: Communist Botox Lab, Oasis of Doom.
735. Gray draws Synergy Link.
736. Turn Start phase ends.
737. Play phase starts.
738. Red pays with Tag Team, discarding it.
739. Red plays Bull Rush.
740. Gray pays with Pack Mule, discarding it.
741. Gray plays Synergy Link.
742. Synergy Link triggers: Gray draws In Step.
743. Synergy Link triggers: Gray draws In Step.
744. Red pays with Riot Shield, discarding it.
745. Red plays Tag Team.
746. Tag Team triggers: Red draws Cutting Torch.
747. Tag Team triggers: Gray draws Hit 'n Run.
748. Gray pays with In Step, discarding it.
749. Gray plays Hit 'n Run.
750. NOTE — Sexy Blob, the Floor 4 Stairwell: first turn since Floor 2 that needed real play. Held stuff gave Oomph 6, Scramble 12; we played four cards to reach 15 and 21 and take both rewards. It was a puzzle about greed, not about survival. Bull Rush got its +3 from the Electric Surge Suit's Start of Turn Exhaust from the deck, which I did not expect but which matches its text.
751. Play phase ends.
752. Outcome phase starts.
753. Oomph 14 met — Both players get Good Stuff. Both players get Good Stuff. Ascend.
754. Scramble 14 met — Both players Level Up. Both players Level Up. Ascend.
755. Sexy Blob is Cleared.
756. Sexy Blob triggers: Red Levels Up and reveals Brute Recycle, Zen Mode, Second Wind.
757. Sexy Blob triggers: Gray Levels Up and reveals Hack the Doors, Sharing Is Caring, I'll Take That.
758. Red declines to take a Level Up card.
759. Gray declines to take a Level Up card.
760. Sexy Blob triggers: Red Levels Up and reveals Set 'Em Up, Second Wind, It Pays To Be Reckless.
761. Sexy Blob triggers: Gray Levels Up and reveals I'll Take That, Covering Fire, Covering Fire.
762. Red declines to take a Level Up card.
763. Gray declines to take a Level Up card.
764. Sexy Blob triggers: Red reveals Good Stuff: Duct Tape & Wire, Scrap Magnet, High-Frequency Scanner.
765. Sexy Blob triggers: Gray reveals Good Stuff: Duct Tape & Wire, Crowbar, Pocket Dynamo.
766. Red gets Duct Tape & Wire.
767. Red takes Duct Tape & Wire into hand.
768. Gray gets Duct Tape & Wire.
769. Gray takes Duct Tape & Wire into hand.
770. Sexy Blob triggers: Gray reveals Good Stuff: Salvaged Blueprint, Crowbar, Crowbar.
771. Sexy Blob triggers: Red reveals Good Stuff: Grav Harness, Crowbar, Power Glove.
772. Gray gets Salvaged Blueprint.
773. Gray takes Salvaged Blueprint into hand.
774. Red gets Power Glove.
775. Red takes Power Glove into hand.
776. Outcome phase ends.
777. Cleanup phase starts.
778. Red discards Bull Rush from their play zone.
779. Red discards Tag Team from their play zone.
780. Gray discards Synergy Link from their play zone.
781. Gray discards Hit 'n Run from their play zone.
782. Cleanup phase ends.
783. — end of turn 23 —
784. Floor 4 is clear.
785. Red shuffles 11 cards back in.
786. Gray shuffles 13 cards back in.
787. Floor 5 is built: 7 rooms.
788. Turn Start phase starts.
789. Revealed: Monster 5-2, Bubbly Slime Monster, Double Dark Hallway of Death.
790. NOTE — Floor 5 opens with rooms asking Oomph 3 and Scramble 3, or 7 and 7, or 8. These are lower than Floor 2 asked (6 and 6, 10). With 26 and 22 card decks full of Good Stuff the top floor reads as the easiest floor in the tower.
791. You are in: Double Dark Hallway of Death.
792. To the bottom of the Floor deck: Bubbly Slime Monster, Monster 5-2.
793. Red draws Riot Shield.
794. Red draws Power Glove.
795. Red draws Heavy Pockets.
796. Red draws Springy Boots.
797. Gray draws Salvaged Blueprint.
798. Gray draws Pivot.
799. Gray draws Pack Mule.
800. Gray draws Power Glove.
801. Turn Start phase ends.
802. Play phase starts.
803. Gray plays Salvaged Blueprint.
804. Salvaged Blueprint triggers: Gray draws Riot Shield.
805. Salvaged Blueprint triggers: Gray draws Springy Boots.
806. Salvaged Blueprint triggers: Pivot goes to Gray's deck.
807. Red pays with Heavy Pockets, discarding it.
808. Red plays Riot Shield.
809. Gray pays with Pack Mule, discarding it.
810. Gray plays Riot Shield.
811. Play phase ends.
812. Outcome phase starts.
813. Oomph 8 met — Both players get Good Stuff.
814. Scramble 8 met — Both players Level Up.
815. Double Dark Hallway of Death is Cleared.
816. Double Dark Hallway of Death triggers: Red Levels Up and reveals Cross Punch, Junk Launcher, Momentum Shift.
817. Double Dark Hallway of Death triggers: Gray Levels Up and reveals One Man's Junk, Catch Your Breath, One Man's Junk.
818. Red declines to take a Level Up card.
819. Gray declines to take a Level Up card.
820. Double Dark Hallway of Death triggers: Gray reveals Good Stuff: Duct Tape & Wire, Cutting Torch, Springy Boots.
821. Double Dark Hallway of Death triggers: Red reveals Good Stuff: Duct Tape & Wire, Scrap Magnet, Riot Shield.
822. Gray gets Springy Boots.
823. Gray takes Springy Boots into hand.
824. Red gets Riot Shield.
825. Red takes Riot Shield into hand.
826. Riot Shield triggers: Red takes Riot Shield into hand.
827. Riot Shield triggers: Gray takes Riot Shield into hand.
828. Outcome phase ends.
829. Cleanup phase starts.
830. Gray discards Salvaged Blueprint from their play zone.
831. Cleanup phase ends.
832. — end of turn 24 —
833. Turn Start phase starts.
834. Revealed: The Authorities, Monster 5-4, Comrade Black.
835. You are in: The Authorities.
836. To the bottom of the Floor deck: Comrade Black, Monster 5-4.
837. Red draws Heavy Pockets.
838. Gray draws Pivot.
839. Turn Start phase ends.
840. Play phase starts.
841. Play phase ends.
842. Outcome phase starts.
843. Scramble 6 met — Gray Levels Up. Red gets Bad Stuff
844. Oomph 6 and Scramble 6 met — Both players get 2 Good Stuff
845. The Authorities is Cleared.
846. The Authorities triggers: Gray Levels Up and reveals Catch Your Breath, Sharing Is Caring, I'll Take That.
847. NOTE — The Authorities: with Oomph 6 and Scramble 9 from held stuff, both thresholds of the first challenge were met, and the rule 'the one printed furthest down' forced the Scramble line: Gray Levels Up, Red gets Bad Stuff. We could not choose the Oomph line. No card was played this turn either.
848. Gray declines to take a Level Up card.
849. The Authorities triggers: Red gets Corrosive Acid.
850. The Authorities triggers: Red takes Corrosive Acid into hand.
851. The Authorities triggers: Red reveals Good Stuff: High-Frequency Scanner, Emergency Breaker, Stim Pack.
852. The Authorities triggers: Gray reveals Good Stuff: Crowbar, Overcharged Battery, A Pair Of Stitch-Em-Ups.
853. Red gets Emergency Breaker.
854. Red takes Emergency Breaker into hand.
855. Gray gets Overcharged Battery.
856. Gray takes Overcharged Battery into hand.
857. The Authorities triggers: Red reveals Good Stuff: Emergency Breaker, High-Frequency Scanner, Stim Pack.
858. The Authorities triggers: Gray reveals Good Stuff: A Pair Of Stitch-Em-Ups, Duct Tape & Wire, Scrap Magnet.
859. NOTE — Question, not a finding: Red's two Good Stuff reveals from The Authorities were 'High-Frequency Scanner, Emergency Breaker, Stim Pack' and then, after keeping Emergency Breaker, 'Emergency Breaker, High-Frequency Scanner, Stim Pack'. At Crumbling Armory Red saw 'Crowbar, Stim Pack, Power Glove' then 'Stim Pack, Power Glove, Stitch-Em-Ups'. The rulebook sends the two not chosen to the bottom of the pool. Either the pool has many copies or the unchosen cards came back. I cannot tell from the table.
860. Red gets Emergency Breaker.
861. Red takes Emergency Breaker into hand.
862. Gray gets Duct Tape & Wire.
863. Gray takes Duct Tape & Wire into hand.
864. Outcome phase ends.
865. Cleanup phase starts.
866. Cleanup phase ends.
867. — end of turn 25 —
868. Turn Start phase starts.
869. Corrosive Acid triggers: Red Exhausts Heavy Pockets.
870. Revealed: Monster 5-3, Bubbly Slime Monster, Monster 5-2.
871. You are in: Monster 5-3.
872. To the bottom of the Floor deck: Bubbly Slime Monster, Monster 5-2.
873. Turn Start phase ends.
874. Play phase starts.
875. Red pays with Heavy Pockets, discarding it.
876. Red plays Emergency Breaker.
877. Emergency Breaker triggers: Corrosive Acid is Scrapped.
878. Emergency Breaker triggers: Gray draws Hack the Doors.
879. Heavy triggers: Red Exhausts A Pair Of Stitch-Em-Ups.
880. Play phase ends.
881. Outcome phase starts.
882. Oomph 6 and Scramble 6 met — Both players Level Up.
883. Monster 5-3 is Cleared.
884. Monster 5-3 triggers: Gray Levels Up and reveals Hack the Doors, Covering Fire, Covering Fire.
885. Monster 5-3 triggers: Red Levels Up and reveals Set 'Em Up, Cross Punch, Break Through.
886. Gray declines to take a Level Up card.
887. Red declines to take a Level Up card.
888. Outcome phase ends.
889. Cleanup phase starts.
890. Red discards Emergency Breaker from their play zone.
891. Cleanup phase ends.
892. — end of turn 26 —
893. Turn Start phase starts.
894. Revealed: Comrade Black, Monster 5-4, Bubbly Slime Monster.
895. You are in: Comrade Black.
896. To the bottom of the Floor deck: Bubbly Slime Monster, Monster 5-4.
897. Turn Start phase ends.
898. Play phase starts.
899. Gray pays with Hack the Doors, Riot Shield, discarding them.
900. Gray plays Pivot.
901. Heavy triggers: Gray Exhausts Salvaged Blueprint.
902. Play phase ends.
903. Outcome phase starts.
904. Oomph 10 and Scramble 6 met — Both players Level Up. Both players may Scrap a card from their hand or discard pile. Ascend.
905. Comrade Black is Cleared.
906. Comrade Black triggers: Red Levels Up and reveals Break Through, Rhythm & Bruise, Reckless Swing.
907. Comrade Black triggers: Gray Levels Up and reveals I'll Take That, One Man's Junk, Catch Your Breath.
908. Red declines to take a Level Up card.
909. Gray declines to take a Level Up card.
910. Outcome phase ends.
911. Cleanup phase starts.
912. Gray discards Pivot from their play zone.
913. Cleanup phase ends.
914. — end of turn 27 —
915. Floor 5 is clear.
916. Red shuffles 9 cards back in.
917. Gray shuffles 11 cards back in.
918. The Roof is built: 1 rooms.
919. Turn Start phase starts.
920. You are in: The Supreme Commander.
921. Red draws Duct Tape & Wire.
922. Red draws Heavy Pockets.
923. Red draws Riot Shield.
924. Red draws Bull Rush.
925. Red draws Cutting Torch.
926. Gray draws Salvaged Blueprint.
927. Gray draws Overcharged Battery.
928. Gray draws In Step.
929. Gray draws Pivot.
930. Gray draws Springy Boots.
931. Turn Start phase ends.
932. Play phase starts.
933. Gray plays Salvaged Blueprint.
934. Salvaged Blueprint triggers: Gray draws Salvaged Blueprint.
935. Salvaged Blueprint triggers: Gray draws Hit 'n Run.
936. Salvaged Blueprint triggers: Salvaged Blueprint goes to Gray's deck.
937. Gray pays with In Step, discarding it.
938. Gray plays Overcharged Battery.
939. Overcharged Battery triggers: Gray draws Salvaged Blueprint.
940. Red plays Cutting Torch.
941. Red pays with Bull Rush, discarding it.
942. Red plays Duct Tape & Wire.
943. Red pays with Heavy Pockets, discarding it.
944. Red plays Riot Shield.
945. NOTE — The Roof: The Supreme Commander (Oomph 11 and Scramble 11) fell on the first turn with five cards from fresh hands. It asked less than the Floor 4 Stairwell (14 or 14) and was the same size as a Floor 3 room. The final fight had no tension.
946. Play phase ends.
947. Outcome phase starts.
948. Oomph 11 and Scramble 11 met — You Win!
949. The Supreme Commander is Cleared.
950. Riot Shield triggers: Red takes Riot Shield into hand.
951. Outcome phase ends.
952. Cleanup phase starts.
953. Red discards Cutting Torch from their play zone.
954. Red discards Duct Tape & Wire from their play zone.
955. Gray discards Salvaged Blueprint from their play zone.
956. Gray discards Overcharged Battery from their play zone.
957. Cleanup phase ends.
958. — end of turn 28 —
959. The Roof is clear.
960. You reach the rooftop. You win.

The Roof · turn 28 · GameOver   floor deck 0, cleared 28   Good Stuff 26, Bad Stuff 19
Red: live 29 (deck 24, discard 4, hand 1), exhaust 0
    Riot Shield [cost 1; Oomph 1, Scramble 3; Good Stuff] — If the room is Cleared, return this card to your hand at the end of the Outcome phase.
Gray: live 25 (deck 18, discard 3, hand 4), exhaust 0
    Pivot [cost 2; Oomph 4, Scramble 4] — The next card Red plays this turn costs 1 fewer card to play.
    Springy Boots [cost 0; Scramble 3; Good Stuff] — Holding: +3 Scramble.
    Hit 'n Run [cost 1; Oomph 2, Scramble 2] — Move a card from your Exhaust pile onto the bottom of your deck.
    Salvaged Blueprint [cost 0; Good Stuff] — Play: Draw 2 cards, then place 1 card from your hand on top of your deck.
Outcome: Victory

seed 770002, 273 commands replayed, recorded on R46.C71-v40, under rule set a-numbers (hash 2b2a5ac3b7e5; proposed, not a ruling), floor 6, turn 28, Victory.
```
