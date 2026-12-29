/* A conditional stat's hand line shows its current value, not `(conditional)`. */

import { beforeEach, describe, expect, it } from "vitest";
import { cardLine, moveHint, printedFaceLine, printedRoomLines, renderTable } from "./render";
import { mintRoom } from "@domain/setup";
import { SCRAMBLE_3, card, handCard, must, pile, player, playing, resetRig, rig, room, standIn } from "@domain/__fixtures__/rig";
import { lab, labRoom, labStairwell } from "@domain/__fixtures__/switches";
import { CARD_CONTENT } from "@content/index";

beforeEach(resetRig);

describe("cardLine — a conditional stat", () => {
  it('shows In Step\'s current Scramble, marked "now"', () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 6), hand: [card("Shove"), card("Shove")] }),
      Gray: player({ deck: pile("Duck Under", 6), hand: [card("In Step")] }),
    });
    const [firstShove, secondShove] = state.Red.hand;
    if (!firstShove || !secondShove) throw new Error("rig: Red is not holding two Shoves");
    const { state: afterRedPlays } = must(state, {
      type: "PLAY_CARD",
      character: "Red",
      cardId: firstShove.id,
      payWith: [secondShove.id],
    });

    const line = cardLine(afterRedPlays, "Gray", handCard(afterRedPlays, "Gray", "In Step"));

    expect(line).toBe(
      "In Step [cost 2; Scramble 2 now] — Scramble equal to 2 times the number of cards Red has played this turn.",
    );
  });

  it("shows One Man's Junk's stats from the Bad Stuff in both hands", () => {
    const state = playing({
      Red: player({ deck: pile("Shove", 6), hand: [card("Rust")] }),
      Gray: player({ hand: [card("One Man's Junk"), card("Torn Seal")] }),
    });
    const line = cardLine(state, "Gray", handCard(state, "Gray", "One Man's Junk"));
    expect(line).toBe(
      "One Man's Junk [cost 2; Oomph 10 now, Scramble 10 now] — +5 Oomph and +5 Scramble for each Bad Stuff in players' hands.",
    );
  });

  it("shows Junk Launcher's Oomph as it would be once played, counting its own cost", () => {
    const state = playing({
      Red: player({ hand: [card("Junk Launcher")] }),
      Gray: player({ deck: pile("Duck Under", 6) }),
    });
    const shove = card("Shove");
    const withAPlay = { ...state, playZone: [{ owner: "Gray" as const, card: shove }] };

    const launcher = handCard(withAPlay, "Red", "Junk Launcher");
    const line = cardLine(withAPlay, "Red", launcher);

    expect(line).toBe(
      `Junk Launcher [cost 2; Oomph ${String(shove.cost + launcher.cost)} now] — Oomph equal to the total printed cost of all cards in the play zone.`,
    );
  });

  it('still prints "(conditional)" for a printed face, with no game state to compute from', () => {
    const face = CARD_CONTENT.cards.find((c) => c.name === "In Step");
    if (!face) throw new Error("rig: no In Step in cards.yaml");
    expect(printedFaceLine(face)).toBe(
      "In Step [cost 2; (conditional)] — Scramble equal to 2 times the number of cards Red has played this turn.",
    );
  });
});

describe("moveHint — a 'you may draw'", () => {
  const asking = (options: { character: "Red" | "Gray"; count: number }[]) =>
    rig({
      phase: "Play",
      pending: { kind: "ChooseDraw", prompt: "Draw?", options, source: null },
    });

  it("says how to draw, and that none is an answer", () => {
    const hint = moveHint(asking([{ character: "Red", count: 1 }, { character: "Red", count: 2 }]));
    expect(hint).toContain("choose <N> — draw: 1, 2 — or choose none");
  });

  it("asks for a name when either character may draw", () => {
    const hint = moveHint(asking([{ character: "Red", count: 1 }, { character: "Gray", count: 1 }]));
    expect(hint).toContain("choose <Name> — draw: Red 1, Gray 1 — or choose none");
  });
});

