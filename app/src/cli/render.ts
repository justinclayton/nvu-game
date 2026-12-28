/* The table as text. No rule is computed here: every number is a domain query. */

import {
  allThresholds,
  canFlip,
  cannotFlee,
  clearedOnFloor,
  contributionOf,
  costOf,
  enterableRooms,
  inLastStand,
  metThresholds,
  payOptions,
  playableCards,
  stairwellsOnOffer,
  statPool,
  thresholdLines,
} from "@domain/queries";
import type { Card, Character, GameState, Room } from "@domain/types";
import type { CardFace, RoomFace, StatRequirement } from "@domain/printed";
import { floorName } from "@domain/setup";
import { CHARACTERS, playerOf } from "@domain/verbs";

/**
 * `now` is the value a conditional stat has right now (`contributionOf`, the
 * same calculation `statPool` uses), so the hand line and the stat pool agree.
 * Without it — no state and character to compute from, as for a bare printed
 * face — a conditional stat falls back to the `(conditional)` marker.
 */
const statsOf = (card: Card | CardFace, now?: { oomph: number; scramble: number }): string => {
  if (card.conditionalStat && now) {
    const parts: string[] = [];
    if (now.oomph > 0) parts.push(`Oomph ${String(now.oomph)} now`);
    if (now.scramble > 0) parts.push(`Scramble ${String(now.scramble)} now`);
    return parts.join(", ");
  }
  const parts: string[] = [];
  if (card.oomph > 0) parts.push(`Oomph ${String(card.oomph)}`);
  if (card.scramble > 0) parts.push(`Scramble ${String(card.scramble)}`);
  if (card.conditionalStat) parts.push("(conditional)");
  return parts.join(", ");
};

const kindOf = (card: Card | CardFace): string =>
  card.kind === "good_stuff" ? "Good Stuff" : card.kind === "bad_stuff" ? "Bad Stuff" : "";

/**
 * What the card would add to the stat pool if it were in the play zone right
 * now. A card not yet in the zone is counted as if played, so a stat that reads
 * the zone (Junk Launcher counts its own cost) matches the pool it will join.
 */
const contributionOnceInPlay = (state: GameState, c: Character, card: Card) => {
  const played = { owner: c, card };
  const inZone = state.playZone.some((p) => p.card.id === card.id);
  const asPlayed = inZone ? state : { ...state, playZone: [...state.playZone, played] };
  return contributionOf(asPlayed, played);
};

/** One line for a card, as a hand, an offer or an answer to `card NAME` shows it. */
export function cardLine(state: GameState, c: Character, card: Card): string {
  const cost = costOf(state, c, card);
  const costNote =
    cost !== card.cost
      ? `cost ${String(cost)} (printed ${String(card.cost)})`
      : `cost ${String(cost)}`;
  const now = card.conditionalStat ? contributionOnceInPlay(state, c, card) : undefined;
  const bits = [costNote, statsOf(card, now), kindOf(card)].filter((s) => s !== "");
  const text = card.text.trim() === "" ? "" : ` — ${card.text.trim()}`;
  return `${card.name} [${bits.join("; ")}]${text}`;
}

/** A card's printed face, with no state or character to price it against — `bin/nvu card NAME`. */
export function printedFaceLine(card: CardFace): string {
  const bits = [`cost ${String(card.cost)}`, statsOf(card), kindOf(card)].filter((s) => s !== "");
  const text = card.text.trim() === "" ? "" : ` — ${card.text.trim()}`;
  return `${card.name} [${bits.join("; ")}]${text}`;
}

const requirementText = (requires: StatRequirement): string => {
  const parts: string[] = [];
  if (requires.oomph > 0) parts.push(`Oomph ${String(requires.oomph)}`);
  if (requires.scramble > 0) parts.push(`Scramble ${String(requires.scramble)}`);
  return parts.join(" and ");
};

/** The line between one Challenge and the next on a Room. */
const CHALLENGE_RULE = "  ────";

