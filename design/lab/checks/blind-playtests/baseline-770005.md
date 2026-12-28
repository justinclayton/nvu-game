# Blind playtest: baseline rules, seed 770005

- **When:** 2026-12-28.
- **Kit revision:** `R46.C71-v43` (as `bin/nvu revision` prints it). Current rules, no rule set.
- **How:** one agent playing both seats through `bin/nvu play`, source-blind. Read only `rulebook.md`, the playtest skill, `bin/nvu help`, `bin/nvu card` and what the CLI printed. Nothing under `app/src`, `design/lab`, `design/playtests`, no tests, no sim, no bot.
- **Seed:** 770005. Run file: `design/lab/checks/blind-playtests/baseline-770005.json`.
- **Outcome:** Victory on turn 29, on the second turn on the Roof, after 3 Flees.

The notes are the agent's, tagged `[agent]`. Nothing here is a ruling. Suspected bugs were checked against the rulebook and printed card text only.

## Summary table

| Measure | Value |
| --- | --- |
| Outcome | Victory |
| Floor reached | Roof (cleared) |
| Turns | 29 (Floor 1: 7, Floor 2: 3, Floor 3: 8, Floor 4: 5, Floor 5: 4, Roof: 2) |
| Flees | 3 (turns 9, 11, 28) |
| Turns where a Flee directly followed a Flee | 0 |
| Turns where both characters played at least one card | 22 of 29 (not on turns 5, 7, 9, 15, 18, 27, 28) |
| Best Oomph and Scramble in one turn on the last floor reached | Roof: O31 and S32 against O30 and S30, both on turn 29. The turn before made O4 S0. |
| Same, Floor 5 Stairwell | O26 and S16 against O25 and S16 |
| Feel | Mostly a walkover with two short "in over your head" spells. Never a wall. See below. |

**Feel, in plain observations.**

- Floor 1 was a walkover. Every room cleared on the first try. Red sat out two turns because Gray's one Oomph card covered the Oomph side alone.
- The start of Floor 2 and the start of Floor 3 were the only stretches that felt like "in over your head, reacting to what is in front of you". Both Flees there had the same cause: Gray's hand was five cost-2 cards, so Gray could play one card and Scramble 8 could not be made by any line.
- From the middle of Floor 3 the game turned into running an engine. Holding Good Stuff (Springy Boots, Power Glove) gave a free pool of about O6 S9 before any card was played. Grav Harness with Quick Vault, Stim Pack and I Know Kung Fu let Gray draw the whole deck in a turn. After that no room on Floors 3, 4 or 5 was fled.
- The Roof was a two-turn puzzle. The first Roof turn was a planned Flee. It did not feel like a wall because Exhaust 5 let us throw away the weak opening hands and keep the good cards we had peeked.
- We were never close to going Down. Lowest live count was Red 7 in the middle of turn 10, on the turn we Ascended.

**What a Flee cost.**

- Turn 9 (Regular Monster 2, "Both players get Bad Stuff"): Gray got Torn Seal, Red got Faceful Of Slime. Torn Seal cost one card to scrap the next turn. Faceful Of Slime kept coming back to the top of Red's deck and was not scrapped until turn 23. That was the most lasting cost of any Flee.
- Turn 11 (Gravity...Room, "Both players Exhaust 2"): Gray exhausted two Pick The Locks out of the discard pile. That was a gain: the worst cards left the deck for the floor. Red exhausted Junk Launcher and a discarded Fast Follow. Close to free.
- Turn 28 (The Supreme Commander, "Both players Exhaust 5"): Red lost Junk Launcher, two Heavy Pockets and two unseen deck cards (Zen Mode, Pocket Dynamo). Gray exhausted the whole hand (Pick The Lock, I'll Take That, Hit 'n Run, Pivot, High-Frequency Scanner). It read as a mulligan with deck thinning, not a punishment.

**What we did with the hand on a Flee turn.**

- Turn 9: Gray played one Pick The Lock and paid with two more, only to cycle a clogged hand. Red played nothing and held three Overdrives and Bull Rush for the next turn. That held hand cleared the Floor 2 Stairwell on turn 10.
- Turn 11: Red played Momentum Shift hoping to draw It Pays To Be Reckless, missed, and used its "Exhaust 1 from hand" on Faceful Of Slime. Gray again played a Pick The Lock paying with two more.
- Turn 28: Red played Momentum Shift to see two more cards and exhausted Torn Seal with it. Gray played nothing, kept the three good cards the Scanner had shown on top of the deck, and gave up the whole hand to the Exhaust 5 so the next draw would be those cards.

## How the run went

**Floor 1 (turns 1 to 7).** Thresholds of 4 and 5. We cleared all six rooms before the Stairwell because nothing punishes staying. That was 13 Level Ups and one Good Stuff. Every Level Up also scrapped a starter. Gray took I Know Kung Fu on turn 2, an Oomph 5 card for cost 1, and from then on Gray could meet small Oomph thresholds alone.

**Floor 2 (turns 8 to 10).** Room 1-3 fell to Pack Mule: Gray took two Charges out of Red's hand and paid for Pivot with them. Turn 9 was an Ambush (Regular Monster 2, O8 and S8). Gray held four Pick The Locks and a Pivot and could play one card. We fled. On turn 10 the Stairwell showed while Red still held Oomph 14, so we took the Ascend and left five rooms behind, including Maintenance with its two Level Ups each. Maintenance sat in the same flip group as the Ambush room, so we judged we would not reach it without first clearing the room we had just failed.

**Floor 3 (turns 11 to 18).** Two of the first three rooms asked for 15. We took Gravity...Room (O8 and S8, Heavy) and fled for the same reason as turn 9. Then Mercenaries at O15 gave a Level Up and Good Stuff each, and the Good Stuff was Springy Boots and Power Glove. Scrap Pile and Crumbling Armory added a second Glove, Riot Shield, Grav Harness, a Scanner and a second Boots. By turn 15 the pool stood at O6 S6 before a card was played and Red stopped needing to play. We then cleared every remaining room, including Outrun The Laser at S14 and both sides of Slimy Bio-Hazard Containment (O15 and S15) in one turn.

**Floor 4 (turns 19 to 23).** The Ascend shuffled the held items back into decks of 24 and 22. It did not matter much. The Ambush room was cleared at O20 on turn 19. We skipped ten Level Ups on this floor because the reward pools only offered filler. On turn 23 Gray drew 14 cards in the Play phase and we met O20 and S20 on the Stairwell together.

**Floor 5 (turns 24 to 27).** The Ambush Heavy room (O15 and S15) opened the floor and was cleared with exactly 15 and 15. The Authorities and the Double Dark Hallway gave six more Good Stuff. Comrade Black (O25 and S16, Heavy) fell on turn 27 with Gray playing every card.

**Roof (turns 28 to 29).** O30 and S30. Turn 28 made O4. Turn 29 Gray opened with Grav Harness, I Know Kung Fu and a Scanner, drew the entire deck, and then kept redrawing its own payments because each Scramble card played triggered a Kung Fu draw that reshuffled the discard pile. Final pool O31 S32.

## Notes

1. `[agent]` (log line 261) "Floor 1 took 7 turns with no Flee. We farmed every room for Level Ups before the Stairwell because nothing punishes lingering. Red sat out turns 5 and 7: Gray's I Know Kung Fu alone met the Oomph side. Felt like a walkover."

   The rulebook has no cost for an extra turn on a floor. A cleared room leaves the Floor deck, so each turn spent is pure gain while rooms are clearable. Question for the designer: is a full sweep of Floor 1 the intended opening?

2. `[agent]` (log line 313) "Turn 9: Ambush forced Regular Monster 2 (O8 and S8, or S10). Gray drew four Pick The Lock and a Pivot: five cost-2 cards means one play, Scramble 4. Red's best Scramble is Bull Rush 2. No line reaches S8, so we Flee. Gray plays one Pick The Lock paying with two more just to cycle the clogged hand; Red holds three Overdrives for next turn."

   A hand of five cost-2 cards plays exactly one card. The Gray starter deck still held five Pick The Locks at this point. The Flee was decided by the draw, not by a choice.

3. `[agent]` (log line 332) "Turn 10: Stairwell Gears & Glitch revealed while Red holds exactly Oomph 14 (three Overdrives plus Bull Rush). We wanted Maintenance (two Level Ups each) but it sits in the same flip group as the Ambush room we just failed, so every time it shows the Ambush takes the turn. Gray cannot make Scramble 8 reliably. We take the sure Ascend with two Level Ups and leave five Floor 2 rooms unseen or unplayed."

   Because passed rooms go to the bottom together, an Ambush room keeps travelling with the rooms it was revealed with. Question: is it intended that an Ambush room can shadow two other rooms for the whole floor?

4. `[agent]` (log line 392) "Turn 11, Floor 3: thresholds jump to 15 on two of the first three rooms. Took Gravity Room (O8 and S8). Gray again holds three Pick The Lock; S8 needs two cost-2 Scramble cards, six cards from a hand of five. Red gambled Momentum Shift for It Pays To Be Reckless and missed. Flee. Gray cycles Pick The Locks."

5. `[agent]` (log line 410) "Flee penalty 'Exhaust 2' let Gray pick two Pick The Locks out of the discard pile. That thins the worst cards for the rest of the floor, so the penalty felt like a small favour, not a cost. Red exhausted Junk Launcher and a discarded Fast Follow."

   This matches the rulebook keyword `Exhaust X`: "Choose each card: a card from your hand, the top card of your deck, or a card from your discard pile." Question: should a Flee penalty be able to remove the player's worst cards by choice?

6. `[agent]` (log line 583) "Turn 15: Red now holds two Power Gloves, Springy Boots and Riot Shield. The pool starts at O6 S6 before a card is played (Gray holds Boots too). Red did not play a card this turn and had no reason to. Holding items turn Red into a passive stat stick who draws one card a turn."

   Held items fill hand slots, so the player who holds them draws less and plays less. Red played no card on turns 15, 18 and 27.

7. `[agent]` (log line 706) "Floor 3 done on turn 18 after one Flee. Once we had Holding Good Stuff (Boots, Gloves) and Grav Harness with draw cards, every room on the floor fell, including S14 and the O15/S15 pair. Good Stuff did more for us than any Level Up card. On Ascend all the held items go back into the deck, so the passive pool resets."

8. `[agent]` (log line 822) "Floor 4 Level Ups: Gray has skipped four in a row. The Gray reward pool keeps showing One Man's Junk, Catch Your Breath, Covering Fire, In Step, Sharing Is Caring. Nothing in it raises Scramble, and with a 22 card deck we no longer want filler."

   Over the run we declined 15 Level Ups, ten on Floor 4 and five on Floor 5. "Both players Level Up" had stopped being a reward by then.

9. `[agent]` (log line 849) "Turn 22: Salvaged Blueprint with Grav Harness held. Blueprint drew 2, Harness drew 2 more (Pick The Lock, I'll Take That). The 'place 1 card from your hand on top of your deck' prompt listed only 8 of my 10 hand cards: the two Harness draws were not offered. I wanted to put Pick The Lock back and could not. Looks like the choice was built before the Harness draws landed."

   Seen again on turn 25: Blueprint drew Duck Under and Stim Pack, Harness drew Pivot and Quick Vault, and the prompt offered nine cards without Pivot and Quick Vault. Salvaged Blueprint prints "Draw 2 cards, then place 1 card from your hand on top of your deck." The cards Harness adds are in the hand by then, so they should be choosable. Suspected engine mismatch.

10. `[agent]` (log line 943) "Floor 4 cleared in 5 turns with no Flee, skipping two rooms. On the Stairwell Gray played 7 cards and drew 14 through Kung Fu, Quick Vaults and Grav Harness; we met O20 and S20 together. All four Level Ups from it were skipped as filler. No clock means we only enter the Stairwell when the hand is already enough."

