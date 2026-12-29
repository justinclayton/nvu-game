# North vs Up — the web game

The official web version. The original architecture notes are archived at
[`design/old/web-game/spec.md`](../design/old/web-game/spec.md).
The rules are [`rulebook.md`](../rulebook.md); every card is written down once in
[`cards.yaml`](../cards.yaml).

```
make app        the dev server (an alias for bin/nvu web)
make app-check  lint, typecheck, tests
../bin/nvu      the CLI: bin/nvu play, bin/nvu replay, bin/nvu fuzz, bin/nvu web
```

## Layers

Dependencies point inward, and `eslint.config.js` enforces the table.

| Layer                | What is in it                                                           | May import                                        |
| -------------------- | ----------------------------------------------------------------------- | ------------------------------------------------- |
| `src/domain`         | the rules: state, commands, events, `execute`, queries, card behaviours | domain only                                       |
| `src/content`        | `cards.generated.ts`, emitted from `cards.yaml`; data, not rules | domain                                            |
| `src/application`    | the session: store, command log, event log, undo, replay                | domain, content                                   |
| `src/infrastructure` | adapters: seed source, storage                                          | domain, application                               |
| `src/ui`             | React components and hooks                                              | domain, application, content                      |
| `src/sim`            | move generation, the run loop; pure, no IO                              | domain, content, application                      |
| `src/lab`            | measures and experiments over runs (the feel meter); pure, as sim is    | domain, content, application, sim                 |
| `src/cli`            | the terminal: arguments, printing, files                                | domain, content, application, infrastructure, sim, lab |

The domain has no React, no `fetch`, no `Math.random` and no `Date.now`; its randomness is the
seed carried in `GameState`. `src/sim` keeps the same promise: no IO, no clock, no `Math.random`.
Its randomness is a seed derived from the game's, advanced with the domain's `nextRandom`.

## The table

`src/ui` draws the state as a playmat. The mat (`Mat.tsx`) is a grid of empty, labelled slots, one
per zone from rulebook §3. Every card and room is rendered once, keyed by its id, in a single layer
over the mat (`CardLayer.tsx`); `placements.ts` is the pure function that says which slot each one
is in, and `useSlotRects.ts` measures the slots. A card whose zone changes is given a new transform
and CSS transitions it there, face down cards flipping on the way, so nothing ever appears or
vanishes. `moveDelays` reads the last command's events to send the cards it moved one after
another. The domain and application layers know nothing about any of this.

On ascending, the three cards each character is offered are lifted off their reward pool and
float above that character's side of the mat until one is clicked or the ascent is confirmed; the
taken card then travels into the discard pile and the others settle back onto the pool. The choice itself
is owned by `Table.tsx`, so the floating cards and the ascension panel read the same one.

Card faces (`CardFace.tsx`) are sized in em from the card's width, so the same face prints at
table scale, in a panel, and zoomed under the pointer. At table scale a card's body text would print under 9px, so the face drops it and shows a
"…" mark instead; the zoom, which every card on the table and in a choice panel opens, prints it (the
"text floor" in `table.css`). The type colours and rarity edges are the
ones `tools/card-sheet.html` prints.

## The rulebook

The Rulebook button (`RulebookButton` in `Rulebook.tsx`) opens the rules over whatever is on
screen. The text is `rulebook.md` itself: `src/content/rulebook.ts` takes the file in at build time
and `tools/rulebook-blocks.mjs` reads its Markdown, for this page and for the printed rulebook
(`make rulebook`), so an edit there shows in both. The button holds its own page and needs nothing
from the run, so it can go anywhere. Markdown the reader doesn't know yet, such as a table or a
link, is added in `rulebook-blocks.mjs` and drawn in both places.

## The log, notes and exports

The log (`EventLog.tsx`) is the event stream as sentences, and the playtester's tools for it sit
with it: a box that writes a note into the log, and three buttons that take the run away.

A note is not a game rule, so it is not a domain event and not a command. It is session data:
`notes` in the session store, each note anchored to a position in the event log, which is where it
reads back. The engine never sees one, and a run replays the same whether notes were typed or not.
Undo keeps a note about the thing being taken back, moving it to the new end of the log.

`application/narrate.ts` turns events into lines and interleaves the notes, so the screen and every
export read the same log. `application/exportRun.ts` writes the three files:

| File    | What it is                                                                   |
| ------- | ---------------------------------------------------------------------------- |
| `.txt`  | the transcript, numbered, notes in place — what a playtest record quotes     |
| `.csv`  | one row per turn, counted off the event log — several playtests side by side |
| `.json` | the seed, the command log and the notes — this file replays the run          |

`loadSession(run, content, notes)` takes a `.json` export back: a fold of `execute` over the
command log rebuilds the run, and the notes go back where they were typed.

## Replaying a run

"Open run…" in the header, or dropping a run file on the table, opens it as a replay: the table
at the seed and a bar (`ReplayBar.tsx`) in place of the controls. `application/replay.ts` holds
the recorded command log as a script and a live session; stepping forward dispatches the next
scripted command into the session, so a replay animates exactly as play does, and the notes appear
as the log reaches them. Stepping back rebuilds the session from the seed, because undo cannot
reach past a revealed card. "Take over" drops the rest of the script and the session plays on live
from there. A file recorded on another card list or rules version is refused, as `replay` refuses
it in the CLI.

## The splash screen

The page opens on `Splash.tsx`, a title screen: the game's name, the way to the table, and the
Rulebook button. `main.tsx` renders it in place of the table, so there is no table behind it and
nothing in the run waits on it. It shows once per page load. New run, Go again and opening a run
file go straight to the table, and so does `?fixture=`. Its styles are in `splash.css`, on the
colors and typefaces `table.css` sets.