/** A Room's printed face, with no run to check thresholds against — `bin/nvu card NAME`. */
export function printedRoomLines(room: RoomFace): string[] {
  const tier = room.tier === null ? "no tier" : `tier ${String(room.tier)}`;
  const lines = [`${room.name} [${room.kind}; ${tier}]`];
  if (room.text.trim() !== "") lines.push(`  ${room.text.trim()}`);
  room.challenges.forEach((challenge, i) => {
    if (i > 0) lines.push(CHALLENGE_RULE);
    for (const threshold of challenge.thresholds) {
      lines.push(`  ${requirementText(threshold.requires)}: ${threshold.outcome}`);
    }
  });
  lines.push(`  Flee: ${room.flee.text}`);
  return lines;
}

function roomLines(state: GameState, room: Room, label = "Room"): string[] {
  // Only the Active Room's lines are checked against the pool; any other room is printed bare.
  const met = new Set(room.id === state.activeRoom?.id ? metThresholds(state) : []);
  const lines = [`${label}: ${room.name} (${room.kind})`];
  if (room.text.trim() !== "") lines.push(`  ${room.text.trim()}`);
  const firsts = new Set(room.challenges.slice(1).map((c) => c.thresholds[0]));
  for (const t of allThresholds(room)) {
    if (firsts.has(t)) lines.push(CHALLENGE_RULE);
    const mark = met.has(t) ? "✔" : " ";
    const need = thresholdLines(t)
      .map((l) => `${l.stat} ${String(l.required)}`)
      .join(" and ");
    lines.push(`  ${mark} ${need}: ${t.outcome}`);
  }
  // A rule set may forbid Fleeing a Stairwell (rules.stairwellFlee); the printed line then is not a way out.
  const noFlee = cannotFlee(state, room)
    ? state.rules.stairwellStand === "payFleeAndStay"
      ? "  (cannot be Fled: this is the price of meeting no challenge, and the room stays)"
      : state.rules.stairwellStand === "stay"
        ? "  (cannot be Fled: not resolved; with no challenge met the room stays)"
        : "  (cannot be Fled: not resolved; with no challenge met the run is lost)"
    : "";
  lines.push(`    Flee: ${room.flee.text}${noFlee}`);
  return lines;
}

/** What a rule set's states add after a character's counts: Down, out for the floor, last stand. */
function playerFlags(state: GameState, c: Character): string {
  const p = playerOf(state, c);
  if (p.down) return state.rules.down === "outForFloor" ? "DOWN (out for the rest of the floor)" : "DOWN";
  if (inLastStand(state, c)) return "LAST STAND (their cards cost nothing; a Flee puts them Down)";
  return "";
}

/** A character's live-card count: deck, discard and hand added together — exhaust is not counted. */
function playerHeadLine(state: GameState, c: Character): string {
  const p = playerOf(state, c);
  const flags = [playerFlags(state, c)].filter((s) => s !== "");
  const live = p.deck.length + p.discard.length + p.hand.length;
  return (
    `${c}: live ${String(live)} (deck ${String(p.deck.length)}, discard ${String(p.discard.length)}, ` +
    `hand ${String(p.hand.length)}), exhaust ${String(p.exhaust.length)}${flags.length ? "  " + flags.join(" ") : ""}`
  );
}

function playerLines(state: GameState, c: Character): string[] {
  const p = playerOf(state, c);
  const lines = [playerHeadLine(state, c)];
  for (const card of p.hand) lines.push(`    ${cardLine(state, c, card)}`);
  const played = state.playZone.filter((x) => x.owner === c).map((x) => x.card.name);
  if (played.length > 0) lines.push(`    played: ${played.join(", ")}`);
  return lines;
}

/**
 * What a move changed, for `play card`, Scrap and answering a prompt: the
 * stat pool, any prompt now waiting, and each character's live-card count —
 * not the full table (design/cli-sim/spec.md via issue #213: "play card,
 * draw and prompt answers print only what changed").
 */
export function shortStatusLines(state: GameState): string[] {
  const lines: string[] = [];
  const pool = state.resolution?.pool ?? statPool(state);
  if (state.phase === "Play" || state.playZone.length > 0 || state.resolution?.pool) {
    lines.push(`Stat pool: Oomph ${String(pool.oomph)}, Scramble ${String(pool.scramble)}`);
  }
  if (state.pending) lines.push(`Waiting on: ${state.pending.prompt}`);
  for (const c of CHARACTERS) lines.push(playerHeadLine(state, c));
  return lines;
}

