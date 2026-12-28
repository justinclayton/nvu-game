/* Default rules are today's game: a whole run of the shipped greedy policy is
 * the same, command for command and state for state, whether the run names no
 * rules or names `DEFAULT_RULES` outright (domain/rules.ts). */

import { describe, expect, it } from "vitest";
import { CARD_CONTENT } from "@content/index";
import { DEFAULT_RULES } from "@domain/rules";
import { greedyPolicy, randomPolicy } from "./policy";
import { simulate } from "./run";

describe("default rules", () => {
  it.each([10001, 10002, 10003, 10004, 10005])(
    "seed %i: the greedy policy plays the same game with and without explicit default rules",
    (seed) => {
      const bare = simulate(seed, greedyPolicy, CARD_CONTENT);
      const explicit = simulate(seed, greedyPolicy, CARD_CONTENT, { rules: DEFAULT_RULES });
      const empty = simulate(seed, greedyPolicy, CARD_CONTENT, { rules: {} });
      expect(explicit.commands).toEqual(bare.commands);
      expect(explicit.final).toEqual(bare.final);
      expect(empty.commands).toEqual(bare.commands);
      expect(empty.final).toEqual(bare.final);
      expect(bare.commandCount).toBeGreaterThan(50);
    },
  );

  it.each([10006, 10007, 10008])("seed %i: so does random play", (seed) => {
    const bare = simulate(seed, randomPolicy, CARD_CONTENT);
    const explicit = simulate(seed, randomPolicy, CARD_CONTENT, { rules: DEFAULT_RULES });
    expect(explicit.commands).toEqual(bare.commands);
    expect(explicit.final).toEqual(bare.final);
  });
});