A kept run changes what the buttons say: Continue run for one in progress, New run and See how it
ended for a finished one. The splash only reads that run. It is picked up, or set aside, when a
button is pressed.

## Keeping the run

The browser keeps the run as it is played, so reloading or closing the page does not lose it.
`main.tsx` writes it to localStorage after every move, undo and note, as the run file the `.json`
export writes plus where every card is (`application/keptRun.ts`), and picks it up from the splash
screen. Undo comes back as far as it reached. There is one kept run:

- A new run takes its place at once. A run with no move and no note yet is not kept.
- A finished run is kept too, so its end and its log are still there until the next run.
- A replay leaves it alone until the player takes the replay over and makes a move or a note. That
  run is then the kept one. Reloading during a replay goes back to the kept run.
- With two tabs open, the last one played in wins.

A kept run is picked up only on the card list and rules it was played with, and only if it replays
to the table it was left at. Otherwise the page starts a new run and says why in the header, with
the old run to save as a file or discard; it stays until discarded, or until another run cannot be
picked up. Storage that is full or blocked never stops the game: the run is just not kept, and the
page does not say so.

## Simplified playthrough

A new game picks some orders from the seed instead of asking the players for them: the order of
rooms and cards going back to a deck (the rooms not entered, the cards not taken from a Level Up or
a Good Stuff reveal, the cards a Peek moves or puts back), and the order of effects that happen at
the same time (two held cards' lines, two met challenges, an effect that reaches both players). It is
`simplified` in `GameState`, set at setup and saved in the run file, so a run replays the same
picks. `bin/nvu play new --ask-order` and the "Random order" box in the web game's header turn it
off for the next new run. A run file saved without the field replays with the option off.

## The CLI

The same engine, driven from a terminal instead of a browser. The plan is
[`design/cli-sim/spec.md`](../design/cli-sim/spec.md). The launcher is `bin/nvu` at the repo root;
it installs and regenerates whatever it needs on first use.

```
bin/nvu play new  --seed N [--ask-order] [--ruleset ID|FILE] [--run FILE]
bin/nvu play move N        [--run FILE]
bin/nvu play undo          [--run FILE]
bin/nvu play note "text"   [--run FILE]
bin/nvu play show          [--run FILE]
bin/nvu card "Name" [--ruleset ID|FILE]
bin/nvu rules --ruleset ID|FILE
bin/nvu replay FILE [--quiet] [--ruleset FILE]
bin/nvu fuzz --seeds N [--from SEED]
bin/nvu web
bin/nvu revision
```

`revision` prints the kit revision, `R29.C43-v1`: R and C are the counters stored in
`rulebook.md` and `cards.yaml`, and v counts engine commits since either last changed
(`tools/kit-revision.sh`; the shape is in [`design/loop/spec.md`](../design/loop/spec.md)). The
launcher passes it to the CLI, which prints it when a run starts and writes it into the run file as
`kit`; the web build bakes it in through `vite.config.ts` and shows it in the table header. A run
file is still refused on a change to `rules` (R) or `cards` (the card list id), not on `kit`: two
runs of the same R and C on different engine builds replay the same, and `kit` is there to tell
them apart.

`play` has no interactive loop: an agent playtesting a run makes one shell call per move. The run
file is the only state — every call loads it, replays the command log from the seed through
`application/session.ts`, applies the one move, and writes the file back. It is the same
`nvu-run/1` file `application/exportRun.ts` writes, so the web game can open a run the CLI wrote and
the CLI can continue a run the web game saved. `--run` defaults to `runs/<seed>.json`, which
`runs/` is gitignored; a run worth keeping is copied into `design/playtests/` by hand next to its
playtest note. After every move the CLI prints what just happened (`application/narrate.ts`), then
the table (after `flip`, `end`, `new` and `undo`) or only what changed (after any other move), then
the legal moves, numbered; `show` prints the table and the moves without moving.

### Playing under a rule set

A rule set is a proposal, never a ruling: an overlay file in `design/lab/rulesets/<id>.yaml` that
names rule options (`src/domain/rules.ts`) and card overrides against `cards.yaml`. `play new
--ruleset <id>` starts a run under one, with its card list and rule options. The run file records
the rule set's id, the hash of what it resolved to, and its options (`ruleset` in the `nvu-run/1`
file); every later `play` call, `replay` and the web table open that file only under the same rule
set and refuse it with a sentence otherwise. `bin/nvu rules --ruleset <id>` prints what differs from
the rulebook as the rules a player follows, and each changed card as before -> after
(`application/rulesText.ts`, which the web table's panel prints too); `bin/nvu card "<name>"
--ruleset <id>` prints one card as the rule set has it. `play stairwell [Name]` is the move for a
rule set that sets the Stairwell aside.

The web table lists the rule sets bundled at build time (`src/content/rulesets.generated.ts`,
written by `make build` from the overlay files) in its header, starts under one named in the
address as `#ruleset-<id>`, and shows a "PROPOSED rule set" strip with the same sentences. `make
lab-table` builds the table into `design/lab/page/table/` for the lab page to embed.

`src/sim/moves.ts` lists what is legal by asking the same queries the UI asks — the engine still
checks every command it is handed, so the list only saves a caller from guessing. There is no
policy that plays for score: a greedy or heuristic bot would measure the bot as much as the game.
`fuzz` plays a batch of seeds with uniformly random legal play instead, under a command budget, and
prints failures only, one line each, with the run file it wrote under `runs/fuzz/`. `replay` folds a
run file back through the engine and prints its transcript, notes in place; a command the rules now
refuse is reported with its index.
