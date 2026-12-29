import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { createPlayer, parsePlayerSpec } from "./players";

describe("the lab's players", () => {
  it("has `holder`, with its budgets as levels", () => {
    expect(createPlayer(parsePlayerSpec("holder"), CARD_CONTENT, {}).name).toBe("holder");
    expect(createPlayer(parsePlayerSpec("holder:fast"), CARD_CONTENT, {}).name).toBe("holder");
    expect(() => createPlayer(parsePlayerSpec("holder:nope"), CARD_CONTENT, {})).toThrow(/no level/);
  });
});