11. `[agent]` (log line 1200) "Roof, turn 28: Supreme Commander asks O30 and S30, Relentless, Flee is Exhaust 5 each. After the Ascend shuffle all our held items are spread through decks of 32 and 26, and the opening hands make about O10 S8. We cannot win this turn. Plan: treat Exhaust 5 as a mulligan. Exhaust the junk hand, keep the good cards the Scanner showed on top of Gray's deck (Scanner, Kung Fu, Boots), and build a hand over a few turns."

12. `[agent]` (log line 1292) "Roof, turn 29: won on the second Roof turn. Gray drew Harness, Kung Fu and a Scanner off the top, then drew the whole deck. With the deck empty, Kung Fu plus Harness kept reshuffling the cards I had just paid with back into my hand, so payment stopped being a cost. Gray played 12 cards. Final pool O31 S32 against O30 S30."

    The rulebook's Empty Deck rule says to reshuffle the discard pile whenever you need to draw. Payments go to the discard pile at once, and played cards stay in the play zone until Cleanup. So with an empty deck every draw returns a card that was just paid. This follows the rules as written. Question: is a payment loop on an empty deck intended?

## What the run showed

1. **The danger is at the front of Floors 2 and 3, and it is a hand-shape problem.** Both early Flees came from Gray holding only cost-2 cards. Once starters were thinned and cost-0 cards arrived, nothing was fled until the Roof.
2. **Holding Good Stuff and draw doubling decide the run.** Boots, Gloves and Grav Harness did more than every Level Up card together. From Floor 4 on, Level Ups were skipped and only Good Stuff rooms and Stairwells were worth a turn.
3. **Flee penalties that say "Exhaust X" are weak or helpful, and there is no clock.** With a free choice of what to exhaust, and no cost for extra turns, we only fled when the draw forced it and only entered a Stairwell with the win already in hand. Two characters both played on 22 of 29 turns, but on the turns that mattered late Gray did the work and Red held items.

## The CLI as a playtest tool

Friction, worst first:

