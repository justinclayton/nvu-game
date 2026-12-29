/* Hand-built steps for the meter's own tests: a turn is a few lines, not a game. */

import type { FeelEvent, FeelPlayer, FeelRequirement, FeelSlack, FeelSnapshot, FeelStep } from "./steps";

export interface TurnScript {
  readonly turn: number;
  readonly floor?: number;
  /** Cards each character plays, in order Red then Gray. */
  readonly red?: number;
  readonly gray?: number;
  /** `Held`: the room could not be Fled and was not beaten (`FLEE_FORBIDDEN`, then `ROOM_HELD`). */
  readonly result: "Cleared" | "Fled" | "Held";
  readonly pool?: FeelRequirement;
  readonly thresholds?: readonly FeelRequirement[];
  /** Events after the room ends and before the turn does: what the Flee cost, an Ascend, a Down. */
  readonly after?: readonly FeelEvent[];
  readonly live?: { readonly Red: number; readonly Gray: number };
  readonly down?: readonly string[];
  readonly slack?: FeelSlack;
  /** Distinct options at each Play decision. */
  readonly options?: number;
  readonly spare?: number;
  readonly outcome?: string;
  /** The floor after the turn, when it Ascended. */
  readonly nextFloor?: number;
}

const player = (live: number, down: boolean): FeelPlayer => ({ deck: Math.max(0, live - 5), hand: Math.min(5, live), discard: 0, exhaust: 0, live, down, bad: 0 });

/** The steps of one scripted turn: a flip, each play, and the end of play. */
export function turnSteps(t: TurnScript): readonly FeelStep[] {
  const floor = t.floor ?? 1;
  const live = t.live ?? { Red: 12, Gray: 12 };
  const down = t.down ?? [];
  const snap = (phase: string, over: Partial<FeelSnapshot> = {}): FeelSnapshot => ({
    turn: t.turn,
    floor,
    phase,
    outcome: null,
    players: { Red: player(live.Red, down.includes("Red")), Gray: player(live.Gray, down.includes("Gray")) },
    badPool: 20,
    goodPool: 20,
    ...over,
  });
  const steps: FeelStep[] = [
    {
      command: { type: "FLIP_ROOM" },
      phase: "Turn Start",
      pending: null,
      legal: 1,
      distinct: 1,
      events: [{ type: "ROOM_FLIPPED" }],
      after: snap("Play"),
      ...(t.slack ? { slack: t.slack } : {}),
    },
  ];
  const play = (character: string): FeelStep => ({
    command: { type: "PLAY_CARD", character },
    phase: "Play",
    pending: null,
    legal: (t.options ?? 4) * 2,
    distinct: t.options ?? 4,
    events: [
      { type: "COST_PAID", character, n: 1 },
      { type: "CARD_PLAYED", character },
    ],
    after: snap("Play"),
  });
  for (let i = 0; i < (t.red ?? 0); i += 1) steps.push(play("Red"));
  for (let i = 0; i < (t.gray ?? 0); i += 1) steps.push(play("Gray"));
  const ascends = (t.after ?? []).some((e) => e.type === "FLOOR_CLEARED");
  steps.push({
    command: { type: "END_PLAY" },
    phase: "Play",
    pending: null,
    legal: t.options ?? 4,
    distinct: t.options ?? 4,
    events: [
      { type: t.result === "Cleared" ? "ROOM_CLEARED" : t.result === "Held" ? "FLEE_FORBIDDEN" : "ROOM_FLED" },
      ...(t.after ?? []),
      ...(t.result === "Held" ? [{ type: "ROOM_HELD" }] : []),
      { type: "TURN_ENDED" },
    ],
    after: snap(t.outcome ? "GameOver" : "Turn Start", {
      floor: t.nextFloor ?? (ascends ? floor + 1 : floor),
      outcome: t.outcome ?? null,
    }),
    ...(t.pool && t.thresholds ? { roomEnd: { pool: t.pool, thresholds: t.thresholds, spare: t.spare ?? 0 } } : {}),
  });
  return steps;
}

export const runSteps = (turns: readonly TurnScript[]): readonly FeelStep[] => turns.flatMap(turnSteps);

/** A run that reads "CFHC...": one letter a turn, each a plain Clear, or a Flee or a Held room that costs an Exhaust. */
export function lettersRun(letters: string): readonly FeelStep[] {
  return runSteps(
    [...letters].map((letter, i) => ({
      turn: i + 1,
      red: 1,
      gray: 1,
      result: letter === "F" ? ("Fled" as const) : letter === "H" ? ("Held" as const) : ("Cleared" as const),
      after: letter === "F" || letter === "H" ? [{ type: "CARD_EXHAUSTED", character: "Red" }] : [],
    })),
  );
}
