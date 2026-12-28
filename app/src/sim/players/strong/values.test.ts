import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { createInitialState, mintCard } from "@domain/setup";
import { WorthTable } from "./values";

const [start] = createInitialState(1, CARD_CONTENT);

function face(name: string): (typeof CARD_CONTENT.cards)[number] {
  const found = CARD_CONTENT.cards.find((c) => c.name === name);
  if (!found) throw new Error(`no card named ${name}`);
  return found;
}

describe("what a card is worth", () => {
  it("measures a card that grows with the turn at more than it shows when played cold", () => {
    // "Scramble equal to 2 times the number of cards Red has played this turn": nothing on an empty table.
    const worth = new WorthTable().of(start, mintCard(face("In Step"), 900));
    expect(worth.scramble).toBeGreaterThan(3);
  });

  it("counts the cards a card draws over the whole turn, not only when it lands", () => {
    // "Every time you play a card this turn (including this one), Gray may draw a card."
    const worth = new WorthTable().of(start, mintCard(face("Set 'Em Up"), 901));
    expect(worth.draws).toBeGreaterThan(2);
  });

  it("reads a plain card as what it prints", () => {
    const shove = face("Shove");
    const worth = new WorthTable().of(start, mintCard(shove, 902));
    expect(worth.oomph).toBeCloseTo(shove.oomph, 5);
    expect(worth.cost).toBeCloseTo(shove.cost, 5);
    expect(worth.draws).toBeCloseTo(0, 5);
  });

  it("measures a changed card as what it now is", () => {
    const table = new WorthTable();
    const shove = mintCard(face("Shove"), 903);
    const before = table.of(start, shove).oomph;
    expect(table.of(start, { ...shove, oomph: shove.oomph + 5 }).oomph).toBeCloseTo(before + 5, 5);
  });
});