1. The list for a scrap or exhaust choice does not say which pile each name is in when two copies exist. On turn 22 I chose "Pick The Lock" with one in hand and one in the discard pile and had to compare two long lists to learn which one went.
2. After `choose <Room>`, a pending prompt (the Scanner's Peek) is only visible at the very bottom of a long table. I ran a card move into it once and had to call `play show`.
3. `live` is not explained. It drops when cards are in the play zone and comes back at Cleanup, so mid-turn it reads lower than the deck really is.
4. In a default run, Peek puts kept cards back "in a random order". The rulebook says "in any order". A player who peeks to set up a draw or an exhaust loses that control unless the run was started with `--ask-order`.
5. Every move reprints all legal `card ... pay <...>` lines. With a 14 card hand that is most of the output.
6. A Level Up reveal can show the same card twice in one set of three (Brute Recycle twice, Reckless Swing twice, Set 'Em Up twice, Stim Pack twice in Good Stuff). Fine if the pools hold duplicates, but it reads like a glitch the first time.

What it got right: named moves with prefixes, `bin/nvu card` for any face, the stat pool line after every move, refusals that list the candidates, and the Exhaust prompt that spells out hand, discard and deck.

## Candidate issues

Engine mismatches:

- Salvaged Blueprint's "place 1 card from your hand" choice leaves out cards drawn by Grav Harness on the same play (turns 22 and 25). Card text says "from your hand".

Rulebook questions:

- What is a "Scramble card" for I Know Kung Fu? The CLI counted cards with a Scramble stat, including Pivot, Hit 'n Run and the Scanner, and did not count Quick Vault. The rulebook does not define it.
- Overcharged Battery says "The next card played this turn is played for free." The CLI applied it to the partner's card (Red's Battery made Gray's Stim Pack and Cutting Torch free). Is that intended?
- Electric Surge Suit's "Start of Turn: Exhaust 1" let Red exhaust a Bad Stuff card from hand. That fits `Exhaust X`. Is it meant to be an upkeep cost or a free removal?
- The rulebook has the players enter a room before they draw. Room choice is made with last turn's leftover hand only. Is that the intent? It made the first turn of each floor a blind pick.
- With an empty deck, draws return cards just paid (note 12). Intended?
- Heavy says "Exhaust 1 from the top of your deck". With deck and discard both empty the CLI asked for a card from hand, which fits "choose the rest from your hand". Worth an example in the rulebook.

Shape that holds regardless of tuning:

- No cost for extra turns on a floor. Full sweeps are always right while rooms are clearable.
- "Exhaust X" Flee penalties with free choice thin the deck. The Roof's Exhaust 5 worked as a mulligan.
- Held items make their holder passive: fewer draws, fewer plays.
- An Ambush room shadows the rooms it is revealed with until it is cleared.
- Level Up stops being a reward around Floor 4. 15 were declined.
- Run length was 29 turns. Decision density was high for Gray late (12 to 14 card turns) and near zero for Red.

Card observations for a later re-tune:

- Grav Harness with Quick Vault, Stim Pack, Salvaged Blueprint and I Know Kung Fu draws a whole deck.
- Springy Boots and Power Glove as Holding items: three or four of them set a floor of O6 to O9 and S9 to S12.
- I Know Kung Fu gives Gray Oomph 5 for cost 1 on Floor 1.
- Pick The Lock times five in the Gray starter is what caused both early Flees.
- Pack Mule and I'll Take That were used almost only as payment.
- High-Frequency Scanner's free Peek each turn was strong: it set up exhausts, Level Up reveals and the Roof draw.
- Faceful Of Slime outlasted every other penalty in the run.

## Appendix

Output of `bin/nvu replay design/lab/checks/blind-playtests/baseline-770005.json`, verbatim.

```
   1. Floor 1 is built: 7 rooms.
   2. Turn Start phase starts.
   3. Revealed: The Sentry Drone, Ventilation Shaft, Security Turnstile.
   4. You are in: Security Turnstile.
   5. To the bottom of the Floor deck: Ventilation Shaft, The Sentry Drone.
   6. Red draws Charge.
   7. Red draws Lean In.
   8. Red draws Shove.
   9. Red draws Shove.
  10. Red draws Charge.
  11. Gray draws Pick The Lock.
  12. Gray draws Peek Around Corner.
  13. Gray draws Peek Around Corner.
  14. Gray draws Pick The Lock.
  15. Gray draws Pick The Lock.
  16. Turn Start phase ends.
  17. Play phase starts.
  18. Red pays with Lean In, Shove, discarding them.
  19. Red plays Charge.
  20. Red pays with Charge, discarding it.
  21. Red plays Shove.
  22. Gray pays with Pick The Lock, discarding it.
  23. Gray plays Peek Around Corner.
  24. Peek Around Corner triggers: Gray draws Pick The Lock.
  25. Gray pays with Peek Around Corner, Pick The Lock, discarding them.
  26. Gray plays Pick The Lock.
  27. Play phase ends.
  28. Outcome phase starts.
  29. Scramble 5 met — Gray Levels Up.
  30. Oomph 5 met — Red Levels Up.
  31. Security Turnstile is Cleared.
  32. Security Turnstile triggers: Red Levels Up and reveals Break Through, Junk Launcher, Zen Mode.
  33. Red takes Junk Launcher for their Level Up.
  34. Lean In is Scrapped.
  35. Security Turnstile triggers: Gray Levels Up and reveals One Man's Junk, Hit 'n Run, Synergy Link.
  36. Gray takes Synergy Link for their Level Up.
  37. Peek Around Corner is Scrapped.
  38. Outcome phase ends.
  39. Cleanup phase starts.
  40. Red discards Charge from their play zone.
  41. Red discards Shove from their play zone.
  42. Gray discards Peek Around Corner from their play zone.
  43. Gray discards Pick The Lock from their play zone.
  44. Cleanup phase ends.
  45. — end of turn 1 —
  46. Turn Start phase starts.
  47. Revealed: Tunnel of Rubble, Regular Room...OF DOOM, Puzzle Room.
  48. You are in: Tunnel of Rubble.
  49. To the bottom of the Floor deck: Puzzle Room, Regular Room...OF DOOM.
  50. Red draws Charge.
  51. Red draws Charge.
  52. Red draws Shove.
  53. Red draws Overdrive.
  54. Red draws Overdrive.
  55. Gray draws Duck Under.
  56. Gray draws Duck Under.
  57. Gray draws Pick The Lock.
  58. Gray draws Duck Under.
  59. Turn Start phase ends.
  60. Play phase starts.
  61. Red pays with Shove, Charge, discarding them.
  62. Red plays Charge.
  63. Gray pays with Duck Under, Duck Under, discarding them.
  64. Gray plays Pick The Lock.
  65. Play phase ends.
  66. Outcome phase starts.
  67. Oomph 4 and Scramble 4 met — Both players Level Up.
  68. Tunnel of Rubble is Cleared.
  69. Tunnel of Rubble triggers: Gray Levels Up and reveals One Man's Junk, I Know Kung Fu, Synergy Link.
  70. Tunnel of Rubble triggers: Red Levels Up and reveals Brute Recycle, Brute Recycle, Rhythm & Bruise.
  71. Gray takes I Know Kung Fu for their Level Up.
  72. Peek Around Corner is Scrapped.
  73. Red takes Brute Recycle for their Level Up.
  74. Shove is Scrapped.
  75. Outcome phase ends.
  76. Cleanup phase starts.
  77. Red discards Charge from their play zone.
  78. Gray discards Pick The Lock from their play zone.
  79. Cleanup phase ends.
  80. — end of turn 2 —
  81. Turn Start phase starts.
  82. Revealed: Gross Thing, Ventilation Shaft, The Sentry Drone.
  83. You are in: Ventilation Shaft.
  84. To the bottom of the Floor deck: The Sentry Drone, Gross Thing.
  85. Red draws Overdrive.
  86. Red draws Shove.
  87. Red's deck is empty — the discard pile shuffles in to make a new one (8 cards).
  88. Red draws Charge.
  89. Gray draws Work The Angles.
  90. Gray draws Duck Under.
  91. Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
  92. Gray draws Duck Under.
  93. Turn Start phase ends.
  94. Play phase starts.
  95. Red pays with Shove, Overdrive, discarding them.
  96. Red plays Charge.
  97. Gray pays with Duck Under, Work The Angles, discarding them.
  98. Gray plays Pick The Lock.
  99. Play phase ends.
 100. Outcome phase starts.
 101. Oomph 4 and Scramble 4 met — Both players Level Up.
 102. Ventilation Shaft is Cleared.
 103. Ventilation Shaft triggers: Gray Levels Up and reveals Quick Vault, Hack the Doors, Pivot.
 104. Ventilation Shaft triggers: Red Levels Up and reveals Tag Team, Cross Punch, Fast Follow.
 105. Gray takes Pivot for their Level Up.
 106. Work The Angles is Scrapped.
 107. Red takes Fast Follow for their Level Up.
 108. Shove is Scrapped.
 109. Outcome phase ends.
 110. Cleanup phase starts.
 111. Red discards Charge from their play zone.
 112. Gray discards Pick The Lock from their play zone.
 113. Cleanup phase ends.
 114. — end of turn 3 —
 115. Turn Start phase starts.
 116. Revealed: Puzzle Room, Regular Room...OF DOOM, The Sentry Drone.
 117. You are in: Regular Room...OF DOOM.
 118. To the bottom of the Floor deck: The Sentry Drone, Puzzle Room.
 119. Red draws Charge.
 120. Red draws Charge.
 121. Red draws Shove.
 122. Gray draws Synergy Link.
 123. Gray draws Pick The Lock.
 124. Gray draws Pick The Lock.
 125. Turn Start phase ends.
 126. Play phase starts.
 127. Red pays with Shove, Charge, discarding them.
 128. Red plays Charge.
 129. Gray pays with Duck Under, Duck Under, discarding them.
 130. Gray plays Pick The Lock.
 131. Play phase ends.
 132. Outcome phase starts.
 133. Oomph 4 and Scramble 4 met — Both players Level Up.
 134. Regular Room...OF DOOM is Cleared.
 135. Regular Room...OF DOOM triggers: Red Levels Up and reveals Reckless Swing, Tag Team, Reckless Swing.
 136. Regular Room...OF DOOM triggers: Gray Levels Up and reveals In Step, Catch Your Breath, Quick Vault.
 137. Red takes Reckless Swing for their Level Up.
 138. Shove is Scrapped.
 139. Gray takes Quick Vault for their Level Up.
 140. Duck Under is Scrapped.
 141. Outcome phase ends.
 142. Cleanup phase starts.
 143. Red discards Charge from their play zone.
 144. Gray discards Pick The Lock from their play zone.
 145. Cleanup phase ends.
 146. — end of turn 4 —
 147. Turn Start phase starts.
 148. Revealed: Gross Thing, The Sentry Drone, Puzzle Room.
 149. You are in: Gross Thing.
 150. To the bottom of the Floor deck: The Sentry Drone, Puzzle Room.
 151. Red draws Brute Recycle.
 152. Red draws Charge.
 153. Red draws Junk Launcher.
 154. Gray draws I Know Kung Fu.
 155. Gray draws Duck Under.
 156. Gray draws Pick The Lock.
 157. Turn Start phase ends.
 158. Play phase starts.
 159. Gray pays with Duck Under, discarding it.
 160. Gray plays I Know Kung Fu.
 161. Gray pays with Pick The Lock, discarding it.
 162. Gray plays Synergy Link.
 163. Synergy Link triggers: Gray draws Pick The Lock.
 164. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
 165. I Know Kung Fu triggers: Gray draws Pick The Lock.
 166. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 167. Gray plays Pick The Lock.
 168. I Know Kung Fu triggers: Gray draws Pick The Lock.
 169. Play phase ends.
 170. Outcome phase starts.
 171. Oomph 5 met — Red gets Good Stuff.
 172. Scramble 5 met — Gray Levels Up.
 173. Gross Thing is Cleared.
 174. Gross Thing triggers: Red reveals Good Stuff: Pocket Dynamo, Cutting Torch, Duct Tape & Wire.
 175. Red gets Cutting Torch.
 176. Red takes Cutting Torch into hand.
 177. Gross Thing triggers: Gray Levels Up and reveals Pack Mule, Sharing Is Caring, I'll Take That.
 178. Gray takes Pack Mule for their Level Up.
 179. Outcome phase ends.
 180. Cleanup phase starts.
 181. Gray discards I Know Kung Fu from their play zone.
 182. Gray discards Synergy Link from their play zone.
 183. Gray discards Pick The Lock from their play zone.
 184. Cleanup phase ends.
 185. — end of turn 5 —
 186. Turn Start phase starts.
 187. Revealed: The Sentry Drone, Puzzle Room.
 188. You are in: Puzzle Room.
 189. To the bottom of the Floor deck: The Sentry Drone.
 190. Gray draws Duck Under.
 191. Gray draws Duck Under.
 192. Gray draws Duck Under.
 193. Gray draws Quick Vault.
 194. Turn Start phase ends.
 195. Play phase starts.
 196. Gray plays Quick Vault.
 197. Quick Vault triggers: Gray draws Pivot.
 198. Quick Vault triggers: Gray draws Pick The Lock.
 199. Red plays Overdrive.
 200. Overdrive triggers: Red Exhausts Shove.
 201. Gray pays with Duck Under, Duck Under, discarding them.
 202. Gray plays Pick The Lock.
 203. Red plays Overdrive.
 204. Overdrive triggers: Red's deck is empty — the discard pile shuffles in to make a new one (6 cards).
 205. Overdrive triggers: Red Exhausts Charge.
 206. Gray pays with Pick The Lock, discarding it.
 207. Gray plays Duck Under.
 208. Play phase ends.
 209. Outcome phase starts.
 210. Oomph 3 and Scramble 5 met — Both players Level Up.
 211. Puzzle Room is Cleared.
 212. Puzzle Room triggers: Gray Levels Up and reveals Covering Fire, I'll Take That, In Step.
 213. Puzzle Room triggers: Red Levels Up and reveals Set 'Em Up, Second Wind, Bull Rush.
 214. Gray takes Covering Fire for their Level Up.
 215. Duck Under is Scrapped.
 216. Red takes Bull Rush for their Level Up.
 217. Outcome phase ends.
 218. Cleanup phase starts.
 219. Red discards Overdrive from their play zone.
 220. Red discards Overdrive from their play zone.
 221. Gray discards Quick Vault from their play zone.
 222. Gray discards Pick The Lock from their play zone.
 223. Gray discards Duck Under from their play zone.
 224. Cleanup phase ends.
 225. — end of turn 6 —
 226. Turn Start phase starts.
 227. You are in: The Sentry Drone.
 228. Red draws Fast Follow.
 229. Gray's deck is empty — the discard pile shuffles in to make a new one (12 cards).
 230. Gray draws Pick The Lock.
 231. Gray draws Duck Under.
 232. Gray draws I Know Kung Fu.
 233. Gray draws Pick The Lock.
 234. Turn Start phase ends.
 235. Play phase starts.
 236. Gray pays with Duck Under, discarding it.
 237. Gray plays I Know Kung Fu.
 238. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 239. Gray plays Pivot.
 240. I Know Kung Fu triggers: Gray draws Covering Fire.
 241. Play phase ends.
 242. Outcome phase starts.
 243. Oomph 8 met — Ascend, and both players Level Up.
 244. The Sentry Drone is Cleared.
 245. The Sentry Drone triggers: Red Levels Up and reveals Fast Follow, Set 'Em Up, Heavy Pockets.
 246. The Sentry Drone triggers: Gray Levels Up and reveals Pivot, Covering Fire, Hit 'n Run.
 247. Red takes Fast Follow for their Level Up.
 248. Charge is Scrapped.
 249. Gray takes Pivot for their Level Up.
 250. Duck Under is Scrapped.
 251. Outcome phase ends.
 252. Cleanup phase starts.
 253. Gray discards I Know Kung Fu from their play zone.
 254. Gray discards Pivot from their play zone.
 255. Cleanup phase ends.
 256. — end of turn 7 —
 257. Floor 1 is clear.
 258. Red shuffles 10 cards back in.
 259. Gray shuffles 6 cards back in.
 260. Floor 2 is built: 7 rooms.
 261. NOTE — Floor 1 took 7 turns with no Flee. We farmed every room for Level Ups before the Stairwell because nothing punishes lingering. Red sat out turns 5 and 7: Gray's I Know Kung Fu alone met the Oomph side. Felt like a walkover.
 262. Turn Start phase starts.
 263. Revealed: Room 1-3, Dark Room, Automated Defense Turret.
 264. You are in: Room 1-3.
 265. To the bottom of the Floor deck: Dark Room, Automated Defense Turret.
 266. Red draws Charge.
 267. Red draws Charge.
 268. Red draws Fast Follow.
 269. Red draws Junk Launcher.
 270. Gray draws Pack Mule.
 271. Gray draws Pick The Lock.
 272. Gray draws Covering Fire.
 273. Gray draws Pivot.
 274. Turn Start phase ends.
 275. Play phase starts.
 276. Gray pays with Covering Fire, discarding it.
 277. Gray plays Pack Mule.
 278. Pack Mule triggers: Gray takes Charge into hand.
 279. Pack Mule triggers: Gray takes Charge into hand.
 280. Gray pays with Charge, Charge, discarding them.
 281. Gray plays Pivot.
 282. Red plays Fast Follow.
 283. Play phase ends.
 284. Outcome phase starts.
 285. Oomph 4 and Scramble 7 met — Both players Level Up.
 286. Room 1-3 is Cleared.
 287. Room 1-3 triggers: Gray Levels Up and reveals Catch Your Breath, Hack the Doors, One Man's Junk.
 288. Room 1-3 triggers: Red Levels Up and reveals Junk Launcher, Momentum Shift, Rhythm & Bruise.
 289. Gray takes Hack the Doors for their Level Up.
 290. Charge is Scrapped.
 291. Red takes Momentum Shift for their Level Up.
 292. Outcome phase ends.
 293. Cleanup phase starts.
 294. Red discards Fast Follow from their play zone.
 295. Gray discards Pack Mule from their play zone.
 296. Gray discards Pivot from their play zone.
 297. Cleanup phase ends.
 298. — end of turn 8 —
 299. Turn Start phase starts.
 300. Revealed: Regular Monster 2, Overgrown Hydroponics Bay, Maintenance.
 301. You are in: Regular Monster 2.
 302. To the bottom of the Floor deck: Overgrown Hydroponics Bay, Maintenance.
 303. Red draws Bull Rush.
 304. Red draws Overdrive.
 305. Red draws Overdrive.
 306. Red draws Overdrive.
 307. Gray draws Pick The Lock.
 308. Gray draws Pick The Lock.
 309. Gray draws Pivot.
 310. Gray draws Pick The Lock.
 311. Turn Start phase ends.
 312. Play phase starts.
 313. NOTE — Turn 9: Ambush forced Regular Monster 2 (O8 and S8, or S10). Gray drew four Pick The Lock and a Pivot: five cost-2 cards means one play, Scramble 4. Red's best Scramble is Bull Rush 2. No line reaches S8, so we Flee. Gray plays one Pick The Lock paying with two more just to cycle the clogged hand; Red holds three Overdrives for next turn.
 314. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 315. Gray plays Pick The Lock.
 316. Play phase ends.
 317. Outcome phase starts.
 318. You Flee Regular Monster 2.
 319. Regular Monster 2 triggers: Gray gets Torn Seal.
 320. Regular Monster 2 triggers: Gray takes Torn Seal into hand.
 321. Regular Monster 2 triggers: Red gets Faceful Of Slime.
 322. Regular Monster 2 triggers: Red takes Faceful Of Slime into hand.
 323. Outcome phase ends.
 324. Cleanup phase starts.
 325. Faceful Of Slime triggers: Faceful Of Slime goes to Red's deck.
 326. Gray discards Pick The Lock from their play zone.
 327. Regular Monster 2 goes to the bottom of the Floor deck.
 328. Cleanup phase ends.
 329. — end of turn 9 —
 330. Turn Start phase starts.
 331. Revealed: Gears & Glitch, Dark Room, Automated Defense Turret.
 332. NOTE — Turn 10: Stairwell Gears & Glitch revealed while Red holds exactly Oomph 14 (three Overdrives plus Bull Rush). We wanted Maintenance (two Level Ups each) but it sits in the same flip group as the Ambush room we just failed, so every time it shows the Ambush takes the turn. Gray cannot make Scramble 8 reliably. We take the sure Ascend with two Level Ups and leave five Floor 2 rooms unseen or unplayed.
 333. You are in: Gears & Glitch.
 334. To the bottom of the Floor deck: Dark Room, Automated Defense Turret.
 335. Gray draws Synergy Link.
 336. Gray draws Duck Under.
 337. Turn Start phase ends.
 338. Play phase starts.
 339. Red plays Overdrive.
 340. Overdrive triggers: Red Exhausts Faceful Of Slime.
 341. Red plays Overdrive.
 342. Overdrive triggers: Red Exhausts Reckless Swing.
 343. Red plays Overdrive.
 344. Overdrive triggers: Red Exhausts Shove.
 345. Red pays with Junk Launcher, discarding it.
 346. Red plays Bull Rush.
 347. Gray pays with Duck Under, discarding it.
 348. Torn Seal is Scrapped.
 349. Play phase ends.
 350. Outcome phase starts.
 351. Oomph 12 met — Ascend, and both players Level Up.
 352. Gears & Glitch is Cleared.
 353. Gears & Glitch triggers: Red Levels Up and reveals It Pays To Be Reckless, Second Wind, Heavy Pockets.
 354. Gears & Glitch triggers: Gray Levels Up and reveals Hit 'n Run, One Man's Junk, Synergy Link.
 355. Red takes It Pays To Be Reckless for their Level Up.
 356. Gray takes Synergy Link for their Level Up.
 357. Charge is Scrapped.
 358. Outcome phase ends.
 359. Cleanup phase starts.
 360. Red discards Overdrive from their play zone.
 361. Red discards Overdrive from their play zone.
 362. Red discards Overdrive from their play zone.
 363. Red discards Bull Rush from their play zone.
 364. Cleanup phase ends.
 365. — end of turn 10 —
 366. Floor 2 is clear.
 367. Red shuffles 11 cards back in.
 368. Gray shuffles 12 cards back in.
 369. Floor 3 is built: 7 rooms.
 370. Turn Start phase starts.
 371. Revealed: Scrap Pile, Gravity...Room, Slimy Bio-Hazard Containment.
 372. You are in: Gravity...Room.
 373. To the bottom of the Floor deck: Slimy Bio-Hazard Containment, Scrap Pile.
 374. Red draws Faceful Of Slime.
 375. Red draws Overdrive.
 376. Red draws Fast Follow.
 377. Red draws Momentum Shift.
 378. Red draws Cutting Torch.
 379. Gray draws Pivot.
 380. Gray draws I Know Kung Fu.
 381. Gray draws Pick The Lock.
 382. Gray draws Pick The Lock.
 383. Gray draws Pick The Lock.
 384. Turn Start phase ends.
 385. Play phase starts.
 386. Red pays with Fast Follow, discarding it.
 387. Red plays Momentum Shift.
 388. Momentum Shift triggers: Red draws Junk Launcher.
 389. Momentum Shift triggers: Red draws Reckless Swing.
 390. Momentum Shift triggers: Red Exhausts Faceful Of Slime.
 391. Heavy triggers: Red Exhausts Shove.
 392. NOTE — Turn 11, Floor 3: thresholds jump to 15 on two of the first three rooms. Took Gravity Room (O8 and S8). Gray again holds three Pick The Lock; S8 needs two cost-2 Scramble cards, six cards from a hand of five. Red gambled Momentum Shift for It Pays To Be Reckless and missed. Flee. Gray cycles Pick The Locks.
 393. Gray pays with Pick The Lock, Pick The Lock, discarding them.
 394. Gray plays Pick The Lock.
 395. Heavy triggers: Gray Exhausts Synergy Link.
 396. Play phase ends.
 397. Outcome phase starts.
 398. You Flee Gravity...Room.
 399. Gravity...Room triggers: Red Exhausts Junk Launcher.
 400. Gravity...Room triggers: Red Exhausts Fast Follow.
 401. Gravity...Room triggers: Gray Exhausts Pick The Lock.
 402. Gravity...Room triggers: Gray Exhausts Pick The Lock.
 403. Outcome phase ends.
 404. Cleanup phase starts.
 405. Red discards Momentum Shift from their play zone.
 406. Gray discards Pick The Lock from their play zone.
 407. Gravity...Room goes to the bottom of the Floor deck.
 408. Cleanup phase ends.
 409. — end of turn 11 —
 410. NOTE — Flee penalty 'Exhaust 2' let Gray pick two Pick The Locks out of the discard pile. That thins the worst cards for the rest of the floor, so the penalty felt like a small favour, not a cost. Red exhausted Junk Launcher and a discarded Fast Follow.
 411. Turn Start phase starts.
 412. Revealed: Outrun The Laser, Mercenaries, Crumbling Armory.
 413. You are in: Mercenaries.
 414. To the bottom of the Floor deck: Crumbling Armory, Outrun The Laser.
 415. Red draws Charge.
 416. Red draws Bull Rush.
 417. Gray draws Pivot.
 418. Gray draws Quick Vault.
 419. Gray draws Pack Mule.
 420. Turn Start phase ends.
 421. Play phase starts.
 422. Gray plays Quick Vault.
 423. Quick Vault triggers: Gray draws Pick The Lock.
 424. Quick Vault triggers: Gray draws Synergy Link.
 425. Gray pays with Pick The Lock, discarding it.
 426. Gray plays I Know Kung Fu.
 427. Gray pays with Pack Mule, discarding it.
 428. Gray plays Synergy Link.
 429. Synergy Link triggers: Gray draws Duck Under.
 430. I Know Kung Fu triggers: Gray draws Pick The Lock.
 431. Gray pays with Duck Under, Pick The Lock, discarding them.
 432. Gray plays Pivot.
 433. I Know Kung Fu triggers: Gray draws Covering Fire.
 434. Red pays with Charge, discarding it.
 435. Red plays Cutting Torch.
 436. Play phase ends.
 437. Outcome phase starts.
 438. Oomph 15 met — Both players Level Up. Both players get Good Stuff.
 439. Mercenaries is Cleared.
 440. Mercenaries triggers: Red Levels Up and reveals Break Through, Momentum Shift, Reckless Swing.
 441. Mercenaries triggers: Gray Levels Up and reveals Hack the Doors, Quick Vault, In Step.
 442. Red takes Momentum Shift for their Level Up.
 443. Charge is Scrapped.
 444. Gray takes Hack the Doors for their Level Up.
 445. Pick The Lock is Scrapped.
 446. Mercenaries triggers: Gray reveals Good Stuff: Springy Boots, Power Glove, Riot Shield.
 447. Mercenaries triggers: Red reveals Good Stuff: Salvaged Blueprint, Scrap Magnet, Power Glove.
 448. Gray gets Springy Boots.
 449. Gray takes Springy Boots into hand.
 450. Red gets Power Glove.
 451. Red takes Power Glove into hand.
 452. Outcome phase ends.
 453. Cleanup phase starts.
 454. Red discards Cutting Torch from their play zone.
 455. Gray discards Quick Vault from their play zone.
 456. Gray discards I Know Kung Fu from their play zone.
 457. Gray discards Synergy Link from their play zone.
 458. Gray discards Pivot from their play zone.
 459. Cleanup phase ends.
 460. — end of turn 12 —
 461. Turn Start phase starts.
 462. Revealed: The Iron Sentinel, Slimy Bio-Hazard Containment, Scrap Pile.
 463. You are in: Scrap Pile.
 464. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
 465. Red draws Brute Recycle.
 466. Gray draws Hack the Doors.
 467. Gray's deck is empty — the discard pile shuffles in to make a new one (9 cards).
 468. Gray draws Quick Vault.
 469. Turn Start phase ends.
 470. Play phase starts.
 471. Gray plays Quick Vault.
 472. Quick Vault triggers: Gray draws Pack Mule.
 473. Quick Vault triggers: Gray draws Synergy Link.
 474. Gray pays with Covering Fire, Hack the Doors, discarding them.
 475. Gray plays Pivot.
 476. Red plays Reckless Swing.
 477. Reckless Swing triggers: Red Exhausts It Pays To Be Reckless.
 478. Red pays with Brute Recycle, discarding it.
 479. Red plays Bull Rush.
 480. Play phase ends.
 481. Outcome phase starts.
 482. Oomph 15 met — Both Players get Good Stuff.
 483. Scrap Pile is Cleared.
 484. Scrap Pile triggers: Gray reveals Good Stuff: Scrap Magnet, Cutting Torch, Salvaged Blueprint.
 485. Scrap Pile triggers: Red reveals Good Stuff: A Pair Of Stitch-Em-Ups, Overcharged Battery, Power Glove.
 486. Gray gets Salvaged Blueprint.
 487. Gray takes Salvaged Blueprint into hand.
 488. Red gets Power Glove.
 489. Red takes Power Glove into hand.
 490. Outcome phase ends.
 491. Cleanup phase starts.
 492. Red discards Reckless Swing from their play zone.
 493. Red discards Bull Rush from their play zone.
 494. Gray discards Quick Vault from their play zone.
 495. Gray discards Pivot from their play zone.
 496. Cleanup phase ends.
 497. — end of turn 13 —
 498. Turn Start phase starts.
 499. Revealed: Gravity...Room, Crumbling Armory, Outrun The Laser.
 500. You are in: Crumbling Armory.
 501. To the bottom of the Floor deck: Gravity...Room, Outrun The Laser.
 502. Red draws Overdrive.
 503. Red draws Overdrive.
 504. Gray draws Pivot.
 505. Turn Start phase ends.
 506. Play phase starts.
 507. Gray plays Salvaged Blueprint.
 508. Salvaged Blueprint triggers: Gray draws Hack the Doors.
 509. Salvaged Blueprint triggers: Gray draws Duck Under.
 510. Salvaged Blueprint triggers: Hack the Doors goes to Gray's deck.
 511. Red plays Overdrive.
 512. Overdrive triggers: Red Exhausts Fast Follow.
 513. Gray pays with Duck Under, discarding it.
 514. Gray plays Synergy Link.
 515. Synergy Link triggers: Gray draws Hack the Doors.
 516. Synergy Link triggers: Gray draws Pick The Lock.
 517. Gray pays with Hack the Doors, Pick The Lock, discarding them.
 518. Gray plays Pivot.
 519. Red plays Overdrive.
 520. Overdrive triggers: Red's deck is empty — the discard pile shuffles in to make a new one (6 cards).
 521. Overdrive triggers: Red Exhausts Bull Rush.
 522. Play phase ends.
 523. Outcome phase starts.
 524. Oomph 16 met — Both players get 2 Good Stuff.
 525. Scramble 8 met — Both players Level Up.
 526. Crumbling Armory is Cleared.
 527. Crumbling Armory triggers: Red reveals Good Stuff: Overcharged Battery, Riot Shield, Crowbar.
 528. Crumbling Armory triggers: Gray reveals Good Stuff: Grav Harness, Stim Pack, Crowbar.
 529. Red gets Riot Shield.
 530. Red takes Riot Shield into hand.
 531. Gray gets Grav Harness.
 532. Gray takes Grav Harness into hand.
 533. Crumbling Armory triggers: Gray reveals Good Stuff: Power Glove, Cutting Torch, High-Frequency Scanner.
 534. Crumbling Armory triggers: Red reveals Good Stuff: Springy Boots, Springy Boots, Crowbar.
 535. Gray gets High-Frequency Scanner.
 536. Gray takes High-Frequency Scanner into hand.
 537. Red gets Springy Boots.
 538. Red takes Springy Boots into hand.
 539. Crumbling Armory triggers: Gray Levels Up and reveals Catch Your Breath, Sharing Is Caring, I'll Take That.
 540. Crumbling Armory triggers: Red Levels Up and reveals Fast Follow, Bull Rush, Cross Punch.
 541. Gray takes I'll Take That for their Level Up.
 542. Pick The Lock is Scrapped.
 543. Red takes Fast Follow for their Level Up.
 544. Outcome phase ends.
 545. Cleanup phase starts.
 546. Red discards Overdrive from their play zone.
 547. Red discards Overdrive from their play zone.
 548. Gray discards Salvaged Blueprint from their play zone.
 549. Gray discards Synergy Link from their play zone.
 550. Gray discards Pivot from their play zone.
 551. Cleanup phase ends.
 552. — end of turn 14 —
 553. Turn Start phase starts.
 554. Revealed: The Iron Sentinel, Slimy Bio-Hazard Containment, Gravity...Room.
 555. You are in: Gravity...Room.
 556. To the bottom of the Floor deck: Slimy Bio-Hazard Containment, The Iron Sentinel.
 557. Gray draws I Know Kung Fu.
 558. Turn Start phase ends.
 559. Play phase starts.
 560. High-Frequency Scanner triggers: A look at the Red deck: Reckless Swing, Momentum Shift, Momentum Shift.
 561. Gray pays with Pack Mule, discarding it.
 562. Gray plays I Know Kung Fu.
 563. Heavy triggers: Gray Exhausts Pick The Lock.
 564. Gray plays High-Frequency Scanner.
 565. Heavy triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (11 cards).
 566. Heavy triggers: Gray Exhausts Duck Under.
 567. I Know Kung Fu triggers: Gray draws Synergy Link.
 568. Grav Harness triggers: Gray draws Pivot.
 569. Play phase ends.
 570. Outcome phase starts.
 571. Oomph 8 and Scramble 8 met — Both players Level Up.
 572. Gravity...Room is Cleared.
 573. Gravity...Room triggers: Gray Levels Up and reveals In Step, I'll Take That, Hit 'n Run.
 574. Gravity...Room triggers: Red Levels Up and reveals Zen Mode, Break Through, Brute Recycle.
 575. Gray takes Hit 'n Run for their Level Up.
 576. Red takes Zen Mode for their Level Up.
 577. Outcome phase ends.
 578. Cleanup phase starts.
 579. Gray discards I Know Kung Fu from their play zone.
 580. Gray discards High-Frequency Scanner from their play zone.
 581. Cleanup phase ends.
 582. — end of turn 15 —
 583. NOTE — Turn 15: Red now holds two Power Gloves, Springy Boots and Riot Shield. The pool starts at O6 S6 before a card is played (Gray holds Boots too). Red did not play a card this turn and had no reason to. Holding items turn Red into a passive stat stick who draws one card a turn.
 584. Turn Start phase starts.
 585. Revealed: Outrun The Laser, Slimy Bio-Hazard Containment, The Iron Sentinel.
 586. You are in: Outrun The Laser.
 587. To the bottom of the Floor deck: The Iron Sentinel, Slimy Bio-Hazard Containment.
 588. Gray draws I'll Take That.
 589. Turn Start phase ends.
 590. Play phase starts.
 591. Red pays with Overdrive, discarding it.
 592. Red plays Riot Shield.
 593. Gray pays with I'll Take That, discarding it.
 594. Gray plays Synergy Link.
 595. Synergy Link triggers: Gray draws Salvaged Blueprint.
 596. Synergy Link triggers: Gray draws Quick Vault.
 597. Grav Harness triggers: Gray draws Hack the Doors.
 598. Grav Harness triggers: Gray draws Hack the Doors.
 599. Gray pays with Hack the Doors, discarding it.
 600. Gray plays Hack the Doors.
 601. Hack the Doors triggers: A look at the Gray reward pool: Covering Fire, One Man's Junk, Catch Your Breath.
 602. Hack the Doors triggers: Gray moves One Man's Junk, Covering Fire, Catch Your Breath to the bottom of the Gray reward pool.
 603. Play phase ends.
 604. Outcome phase starts.
 605. Scramble 14 met — Both players Level Up.
 606. Outrun The Laser is Cleared.
 607. Outrun The Laser triggers: Red Levels Up and reveals Rhythm & Bruise, Cross Punch, Tag Team.
 608. Outrun The Laser triggers: Gray Levels Up and reveals Hit 'n Run, One Man's Junk, In Step.
 609. Red takes Tag Team for their Level Up.
 610. Gray takes Hit 'n Run for their Level Up.
 611. Riot Shield triggers: Red takes Riot Shield into hand.
 612. Outcome phase ends.
 613. Cleanup phase starts.
 614. Gray discards Synergy Link from their play zone.
 615. Gray discards Hack the Doors from their play zone.
 616. Cleanup phase ends.
 617. — end of turn 16 —
 618. Turn Start phase starts.
 619. Revealed: The Iron Sentinel, Slimy Bio-Hazard Containment.
 620. You are in: Slimy Bio-Hazard Containment.
 621. To the bottom of the Floor deck: The Iron Sentinel.
 622. Slimy Bio-Hazard Containment triggers: Red gets Corrosive Acid.
 623. Slimy Bio-Hazard Containment triggers: Red takes Corrosive Acid into hand.
 624. Slimy Bio-Hazard Containment triggers: Gray gets Rust.
 625. Slimy Bio-Hazard Containment triggers: Gray takes Rust into hand.
 626. Turn Start phase ends.
 627. Play phase starts.
 628. Gray plays Quick Vault.
 629. Quick Vault triggers: Gray draws Pack Mule.
 630. Quick Vault triggers: Gray draws Pivot.
 631. Grav Harness triggers: Gray draws Covering Fire.
 632. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (8 cards).
 633. Grav Harness triggers: Gray draws I'll Take That.
 634. Gray plays Salvaged Blueprint.
 635. Salvaged Blueprint triggers: Gray draws Hack the Doors.
 636. Salvaged Blueprint triggers: Gray draws Hit 'n Run.
 637. Grav Harness triggers: Gray draws Hit 'n Run.
 638. Grav Harness triggers: Gray draws Synergy Link.
 639. Salvaged Blueprint triggers: Covering Fire goes to Gray's deck.
 640. Gray pays with Pack Mule, I'll Take That, discarding them.
 641. Gray plays Pivot.
 642. Red plays Riot Shield.
 643. Gray pays with Hack the Doors, discarding it.
 644. Gray plays Synergy Link.
 645. Synergy Link triggers: Gray draws Covering Fire.
 646. Synergy Link triggers: Gray draws High-Frequency Scanner.
 647. Grav Harness triggers: Gray draws I Know Kung Fu.
 648. Grav Harness triggers: Gray draws Hack the Doors.
 649. Gray pays with Covering Fire, discarding it.
 650. Gray plays I Know Kung Fu.
 651. Play phase ends.
 652. Outcome phase starts.
 653. Oomph 15 met — Red gets Good Stuff. Gray may Scrap a card from their hand or discard pile.
 654. Scramble 15 met — Gray gets Good Stuff. Red may Scrap a card from their hand or discard pile.
 655. Slimy Bio-Hazard Containment is Cleared.
 656. Slimy Bio-Hazard Containment triggers: Gray reveals Good Stuff: Crowbar, High-Frequency Scanner, High-Frequency Scanner.
 657. Gray gets High-Frequency Scanner.
 658. Gray takes High-Frequency Scanner into hand.
 659. Corrosive Acid is Scrapped.
 660. Slimy Bio-Hazard Containment triggers: Red reveals Good Stuff: Springy Boots, Duct Tape & Wire, Riot Shield.
 661. Red gets Springy Boots.
 662. Red takes Springy Boots into hand.
 663. Rust is Scrapped.
 664. Riot Shield triggers: Red takes Riot Shield into hand.
 665. Outcome phase ends.
 666. Cleanup phase starts.
 667. Gray discards Quick Vault from their play zone.
 668. Gray discards Salvaged Blueprint from their play zone.
 669. Gray discards Pivot from their play zone.
 670. Gray discards Synergy Link from their play zone.
 671. Gray discards I Know Kung Fu from their play zone.
 672. Cleanup phase ends.
 673. — end of turn 17 —
 674. Turn Start phase starts.
 675. You are in: The Iron Sentinel.
 676. Turn Start phase ends.
 677. Play phase starts.
 678. High-Frequency Scanner triggers: A look at the Red reward pool: Tag Team, Reckless Swing, Second Wind.
 679. High-Frequency Scanner triggers: Gray moves Second Wind, Reckless Swing to the bottom of the Red reward pool.
 680. High-Frequency Scanner triggers: A look at the Gray reward pool: Quick Vault, Sharing Is Caring, Catch Your Breath.
 681. High-Frequency Scanner triggers: Gray moves Catch Your Breath, Sharing Is Caring to the bottom of the Gray reward pool.
 682. Gray pays with Hit 'n Run, Hit 'n Run, discarding them.
 683. Gray plays Pivot.
 684. Gray pays with High-Frequency Scanner, discarding it.
 685. Gray plays Hack the Doors.
 686. Hack the Doors triggers: A look at the Red reward pool: Tag Team, Set 'Em Up, Heavy Pockets.
 687. Play phase ends.
 688. Outcome phase starts.
 689. Oomph 10 and Scramble 10 met — Ascend, and both players Level Up.
 690. The Iron Sentinel is Cleared.
 691. The Iron Sentinel triggers: Gray Levels Up and reveals Quick Vault, I'll Take That, In Step.
 692. The Iron Sentinel triggers: Red Levels Up and reveals Tag Team, Set 'Em Up, Heavy Pockets.
 693. Gray takes Quick Vault for their Level Up.
 694. Covering Fire is Scrapped.
 695. Red takes Heavy Pockets for their Level Up.
 696. Outcome phase ends.
 697. Cleanup phase starts.
 698. Gray discards Pivot from their play zone.
 699. Gray discards Hack the Doors from their play zone.
 700. Cleanup phase ends.
 701. — end of turn 18 —
 702. Floor 3 is clear.
 703. Red shuffles 19 cards back in.
 704. Gray shuffles 22 cards back in.
 705. Floor 4 is built: 7 rooms.
 706. NOTE — Floor 3 done on turn 18 after one Flee. Once we had Holding Good Stuff (Boots, Gloves) and Grav Harness with draw cards, every room on the floor fell, including S14 and the O15/S15 pair. Good Stuff did more for us than any Level Up card. On Ascend all the held items go back into the deck, so the passive pool resets.
 707. Turn Start phase starts.
 708. Revealed: Regular Monster 4, Communist Botox Lab, Ticking Time Bomb.
 709. You are in: Regular Monster 4.
 710. To the bottom of the Floor deck: Communist Botox Lab, Ticking Time Bomb.
 711. Red draws Momentum Shift.
 712. Red draws Cutting Torch.
 713. Red draws Momentum Shift.
 714. Red draws Fast Follow.
 715. Red draws Power Glove.
 716. Gray draws Pivot.
 717. Gray draws Quick Vault.
 718. Gray draws Springy Boots.
 719. Gray draws Pick The Lock.
 720. Gray draws Hit 'n Run.
 721. Turn Start phase ends.
 722. Play phase starts.
 723. Gray plays Quick Vault.
 724. Quick Vault triggers: Gray draws Pack Mule.
 725. Quick Vault triggers: Gray draws Pivot.
 726. Gray pays with Pick The Lock, Hit 'n Run, discarding them.
 727. Gray plays Pivot.
 728. Red plays Momentum Shift.
 729. Momentum Shift triggers: Red draws Overdrive.
 730. Momentum Shift triggers: Red draws Fast Follow.
 731. Momentum Shift triggers: Red Exhausts Momentum Shift.
 732. Red plays Fast Follow.
 733. Red plays Fast Follow.
 734. Red plays Overdrive.
 735. Overdrive triggers: Red Exhausts Springy Boots.
 736. Play phase ends.
 737. Outcome phase starts.
 738. Oomph 20 met — Both players get Good Stuff. Both players Level Up.
 739. Regular Monster 4 is Cleared.
 740. Regular Monster 4 triggers: Red reveals Good Stuff: A Pair Of Stitch-Em-Ups, Emergency Breaker, Duct Tape & Wire.
 741. Regular Monster 4 triggers: Gray reveals Good Stuff: Emergency Breaker, Springy Boots, Pocket Dynamo.
 742. Red gets Duct Tape & Wire.
 743. Red takes Duct Tape & Wire into hand.
 744. Gray gets Springy Boots.
 745. Gray takes Springy Boots into hand.
 746. Regular Monster 4 triggers: Red Levels Up and reveals Set 'Em Up, Junk Launcher, Rhythm & Bruise.
 747. Regular Monster 4 triggers: Gray Levels Up and reveals One Man's Junk, Covering Fire, Catch Your Breath.
 748. Red declines to take a Level Up card.
 749. Gray declines to take a Level Up card.
 750. Outcome phase ends.
 751. Cleanup phase starts.
 752. Red discards Momentum Shift from their play zone.
 753. Red discards Fast Follow from their play zone.
 754. Red discards Fast Follow from their play zone.
 755. Red discards Overdrive from their play zone.
 756. Gray discards Quick Vault from their play zone.
 757. Gray discards Pivot from their play zone.
 758. Cleanup phase ends.
 759. — end of turn 19 —
 760. Turn Start phase starts.
 761. Revealed: Laser Grid, Oasis of Doom, Sexy Blob.
 762. You are in: Laser Grid.
 763. To the bottom of the Floor deck: Oasis of Doom, Sexy Blob.
 764. Red draws Fast Follow.
 765. Red draws Tag Team.
 766. Gray draws Hack the Doors.
 767. Turn Start phase ends.
 768. Play phase starts.
 769. Gray pays with Pack Mule, discarding it.
 770. Gray plays Hack the Doors.
 771. Hack the Doors triggers: A look at the Red reward pool: Heavy Pockets, Second Wind, Break Through.
 772. Hack the Doors triggers: Gray moves Second Wind to the bottom of the Red reward pool.
 773. Red pays with Fast Follow, discarding it.
 774. Red plays Duct Tape & Wire.
 775. Play phase ends.
 776. Outcome phase starts.
 777. Scramble 12 met — Both players Level Up.
 778. Laser Grid is Cleared.
 779. Laser Grid triggers: Gray Levels Up and reveals One Man's Junk, In Step, Catch Your Breath.
 780. Laser Grid triggers: Red Levels Up and reveals Break Through, Heavy Pockets, Reckless Swing.
 781. Gray declines to take a Level Up card.
 782. Red takes Heavy Pockets for their Level Up.
 783. Outcome phase ends.
 784. Cleanup phase starts.
 785. Red discards Duct Tape & Wire from their play zone.
 786. Gray discards Hack the Doors from their play zone.
 787. Cleanup phase ends.
 788. — end of turn 20 —
 789. Turn Start phase starts.
 790. Revealed: Vacuum Chamber, Communist Botox Lab, Ticking Time Bomb.
 791. You are in: Ticking Time Bomb.
 792. To the bottom of the Floor deck: Vacuum Chamber, Communist Botox Lab.
 793. Red draws It Pays To Be Reckless.
 794. Red draws Overdrive.
 795. Gray draws Duck Under.
 796. Gray draws Hit 'n Run.
 797. Turn Start phase ends.
 798. Play phase starts.
 799. Gray pays with Duck Under, Hit 'n Run, discarding them.
 800. Gray plays Pivot.
 801. Red pays with Tag Team, discarding it.
 802. Red plays Cutting Torch.
 803. Play phase ends.
 804. Outcome phase starts.
 805. Oomph 10 met — Both players Level Up.
 806. Scramble 10 met — Both players Level Up.
 807. Ticking Time Bomb is Cleared.
 808. Ticking Time Bomb triggers: Red Levels Up and reveals Cross Punch, Bull Rush, Break Through.
 809. Ticking Time Bomb triggers: Gray Levels Up and reveals Sharing Is Caring, In Step, I'll Take That.
 810. Red takes Cross Punch for their Level Up.
 811. Gray declines to take a Level Up card.
 812. Ticking Time Bomb triggers: Red Levels Up and reveals Brute Recycle, Rhythm & Bruise, Cross Punch.
 813. Ticking Time Bomb triggers: Gray Levels Up and reveals One Man's Junk, Catch Your Breath, Covering Fire.
 814. Red declines to take a Level Up card.
 815. Gray declines to take a Level Up card.
 816. Outcome phase ends.
 817. Cleanup phase starts.
 818. Red discards Cutting Torch from their play zone.
 819. Gray discards Pivot from their play zone.
 820. Cleanup phase ends.
 821. — end of turn 21 —
 822. NOTE — Floor 4 Level Ups: Gray has skipped four in a row. The Gray reward pool keeps showing One Man's Junk, Catch Your Breath, Covering Fire, In Step, Sharing Is Caring. Nothing in it raises Scramble, and with a 22 card deck we no longer want filler.
 823. Turn Start phase starts.
 824. Revealed: Oasis of Doom, Sexy Blob, Vacuum Chamber.
 825. You are in: Oasis of Doom.
 826. To the bottom of the Floor deck: Vacuum Chamber, Sexy Blob.
 827. Red draws Reckless Swing.
 828. Red draws Springy Boots.
 829. Gray draws High-Frequency Scanner.
 830. Gray draws Salvaged Blueprint.
 831. Gray draws Quick Vault.
 832. Turn Start phase ends.
 833. Play phase starts.
 834. High-Frequency Scanner triggers: A look at the Red deck: Heavy Pockets, Junk Launcher, Power Glove.
 835. High-Frequency Scanner triggers: Gray moves Power Glove, Heavy Pockets to the bottom of the Red deck.
 836. Red plays Overdrive.
 837. Overdrive triggers: Red Exhausts Junk Launcher.
 838. Red plays It Pays To Be Reckless.
 839. It Pays To Be Reckless triggers: Red Exhausts Zen Mode.
 840. Gray plays Quick Vault.
 841. Quick Vault triggers: Gray draws Grav Harness.
 842. Quick Vault triggers: Gray draws I Know Kung Fu.
 843. Grav Harness triggers: Gray draws Hack the Doors.
 844. Gray plays Salvaged Blueprint.
 845. Salvaged Blueprint triggers: Gray draws Synergy Link.
 846. Salvaged Blueprint triggers: Gray draws High-Frequency Scanner.
 847. Grav Harness triggers: Gray draws Pick The Lock.
 848. Grav Harness triggers: Gray draws I'll Take That.
 849. NOTE — Turn 22: Salvaged Blueprint with Grav Harness held. Blueprint drew 2, Harness drew 2 more (Pick The Lock, I'll Take That). The 'place 1 card from your hand on top of your deck' prompt listed only 8 of my 10 hand cards: the two Harness draws were not offered. I wanted to put Pick The Lock back and could not. Looks like the choice was built before the Harness draws landed.
 850. Salvaged Blueprint triggers: Hack the Doors goes to Gray's deck.
 851. Play phase ends.
 852. Outcome phase starts.
 853. Oomph 10 and Scramble 10 met — Both players may Scrap a card from their hand or discard pile. Both players may Scrap a card from their hand or discard pile.
 854. Oasis of Doom is Cleared.
 855. Pick The Lock is Scrapped.
 856. Pick The Lock is Scrapped.
 857. Outcome phase ends.
 858. Cleanup phase starts.
 859. Red discards Overdrive from their play zone.
 860. Red discards It Pays To Be Reckless from their play zone.
 861. Gray discards Quick Vault from their play zone.
 862. Gray discards Salvaged Blueprint from their play zone.
 863. Cleanup phase ends.
 864. — end of turn 22 —
 865. Turn Start phase starts.
 866. Revealed: Communist Botox Lab, Vacuum Chamber, Sexy Blob.
 867. You are in: Sexy Blob.
 868. To the bottom of the Floor deck: Communist Botox Lab, Vacuum Chamber.
 869. Red draws Riot Shield.
 870. Red draws Faceful Of Slime.
 871. Turn Start phase ends.
 872. Play phase starts.
 873. High-Frequency Scanner triggers: A look at the Good Stuff pool: Electric Surge Suit, Power Glove, Duct Tape & Wire.
 874. High-Frequency Scanner triggers: A look at the Gray reward pool: One Man's Junk, Catch Your Breath, In Step.
 875. High-Frequency Scanner triggers: Gray moves In Step, One Man's Junk, Catch Your Breath to the bottom of the Gray reward pool.
 876. Gray pays with I'll Take That, discarding it.
 877. Gray plays I Know Kung Fu.
 878. Gray plays High-Frequency Scanner.
 879. I Know Kung Fu triggers: Gray draws Hack the Doors.
 880. Grav Harness triggers: Gray draws Pick The Lock.
 881. Gray plays High-Frequency Scanner.
 882. I Know Kung Fu triggers: Gray draws Synergy Link.
 883. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (11 cards).
 884. Grav Harness triggers: Gray draws Quick Vault.
 885. Gray plays Quick Vault.
 886. Quick Vault triggers: Gray draws Duck Under.
 887. Quick Vault triggers: Gray draws Quick Vault.
 888. Grav Harness triggers: Gray draws Pack Mule.
 889. Grav Harness triggers: Gray draws Pivot.
 890. Gray plays Quick Vault.
 891. Quick Vault triggers: Gray draws Pivot.
 892. Quick Vault triggers: Gray draws Hit 'n Run.
 893. Grav Harness triggers: Gray draws I'll Take That.
 894. Grav Harness triggers: Gray draws Hit 'n Run.
 895. Gray pays with Pick The Lock, Duck Under, discarding them.
 896. Gray plays Pivot.
 897. Faceful Of Slime is Scrapped.
 898. Gray pays with I'll Take That, Hit 'n Run, discarding them.
 899. Gray plays Pivot.
 900. Red plays Reckless Swing.
 901. Reckless Swing triggers: Red Exhausts Bull Rush.
 902. Play phase ends.
 903. Outcome phase starts.
 904. Oomph 20 met — Both players get Good Stuff. Both players get Good Stuff. Ascend.
 905. Scramble 20 met — Both players Level Up. Both players Level Up. Ascend.
 906. Sexy Blob is Cleared.
 907. Sexy Blob triggers: Red reveals Good Stuff: Duct Tape & Wire, Power Glove, Electric Surge Suit.
 908. Sexy Blob triggers: Gray reveals Good Stuff: Crowbar, Overcharged Battery, Duct Tape & Wire.
 909. Red gets Electric Surge Suit.
 910. Red takes Electric Surge Suit into hand.
 911. Gray gets Duct Tape & Wire.
 912. Gray takes Duct Tape & Wire into hand.
 913. Sexy Blob triggers: Gray reveals Good Stuff: Stim Pack, Stim Pack, Automated Salvage Kit.
 914. Sexy Blob triggers: Red reveals Good Stuff: Pocket Dynamo, Scrap Magnet, A Pair Of Stitch-Em-Ups.
 915. Gray gets Stim Pack.
 916. Gray takes Stim Pack into hand.
 917. Red gets Pocket Dynamo.
 918. Red takes Pocket Dynamo into hand.
 919. Sexy Blob triggers: Gray Levels Up and reveals I'll Take That, In Step, Sharing Is Caring.
 920. Sexy Blob triggers: Red Levels Up and reveals Second Wind, Reckless Swing, Tag Team.
 921. Gray declines to take a Level Up card.
 922. Red declines to take a Level Up card.
 923. Sexy Blob triggers: Gray Levels Up and reveals Catch Your Breath, One Man's Junk, Covering Fire.
 924. Sexy Blob triggers: Red Levels Up and reveals Set 'Em Up, Set 'Em Up, Rhythm & Bruise.
 925. Gray declines to take a Level Up card.
 926. Red declines to take a Level Up card.
 927. Outcome phase ends.
 928. Cleanup phase starts.
 929. Red discards Reckless Swing from their play zone.
 930. Gray discards I Know Kung Fu from their play zone.
 931. Gray discards High-Frequency Scanner from their play zone.
 932. Gray discards High-Frequency Scanner from their play zone.
 933. Gray discards Quick Vault from their play zone.
 934. Gray discards Quick Vault from their play zone.
 935. Gray discards Pivot from their play zone.
 936. Gray discards Pivot from their play zone.
 937. Cleanup phase ends.
 938. — end of turn 23 —
 939. Floor 4 is clear.
 940. Red shuffles 23 cards back in.
 941. Gray shuffles 21 cards back in.
 942. Floor 5 is built: 7 rooms.
 943. NOTE — Floor 4 cleared in 5 turns with no Flee, skipping two rooms. On the Stairwell Gray played 7 cards and drew 14 through Kung Fu, Quick Vaults and Grav Harness; we met O20 and S20 together. All four Level Ups from it were skipped as filler. No clock means we only enter the Stairwell when the hand is already enough.
 944. Turn Start phase starts.
 945. Revealed: Monster 5-2, Bubbly Slime Monster, Monster 5-3.
 946. You are in: Monster 5-3.
 947. To the bottom of the Floor deck: Bubbly Slime Monster, Monster 5-2.
 948. Red draws Pocket Dynamo.
 949. Red draws Bull Rush.
 950. Red draws Momentum Shift.
 951. Red draws Overdrive.
 952. Red draws Fast Follow.
 953. Gray draws Hack the Doors.
 954. Gray draws Quick Vault.
 955. Gray draws Duck Under.
 956. Gray draws Pack Mule.
 957. Gray draws I Know Kung Fu.
 958. Turn Start phase ends.
 959. Play phase starts.
 960. Gray plays Quick Vault.
 961. Quick Vault triggers: Gray draws Grav Harness.
 962. Quick Vault triggers: Gray draws Springy Boots.
 963. Grav Harness triggers: Gray draws Hit 'n Run.
 964. Heavy triggers: Gray Exhausts I'll Take That.
 965. Gray pays with Duck Under, discarding it.
 966. Gray plays I Know Kung Fu.
 967. Heavy triggers: Gray Exhausts Synergy Link.
 968. Gray pays with Hit 'n Run, discarding it.
 969. Gray plays Pack Mule.
 970. Heavy triggers: Gray Exhausts Synergy Link.
 971. I Know Kung Fu triggers: Gray draws Pivot.
 972. Grav Harness triggers: Gray draws Stim Pack.
 973. Gray pays with Hack the Doors, discarding it.
 974. Gray plays Stim Pack.
 975. Stim Pack triggers: Gray draws High-Frequency Scanner.
 976. Stim Pack triggers: Gray draws Springy Boots.
 977. Stim Pack triggers: Gray draws Quick Vault.
 978. Grav Harness triggers: Gray draws Hit 'n Run.
 979. Grav Harness triggers: Gray draws Salvaged Blueprint.
 980. Grav Harness triggers: Gray draws Hack the Doors.
 981. Heavy triggers: Gray Exhausts High-Frequency Scanner.
 982. Gray pays with Hit 'n Run, Hack the Doors, discarding them.
 983. Gray plays Pivot.
 984. Heavy triggers: Gray Exhausts Pivot.
 985. Gray plays High-Frequency Scanner.
 986. Heavy triggers: Gray Exhausts Pick The Lock.
 987. Red plays Fast Follow.
 988. Heavy triggers: Red Exhausts Momentum Shift.
 989. Red plays Overdrive.
 990. Overdrive triggers: Red Exhausts Power Glove.
 991. Heavy triggers: Red Exhausts Junk Launcher.
 992. Play phase ends.
 993. Outcome phase starts.
 994. Oomph 15 and Scramble 15 met — Both players Level Up.
 995. Monster 5-3 is Cleared.
 996. Monster 5-3 triggers: Red Levels Up and reveals Junk Launcher, Second Wind, Break Through.
 997. Monster 5-3 triggers: Gray Levels Up and reveals In Step, One Man's Junk, Catch Your Breath.
 998. Red declines to take a Level Up card.
 999. Gray declines to take a Level Up card.
1000. Outcome phase ends.
1001. Cleanup phase starts.
1002. Red discards Fast Follow from their play zone.
1003. Red discards Overdrive from their play zone.
1004. Gray discards Quick Vault from their play zone.
1005. Gray discards I Know Kung Fu from their play zone.
1006. Gray discards Pack Mule from their play zone.
1007. Gray discards Stim Pack from their play zone.
1008. Gray discards Pivot from their play zone.
1009. Gray discards High-Frequency Scanner from their play zone.
1010. Cleanup phase ends.
1011. — end of turn 24 —
1012. Turn Start phase starts.
1013. Revealed: Comrade Black, Monster 5-4, The Authorities.
1014. You are in: The Authorities.
1015. To the bottom of the Floor deck: Comrade Black, Monster 5-4.
1016. Red draws Reckless Swing.
1017. Red draws Heavy Pockets.
1018. Turn Start phase ends.
1019. Play phase starts.
1020. Gray plays Quick Vault.
1021. Quick Vault triggers: Gray draws Duct Tape & Wire.
1022. Quick Vault triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (11 cards).
1023. Quick Vault triggers: Gray draws I Know Kung Fu.
1024. Grav Harness triggers: Gray draws Hack the Doors.
1025. Grav Harness triggers: Gray draws Pack Mule.
1026. Gray plays Salvaged Blueprint.
1027. Salvaged Blueprint triggers: Gray draws Duck Under.
1028. Salvaged Blueprint triggers: Gray draws Stim Pack.
1029. Grav Harness triggers: Gray draws Pivot.
1030. Grav Harness triggers: Gray draws Quick Vault.
1031. Salvaged Blueprint triggers: Duck Under goes to Gray's deck.
1032. Gray plays Quick Vault.
1033. Quick Vault triggers: Gray draws Duck Under.
1034. Quick Vault triggers: Gray draws High-Frequency Scanner.
1035. Grav Harness triggers: Gray draws Hit 'n Run.
1036. Grav Harness triggers: Gray draws Hit 'n Run.
1037. Gray pays with Duck Under, discarding it.
1038. Gray plays I Know Kung Fu.
1039. Gray plays High-Frequency Scanner.
1040. I Know Kung Fu triggers: Gray draws Hack the Doors.
1041. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (1 card).
1042. Grav Harness triggers: Gray draws Duck Under.
1043. Gray pays with Duck Under, discarding it.
1044. Gray plays Duct Tape & Wire.
1045. Gray pays with Hack the Doors, Hack the Doors, discarding them.
1046. Gray plays Pivot.
1047. Red plays Reckless Swing.
1048. Reckless Swing triggers: Red Exhausts Brute Recycle.
1049. Red plays Pocket Dynamo.
1050. Pocket Dynamo triggers: Red draws Electric Surge Suit.
1051. Play phase ends.
1052. Outcome phase starts.
1053. Scramble 15 met — Gray Levels Up. Red gets Bad Stuff
1054. Oomph 15 and Scramble 15 met — Both players get 2 Good Stuff
1055. The Authorities is Cleared.
1056. The Authorities triggers: Gray Levels Up and reveals Sharing Is Caring, In Step, I'll Take That.
1057. Gray declines to take a Level Up card.
1058. The Authorities triggers: Red gets Torn Seal.
1059. The Authorities triggers: Red takes Torn Seal into hand.
1060. The Authorities triggers: Gray reveals Good Stuff: Pocket Dynamo, Duct Tape & Wire, Riot Shield.
1061. The Authorities triggers: Red reveals Good Stuff: Power Glove, Salvaged Blueprint, Scrap Magnet.
1062. Gray gets Duct Tape & Wire.
1063. Gray takes Duct Tape & Wire into hand.
1064. Red gets Power Glove.
1065. Red takes Power Glove into hand.
1066. The Authorities triggers: Gray reveals Good Stuff: Scrap Magnet, Cutting Torch, A Pair Of Stitch-Em-Ups.
1067. The Authorities triggers: Red reveals Good Stuff: Overcharged Battery, Overcharged Battery, Crowbar.
1068. Gray gets Cutting Torch.
1069. Gray takes Cutting Torch into hand.
1070. Red gets Overcharged Battery.
1071. Red takes Overcharged Battery into hand.
1072. Outcome phase ends.
1073. Cleanup phase starts.
1074. Red discards Reckless Swing from their play zone.
1075. Red discards Pocket Dynamo from their play zone.
1076. Gray discards Quick Vault from their play zone.
1077. Gray discards Salvaged Blueprint from their play zone.
1078. Gray discards Quick Vault from their play zone.
1079. Gray discards I Know Kung Fu from their play zone.
1080. Gray discards High-Frequency Scanner from their play zone.
1081. Gray discards Duct Tape & Wire from their play zone.
1082. Gray discards Pivot from their play zone.
1083. Cleanup phase ends.
1084. — end of turn 25 —
1085. Turn Start phase starts.
1086. Electric Surge Suit triggers: Red Exhausts Torn Seal.
1087. Revealed: Double Dark Hallway of Death, Bubbly Slime Monster, Monster 5-2.
1088. You are in: Double Dark Hallway of Death.
1089. To the bottom of the Floor deck: Monster 5-2, Bubbly Slime Monster.
1090. Turn Start phase ends.
1091. Play phase starts.
1092. Gray pays with Hit 'n Run, Hit 'n Run, discarding them.
1093. Gray plays Cutting Torch.
1094. Red pays with Heavy Pockets, discarding it.
1095. Red plays Overcharged Battery.
1096. Overcharged Battery triggers: Red draws Fast Follow.
1097. Gray plays Stim Pack.
1098. Stim Pack triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (12 cards).
1099. Stim Pack triggers: Gray draws Hack the Doors.
1100. Stim Pack triggers: Gray draws Quick Vault.
1101. Stim Pack triggers: Gray draws Duck Under.
1102. Grav Harness triggers: Gray draws Hit 'n Run.
1103. Grav Harness triggers: Gray draws High-Frequency Scanner.
1104. Grav Harness triggers: Gray draws Hit 'n Run.
1105. Red plays Fast Follow.
1106. Play phase ends.
1107. Outcome phase starts.
1108. Oomph 20 met — Both players get Good Stuff.
1109. Double Dark Hallway of Death is Cleared.
1110. Double Dark Hallway of Death triggers: Gray reveals Good Stuff: Crowbar, Stim Pack, Power Glove.
1111. Double Dark Hallway of Death triggers: Red reveals Good Stuff: Cutting Torch, Crowbar, Springy Boots.
1112. Gray gets Power Glove.
1113. Gray takes Power Glove into hand.
1114. Red gets Springy Boots.
1115. Red takes Springy Boots into hand.
1116. Outcome phase ends.
1117. Cleanup phase starts.
1118. Red discards Overcharged Battery from their play zone.
1119. Red discards Fast Follow from their play zone.
1120. Gray discards Cutting Torch from their play zone.
1121. Gray discards Stim Pack from their play zone.
1122. Cleanup phase ends.
1123. — end of turn 26 —
1124. Turn Start phase starts.
1125. Electric Surge Suit triggers: Red Exhausts Fast Follow.
1126. Revealed: Comrade Black, Monster 5-4, Monster 5-2.
1127. You are in: Comrade Black.
1128. To the bottom of the Floor deck: Monster 5-2, Monster 5-4.
1129. Turn Start phase ends.
1130. Play phase starts.
1131. High-Frequency Scanner triggers: A look at the Gray deck: I Know Kung Fu, Salvaged Blueprint, Duct Tape & Wire.
1132. Gray plays Quick Vault.
1133. Quick Vault triggers: Gray draws I Know Kung Fu.
1134. Quick Vault triggers: Gray draws Salvaged Blueprint.
1135. Grav Harness triggers: Gray draws Duct Tape & Wire.
1136. Grav Harness triggers: Gray draws Quick Vault.
1137. Heavy triggers: Gray Exhausts Pivot.
1138. Gray pays with Duck Under, discarding it.
1139. Gray plays I Know Kung Fu.
1140. Heavy triggers: Gray Exhausts Hack the Doors.
1141. Gray plays Quick Vault.
1142. Quick Vault triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (3 cards).
1143. Quick Vault triggers: Gray draws Stim Pack.
1144. Quick Vault triggers: Gray draws Cutting Torch.
1145. Grav Harness triggers: Gray draws Duck Under.
1146. Grav Harness triggers: Gray draws nothing: the deck and discard pile are empty.
1147. Heavy triggers: Gray Exhausts Duck Under.
1148. Gray pays with Stim Pack, Salvaged Blueprint, discarding them.
1149. Gray plays Cutting Torch.
1150. Heavy triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (2 cards).
1151. Heavy triggers: Gray Exhausts Salvaged Blueprint.
1152. Gray pays with Hack the Doors, discarding it.
1153. Gray plays Hit 'n Run.
1154. Hit 'n Run triggers: Pivot goes to Gray's deck.
1155. Heavy triggers: Gray Exhausts Stim Pack.
1156. I Know Kung Fu triggers: Gray draws Pivot.
1157. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (1 card).
1158. Grav Harness triggers: Gray draws Hack the Doors.
1159. Gray pays with Pack Mule, discarding it.
1160. Gray plays Hit 'n Run.
1161. Hit 'n Run triggers: Pick The Lock goes to Gray's deck.
1162. Heavy triggers: Gray Exhausts Pick The Lock.
1163. Play phase ends.
1164. Outcome phase starts.
1165. Oomph 25 and Scramble 16 met — Both players Level Up. Both players may Scrap a card from their hand or discard pile. Ascend.
1166. Comrade Black is Cleared.
1167. Comrade Black triggers: Red Levels Up and reveals Reckless Swing, Break Through, Bull Rush.
1168. Comrade Black triggers: Gray Levels Up and reveals Catch Your Breath, One Man's Junk, Covering Fire.
1169. Red declines to take a Level Up card.
1170. Gray declines to take a Level Up card.
1171. Outcome phase ends.
1172. Cleanup phase starts.
1173. Gray discards Quick Vault from their play zone.
1174. Gray discards I Know Kung Fu from their play zone.
1175. Gray discards Quick Vault from their play zone.
1176. Gray discards Cutting Torch from their play zone.
1177. Gray discards Hit 'n Run from their play zone.
1178. Gray discards Hit 'n Run from their play zone.
1179. Cleanup phase ends.
1180. — end of turn 27 —
1181. Floor 5 is clear.
1182. Red shuffles 17 cards back in.
1183. Gray shuffles 26 cards back in.
1184. The Roof is built: 1 rooms.
1185. Turn Start phase starts.
1186. You are in: The Supreme Commander.
1187. Red draws Torn Seal.
1188. Red draws Fast Follow.
1189. Red draws Momentum Shift.
1190. Red draws Junk Launcher.
1191. Red draws Heavy Pockets.
1192. Gray draws High-Frequency Scanner.
1193. Gray draws Pivot.
1194. Gray draws Pick The Lock.
1195. Gray draws I'll Take That.
1196. Gray draws Hit 'n Run.
1197. Turn Start phase ends.
1198. Play phase starts.
1199. High-Frequency Scanner triggers: A look at the Gray deck: High-Frequency Scanner, I Know Kung Fu, Springy Boots.
1200. NOTE — Roof, turn 28: Supreme Commander asks O30 and S30, Relentless, Flee is Exhaust 5 each. After the Ascend shuffle all our held items are spread through decks of 32 and 26, and the opening hands make about O10 S8. We cannot win this turn. Plan: treat Exhaust 5 as a mulligan. Exhaust the junk hand, keep the good cards the Scanner showed on top of Gray's deck (Scanner, Kung Fu, Boots), and build a hand over a few turns.
1201. Red pays with Junk Launcher, discarding it.
1202. Red plays Momentum Shift.
1203. Momentum Shift triggers: Red draws Fast Follow.
1204. Momentum Shift triggers: Red draws Heavy Pockets.
1205. Momentum Shift triggers: Red Exhausts Torn Seal.
1206. Play phase ends.
1207. Outcome phase starts.
1208. You Flee The Supreme Commander.
1209. The Supreme Commander triggers: Red Exhausts Junk Launcher.
1210. The Supreme Commander triggers: Red Exhausts Heavy Pockets.
1211. The Supreme Commander triggers: Red Exhausts Heavy Pockets.
1212. The Supreme Commander triggers: Red Exhausts Zen Mode.
1213. The Supreme Commander triggers: Red Exhausts Pocket Dynamo.
1214. The Supreme Commander triggers: Gray Exhausts Pick The Lock.
1215. The Supreme Commander triggers: Gray Exhausts I'll Take That.
1216. The Supreme Commander triggers: Gray Exhausts Hit 'n Run.
1217. The Supreme Commander triggers: Gray Exhausts Pivot.
1218. The Supreme Commander triggers: Gray Exhausts High-Frequency Scanner.
1219. Outcome phase ends.
1220. Cleanup phase starts.
1221. Red discards Momentum Shift from their play zone.
1222. The Supreme Commander goes on top of the Floor deck.
1223. Cleanup phase ends.
1224. — end of turn 28 —
1225. Turn Start phase starts.
1226. You are in: The Supreme Commander.
1227. Red draws Springy Boots.
1228. Red draws Shove.
1229. Red draws Overcharged Battery.
1230. Gray draws High-Frequency Scanner.
1231. Gray draws Springy Boots.
1232. Gray draws I Know Kung Fu.
1233. Gray draws Duck Under.
1234. Gray draws Grav Harness.
1235. Turn Start phase ends.
1236. Play phase starts.
1237. High-Frequency Scanner triggers: A look at the Gray deck: Springy Boots, Stim Pack, Hack the Doors.
1238. Gray pays with Duck Under, discarding it.
1239. Gray plays I Know Kung Fu.
1240. Gray plays High-Frequency Scanner.
1241. I Know Kung Fu triggers: Gray draws Hack the Doors.
1242. Grav Harness triggers: Gray draws Stim Pack.
1243. Gray pays with Hack the Doors, discarding it.
1244. Gray plays Stim Pack.
1245. Stim Pack triggers: Gray draws Springy Boots.
1246. Stim Pack triggers: Gray draws Synergy Link.
1247. Stim Pack triggers: Gray draws Cutting Torch.
1248. Grav Harness triggers: Gray draws Synergy Link.
1249. Grav Harness triggers: Gray draws Quick Vault.
1250. Grav Harness triggers: Gray draws Power Glove.
1251. Gray plays Quick Vault.
1252. Quick Vault triggers: Gray draws Duct Tape & Wire.
1253. Quick Vault triggers: Gray draws Hit 'n Run.
1254. Grav Harness triggers: Gray draws Quick Vault.
1255. Grav Harness triggers: Gray draws Pack Mule.
1256. Gray plays Quick Vault.
1257. Quick Vault triggers: Gray draws Hack the Doors.
1258. Quick Vault triggers: Gray draws Salvaged Blueprint.
1259. Grav Harness triggers: Gray draws Pivot.
1260. Grav Harness triggers: Gray draws Duct Tape & Wire.
1261. Red plays Fast Follow.
1262. Red plays Fast Follow.
1263. Red pays with Shove, discarding it.
1264. Red plays Overcharged Battery.
1265. Overcharged Battery triggers: Red draws Bull Rush.
1266. Gray plays Cutting Torch.
1267. Gray pays with Hit 'n Run, discarding it.
1268. Gray plays Duct Tape & Wire.
1269. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (3 cards).
1270. I Know Kung Fu triggers: Gray draws Hack the Doors.
1271. Grav Harness triggers: Gray draws Hit 'n Run.
1272. Gray pays with Salvaged Blueprint, discarding it.
1273. Gray plays Duct Tape & Wire.
1274. I Know Kung Fu triggers: Gray draws Duck Under.
1275. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (1 card).
1276. Grav Harness triggers: Gray draws Salvaged Blueprint.
1277. Gray pays with Duck Under, Hack the Doors, discarding them.
1278. Gray plays Pivot.
1279. I Know Kung Fu triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (2 cards).
1280. I Know Kung Fu triggers: Gray draws Hack the Doors.
1281. Grav Harness triggers: Gray draws Duck Under.
1282. Gray pays with Duck Under, discarding it.
1283. Gray plays Hit 'n Run.
1284. Hit 'n Run triggers: High-Frequency Scanner goes to Gray's deck.
1285. I Know Kung Fu triggers: Gray draws High-Frequency Scanner.
1286. Grav Harness triggers: Gray's deck is empty — the discard pile shuffles in to make a new one (1 card).
1287. Grav Harness triggers: Gray draws Duck Under.
1288. Gray plays High-Frequency Scanner.
1289. Gray pays with Duck Under, discarding it.
1290. Gray plays Hack the Doors.
1291. Hack the Doors triggers: A look at the Bad Stuff pool: Torn Seal, Panic, System Feedback.
1292. NOTE — Roof, turn 29: won on the second Roof turn. Gray drew Harness, Kung Fu and a Scanner off the top, then drew the whole deck. With the deck empty, Kung Fu plus Harness kept reshuffling the cards I had just paid with back into my hand, so payment stopped being a cost. Gray played 12 cards. Final pool O31 S32 against O30 S30.
1293. Play phase ends.
1294. Outcome phase starts.
1295. Oomph 30 and Scramble 30 met — You Win!
1296. The Supreme Commander is Cleared.
1297. Outcome phase ends.
1298. Cleanup phase starts.
1299. Red discards Fast Follow from their play zone.
1300. Red discards Fast Follow from their play zone.
1301. Red discards Overcharged Battery from their play zone.
1302. Gray discards I Know Kung Fu from their play zone.
1303. Gray discards High-Frequency Scanner from their play zone.
1304. Gray discards Stim Pack from their play zone.
1305. Gray discards Quick Vault from their play zone.
1306. Gray discards Quick Vault from their play zone.
1307. Gray discards Cutting Torch from their play zone.
1308. Gray discards Duct Tape & Wire from their play zone.
1309. Gray discards Duct Tape & Wire from their play zone.
1310. Gray discards Pivot from their play zone.
1311. Gray discards Hit 'n Run from their play zone.
1312. Gray discards High-Frequency Scanner from their play zone.
1313. Gray discards Hack the Doors from their play zone.
1314. Cleanup phase ends.
1315. — end of turn 29 —
1316. The Roof is clear.
1317. You reach the rooftop. You win.

The Roof · turn 29 · GameOver   floor deck 0, cleared 26   Good Stuff 28, Bad Stuff 15
Red: live 26 (deck 19, discard 5, hand 2), exhaust 6
    Springy Boots [cost 0; Scramble 3; Good Stuff] — Holding: +3 Scramble.
    Bull Rush [cost 1; Oomph 2, Scramble 2] — Play: If a card was Exhausted from your deck this turn, +3 Oomph.
Gray: live 22 (deck 0, discard 13, hand 9), exhaust 4
    Springy Boots [cost 0; Scramble 3; Good Stuff] — Holding: +3 Scramble.
    Grav Harness [cost 2; Oomph 4, Scramble 4; Good Stuff] — Holding: whenever you draw a card during the Play phase, draw 1 additional card.
    Springy Boots [cost 0; Scramble 3; Good Stuff] — Holding: +3 Scramble.
    Synergy Link [cost 1; Scramble 3] — Play: You may draw 1 card. If Red has played a card this turn, you may draw 1 more.
    Synergy Link [cost 1; Scramble 3] — Play: You may draw 1 card. If Red has played a card this turn, you may draw 1 more.
    Power Glove [cost 0; Oomph 3; Good Stuff] — Holding: +3 Oomph.
    Pack Mule [cost 1; Scramble 3] — Move any number of cards from Red's hand to yours.
    Salvaged Blueprint [cost 0; Good Stuff] — Play: Draw 2 cards, then place 1 card from your hand on top of your deck.
    Hack the Doors [cost 1; Scramble 3] — Peek 3
Outcome: Victory

seed 770005, 398 commands replayed, recorded on R46.C71-v43, floor 6, turn 29, Victory.
```
