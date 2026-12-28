/* Rooms and hands built by hand for the rule-option tests (rules*.test.ts).
 *
 * Test scaffolding, like rig.ts: a room here is not printed anywhere, so a
 * test of a switch does not move when cards.yaml does.
 */

import { roomId } from "../ids";
import type { RoomEffect, RoomKeyword, RoomKind } from "../printed";
import { resolveRules, type RuleOptions } from "../rules";
import type { Card, GameState, PlayerState, Room, Threshold } from "../types";
import { OOMPH_3, player, rig, standIn } from "./rig";

let made = 0;

export interface LabRoomSpec {
  readonly name?: string;
  readonly kind?: RoomKind;
  readonly tier?: Room["tier"];
  readonly keywords?: readonly RoomKeyword[];
  /** Oomph the one challenge asks for; 3 unless said, so one `OOMPH_3` stand-in Clears it. */
  readonly oomph?: number;
  /** What meeting the challenge does. */
  readonly effects?: readonly RoomEffect[];
  readonly ascends?: boolean;
  /** What the Flee line does. */
  readonly flee?: readonly RoomEffect[];
}

export const threshold = (oomph: number, over: Partial<Threshold> = {}): Threshold => ({
  requires: { oomph, scramble: 0 },
  outcome: "",
  clears: true,
  fleeFree: false,
  ascends: false,
  effects: [],
  ...over,
});

/** A room with one Oomph challenge and a Flee line, everything else blank. */
export function labRoom(spec: LabRoomSpec = {}): Room {
  made += 1;
  const kind = spec.kind ?? "room";
  const name = spec.name ?? `Lab ${kind} ${String(made)}`;
  return {
    id: roomId(`${name}#${String(made)}`),
    name,
    kind,
    tier: spec.tier === undefined ? 1 : spec.tier,
    flavor: "",
    text: (spec.keywords ?? []).join(". "),
    keywords: spec.keywords ?? [],
    challenges: [
      {
        thresholds: [
          threshold(spec.oomph ?? 3, {
            effects: spec.effects ?? [],
            ascends: spec.ascends ?? kind === "stairwell",
          }),
        ],
      },
    ],
    flee: { text: "", clears: false, effects: spec.flee ?? [] },
  };
}

export const labStairwell = (spec: LabRoomSpec = {}): Room => labRoom({ ...spec, kind: "stairwell" });

/** `n` stand-in cards worth Oomph 3 each, free to play. */
export const cards = (n: number): Card[] => Array.from({ length: n }, () => standIn(OOMPH_3));

export const hands = (red: Partial<PlayerState>, gray: Partial<PlayerState> = red): Pick<GameState, "Red" | "Gray"> => ({
  Red: player(red),
  Gray: player(gray),
});

/** A rigged state under the named rule options. */
export const lab = (rules: Partial<RuleOptions>, over: Partial<GameState> = {}): GameState =>
  rig({ rules: resolveRules(rules), ...over });