describe("moveHint — a room choice", () => {
  const revealing = (names: string[]) =>
    rig({
      phase: "Turn Start",
      pending: { kind: "ChooseRoom", prompt: "Enter which room?", options: names.map(room), ordersRest: true, source: null },
    });

  it("offers every revealed room", () => {
    const hint = moveHint(revealing(["Security Turnstile", "Ventilation Shaft", "Puzzle Room"]));
    expect(hint).toContain("enter one of: Security Turnstile, Ventilation Shaft, Puzzle Room;");
  });

  it("asks only for the room to enter when the rest go to the bottom in a random order", () => {
    const state = revealing(["Security Turnstile", "Ventilation Shaft", "Puzzle Room"]);
    if (state.pending?.kind !== "ChooseRoom") throw new Error("rig");
    const hint = moveHint({ ...state, pending: { ...state.pending, ordersRest: false } });
    expect(hint).toContain("choose <Room> — enter one of: Security Turnstile, Ventilation Shaft, Puzzle Room;");
    expect(hint).toContain("random order");
  });

  it("names Ambush when it leaves one room to enter", () => {
    const hint = moveHint(revealing(["Security Turnstile", "Regular Monster 2", "Puzzle Room"]));
    expect(hint).toContain("Ambush: you must enter Regular Monster 2;");
  });
});

describe("challenge separators", () => {
  const rule = "  ────";
  const gross = CARD_CONTENT.rooms.find((r) => r.name === "Gross Thing");
  if (!gross) throw new Error("Gross Thing is missing");
  const [a, b] = gross.challenges;
  if (!a || !b) throw new Error("Gross Thing needs two challenges");
  const one = { ...gross, challenges: [{ thresholds: [...a.thresholds, ...b.thresholds] }] };

  it("printedRoomLines puts a line between challenges and none within one", () => {
    expect(printedRoomLines(gross).filter((l) => l === rule)).toHaveLength(1);
    expect(printedRoomLines(one).filter((l) => l === rule)).toHaveLength(0);
  });

  it("the table's room view does the same", () => {
    const two = renderTable(rig({ activeRoom: mintRoom(gross, 1) })).split("\n");
    expect(two.filter((l) => l === rule)).toHaveLength(1);
    const flat = renderTable(rig({ activeRoom: mintRoom(one, 2) })).split("\n");
    expect(flat.filter((l) => l === rule)).toHaveLength(0);
  });
});

describe("moveHint — an Exhaust", () => {
  it("names the hand, the discard pile and the deck", () => {
    const state = rig({
      phase: "Play",
      Red: player({ deck: pile("Shove", 2), discard: [card("Charge")], hand: [standIn(SCRAMBLE_3)] }),
    });
    const hand = state.Red.hand;
    const discard = state.Red.discard;
    const hint = moveHint({
      ...state,
      pending: {
        kind: "ChooseExhaust",
        prompt: "Red: Exhaust 1.",
        character: "Red",
        options: [...hand, ...discard],
        deck: 2,
        remaining: 1,
        source: null,
      },
    });
    expect(hint).toContain(
      "hand Stand-in Good Stuff 0/0/3; discard Charge, or choose deck for the top card, unseen (2 in the deck)",
    );
  });
});

describe("renderTable — the turn header", () => {
  const header = (s: ReturnType<typeof rig>): string => renderTable(s).split("\n")[0] ?? "";

  it("shows the next turn before the flip", () => {
    expect(header(rig({ phase: "Turn Start", turn: 20, pending: null }))).toContain("turn 21");
  });

  it("shows the flipped turn while a Turn Start Exhaust waits", () => {
    const state = rig({
      phase: "Turn Start",
      turn: 21,
      Red: player({ deck: pile("Shove", 2), hand: [card("Charge")] }),
    });
    const waiting = {
      ...state,
      pending: {
        kind: "ChooseExhaust",
        prompt: "Red: Exhaust 1.",
        character: "Red",
        options: state.Red.hand,
        deck: 2,
        remaining: 1,
        source: null,
      },
    } as const;
    expect(header(waiting)).toContain("turn 21");
  });
});