export function renderTable(state: GameState): string {
  const lines: string[] = [];
  // Turn Start sits between turns with the just-ended turn's number still on
  // the state (the engine bumps it at the next flip, not here) — show the
  // turn it is about to start instead. Once the flip has started, anything it
  // waits on (a Turn Start Exhaust, the room choice) is under the new number.
  const beforeFlip = state.phase === "Turn Start" && state.pending === null;
  const turn = beforeFlip ? state.turn + 1 : state.turn;
  lines.push(
    `${floorName(state.floor)} · turn ${String(turn)} · ${state.phase}` +
      `   floor deck ${String(state.floorDeck.length)}, cleared ${String(state.cleared.length)}` +
      `   Good Stuff ${String(state.pools.goodStuff.length)}, Bad Stuff ${String(state.pools.badStuff.length)}`,
  );
  if (state.activeRoom) lines.push(...roomLines(state, state.activeRoom));
  // rules.stairwellFlee: a Stairwell the team did not beat, faced again next turn.
  if (state.heldRoom) lines.push(...roomLines(state, state.heldRoom, "Still facing (no rooms are revealed next turn)"));
  if (state.pending?.kind === "ChooseRoom") {
    for (const room of state.pending.options) lines.push(...roomLines(state, room, "Revealed"));
  }
  // rules.stairwell "chosen": this floor's Stairwell, face up beside the Floor deck until the team goes to it.
  for (const room of state.stairwells) lines.push(...roomLines(state, room, "Set aside"));
  const pool = state.resolution?.pool ?? statPool(state);
  if (state.phase === "Play" || state.playZone.length > 0 || state.resolution?.pool) {
    lines.push(`Stat pool: Oomph ${String(pool.oomph)}, Scramble ${String(pool.scramble)}`);
  }
  for (const c of CHARACTERS) lines.push(...playerLines(state, c));
  if (state.pending) lines.push(`Waiting on: ${state.pending.prompt}`);
  if (state.outcome) lines.push(`Outcome: ${state.outcome}`);
  return lines.join("\n");
}

/**
 * The verbs open right now, with the cards eligible for each — not every
 * combination a command could take (design/cli-sim/spec.md, "the moves hint
 * printed after each call ... lists the verbs open in this phase with the
 * cards eligible for each, not every combination").
 */
const names = (rooms: readonly Room[]): string => rooms.map((r) => r.name).join(", ");

/** With one Stairwell on offer the move needs no name; with more it does. */
const stairwellName = (rooms: readonly Room[]): string => (rooms.length > 1 ? " <Name>" : "");

export function moveHint(state: GameState): string {
  if (state.phase === "GameOver") return "No legal moves — the run is over.";

  const lines: string[] = [];
  const pending = state.pending;
  if (pending) {
    switch (pending.kind) {
      case "ChooseCharacter":
        lines.push(`choose <Name> — one of: ${pending.options.join(", ")}`);
        break;
      case "ChoosePile":
        lines.push(`choose <Pile> — one of: ${pending.options.join(", ")}`);
        break;
      case "ChooseOutcome":
        lines.push(
          `choose <n> — one of: ${pending.options.map((o, i) => `${String(i + 1)}) ${o}`).join(" ")}`,
        );
        break;
      case "ChooseStat":
        lines.push(`choose <Stat> — one of: ${pending.options.join(", ")}`);
        break;
      case "ChooseCards": {
        const names = pending.options.map((c) => c.name).join(", ") || "nothing";
        const want = Math.min(pending.count, pending.options.length);
        const plural = want > 1 ? " <Name>..." : "";
        const optional = pending.optional ? ", or choose none" : "";
        lines.push(`choose <Name>${plural} — choose ${String(want)} of: ${names}${optional}`);
        break;
      }
      case "ChooseDraw": {
        const drawers = new Set(pending.options.map((o) => o.character));
        const draws = pending.options
          .map((o) => (drawers.size > 1 ? `${o.character} ${String(o.count)}` : String(o.count)))
          .join(", ");
        const form = drawers.size > 1 ? "choose <Name>" : "choose <N>";
        lines.push(`${form} — draw: ${draws} — or choose none`);
        break;
      }
      case "ChooseBottom":
        lines.push(
          `choose <Name>... — any of these to the bottom of the ${pending.pile}, or choose none: ${pending.cards.map((c) => c.name).join(", ")}`,
        );
        break;
      case "OrderCards":
        lines.push(
          `order <Name> <Name>... — top first, every one of: ${pending.cards.map((c) => c.name).join(", ")}`,
        );
        break;
      case "TakeReward":
        lines.push(
          `take <Name> — one of: ${pending.cards.map((c) => c.name).join(", ")} — or skip`,
        );
        break;
      case "ChooseGoodStuff":
        lines.push(`choose <Name> — keep 1 of: ${pending.options.map((c) => c.name).join(", ")} — or choose none`);
        break;
      case "ChooseExhaust": {
        const p = playerOf(state, pending.character);
        const named = (from: readonly { readonly id: string; readonly name: string }[]) =>
          pending.options.filter((c) => from.some((x) => x.id === c.id)).map((c) => c.name).join(", ") ||
          "nothing";
        const deck =
          pending.deck > 0
            ? `, or choose deck for the top card, unseen (${String(pending.deck)} in the deck)`
            : "";
        lines.push(
          `choose <Name> — Exhaust 1 of ${String(pending.remaining)}: hand ${named(p.hand)}; ` +
            `discard ${named(p.discard)}${deck}. Where both hold one, write choose hand <Name> or choose discard <Name>.`,
        );
        break;
      }
      case "ChooseRoom": {
        const enterable = enterableRooms(pending).map((r) => r.name).join(", ");
        // Ambush narrows the entry, so say so rather than drop the other rooms without a word.
        const which =
          enterableRooms(pending).length < pending.options.length
            ? `Ambush: you must enter ${enterable}`
            : `enter one of: ${enterable}`;
        lines.push(
          pending.ordersRest
            ? `choose <Room> [<Room>...] — ${which}; ` +
                "name the rest to set the order they go to the bottom (default: as shown)"
            : `choose <Room> — ${which}; the rest go to the bottom in a random order`,
        );
        if (pending.stairwells && pending.stairwells.length > 0) {
          lines.push(
            `stairwell${stairwellName(pending.stairwells)} — go to ${names(pending.stairwells)} instead; ` +
              (pending.ordersRest
                ? "every revealed room goes to the bottom, in the order you name after it (default: as shown)"
                : "every revealed room goes to the bottom in a random order"),
          );
        }
        break;
      }
    }
    lines.push("undo — step back to the last checkpoint");
    return lines.join("\n");
  }

  switch (state.phase) {
    case "Turn Start": {
      const offered = stairwellsOnOffer(state);
      if (state.heldRoom) {
        lines.push(`flip — face ${state.heldRoom.name} again; no rooms are revealed`);
      } else if (canFlip(state)) {
        lines.push(`flip — reveal the top ${String(state.rules.roomsRevealed)} rooms of the floor deck`);
      }
      if (offered.length > 0) {
        lines.push(
          `stairwell${stairwellName(offered)} — go to ${names(offered)}` +
            (canFlip(state) ? " instead of revealing rooms" : ": the Floor deck is empty, so it is all that is left"),
        );
      } else if (state.stairwells.length > 0 && !state.heldRoom) {
        // Set aside, but not to be gone to yet: say why, so the missing move is not a puzzle.
        const short = state.rules.stairwellAfterCleared - clearedOnFloor(state);
        lines.push(
          short > 0
            ? `(${names(state.stairwells)} cannot be chosen yet: Clear ${String(short)} more room${short === 1 ? "" : "s"} of this floor)`
            : `(${names(state.stairwells)} can be chosen once the rooms are revealed)`,
        );
      }
      if (lines.length === 0) lines.push("No legal moves.");
      break;
    }

    case "Play": {
      for (const c of CHARACTERS) {
        if (playerOf(state, c).down) continue;
        for (const card of playableCards(state, c)) {
          const cost = costOf(state, c, card);
          const payers = payOptions(state, c, card.id).map((x) => x.name);
          const pay = cost > 0 ? ` pay <${String(cost)} of: ${payers.join(", ")}>` : "";
          lines.push(`card ${c} ${card.name} (cost ${String(cost)})${pay}`);
        }
      }
      lines.push("end — end the Play phase and resolve the room");
      break;
    }

  }
  return lines.join("\n");
}