describe("the table under rule options (domain/rules.ts)", () => {
  const boss = () => labStairwell({ name: "Lab Boss" });

  it("prints a set-aside Stairwell face up, and offers the stairwell move beside flip", () => {
    const state = lab({ stairwell: "chosen" }, { phase: "Turn Start", floorDeck: [labRoom(), labRoom()], stairwells: [boss()] });
    expect(renderTable(state)).toContain("Set aside: Lab Boss (stairwell)");
    const hint = moveHint(state);
    expect(hint).toContain("flip — reveal the top 3 rooms of the floor deck");
    expect(hint).toContain("stairwell — go to Lab Boss instead of revealing rooms");
  });

  it("with the Floor deck empty at Turn Start the run is not over: the Stairwell is the move", () => {
    const state = lab({ stairwell: "chosen" }, { phase: "Turn Start", floorDeck: [], stairwells: [boss()] });
    const hint = moveHint(state);
    expect(hint).not.toContain("the run is over");
    expect(hint).not.toContain("flip");
    expect(hint).toContain("stairwell — go to Lab Boss: the Floor deck is empty, so it is all that is left");
  });

  it("says why a set-aside Stairwell cannot be chosen yet", () => {
    const locked = lab(
      { stairwell: "chosen", stairwellAfterCleared: 2 },
      { phase: "Turn Start", floorDeck: [labRoom()], stairwells: [boss()] },
    );
    expect(moveHint(locked)).toContain("(Lab Boss cannot be chosen yet: Clear 2 more rooms of this floor)");
    const after = lab(
      { stairwell: "chosen", stairwellChoice: "afterReveal" },
      { phase: "Turn Start", floorDeck: [labRoom()], stairwells: [boss()] },
    );
    expect(moveHint(after)).toContain("(Lab Boss can be chosen once the rooms are revealed)");
  });

  it("offers the Stairwell beside the revealed rooms after the reveal", () => {
    const start = lab(
      { stairwell: "chosen", stairwellChoice: "afterReveal" },
      { phase: "Turn Start", simplified: true, floorDeck: [labRoom({ name: "Lab A" }), labRoom({ name: "Lab B" })], stairwells: [boss()] },
    );
    const { state } = must(start, { type: "FLIP_ROOM" });
    const hint = moveHint(state);
    expect(hint).toContain("choose <Room> — enter one of: Lab A, Lab B");
    expect(hint).toContain("stairwell — go to Lab Boss instead; every revealed room goes to the bottom in a random order");
  });

  it("prints a held Stairwell, says no rooms are revealed, and marks a Flee line that is no way out", () => {
    const held = boss();
    const state = lab(
      { stairwellFlee: "forbidden", stairwellStand: "stay" },
      { phase: "Turn Start", floorDeck: [labRoom()], heldRoom: held },
    );
    const table = renderTable(state);
    expect(table).toContain("Still facing (no rooms are revealed next turn): Lab Boss (stairwell)");
    expect(table).toContain("(cannot be Fled: not resolved; with no challenge met the room stays)");
    expect(moveHint(state)).toBe("flip — face Lab Boss again; no rooms are revealed");
  });

  it("marks last stand and a Down character who is out for the floor", () => {
    const state = lab(
      { lastStand: "deckAndDiscardEmpty", down: "outForFloor" },
      {
        phase: "Play",
        activeRoom: labRoom(),
        Red: player({ deck: [], discard: [], hand: [card("Shove")] }),
        Gray: player({ down: true, deck: pile("Duck Under", 3) }),
      },
    );
    const table = renderTable(state);
    expect(table).toMatch(/^Red: .*LAST STAND \(their cards cost nothing; a Flee puts them Down\)$/m);
    expect(table).toMatch(/^Gray: .*DOWN \(out for the rest of the floor\)$/m);
    expect(moveHint(state)).toContain("card Red Shove (cost 0)");
    expect(moveHint(state)).not.toContain("card Gray");
  });

  it("prints DOWN alone under the rulebook's rules", () => {
    const state = rig({ phase: "GameOver", Gray: player({ down: true }) });
    expect(renderTable(state)).toMatch(/^Gray: .*exhaust 0 {2}DOWN$/m);
  });
});
