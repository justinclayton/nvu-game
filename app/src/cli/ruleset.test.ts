/* A run under a rule set, through the real launcher: what a source-blind
 * playtester types. Each call is a process, so the calls are few. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import type { RunFile } from "@application/exportRun";
import { RULES_VERSION, CARDS_VERSION } from "@content/index";

const NVU = fileURLToPath(new URL("../../../bin/nvu", import.meta.url));

let cwd: string;
let chosen: string;

function nvu(...args: string[]): { readonly status: number; readonly output: string } {
  try {
    return { status: 0, output: execFileSync(NVU, args, { cwd, encoding: "utf8" }) };
  } catch (error) {
    const e = error as { readonly status: number; readonly stdout: string };
    return { status: e.status, output: e.stdout };
  }
}

beforeAll(() => {
  cwd = mkdtempSync(join(tmpdir(), "nvu-ruleset-"));
  chosen = join(cwd, "tmp-chosen.yaml");
  writeFileSync(
    chosen,
    [
      "id: tmp-chosen",
      'title: "A test rule set: the Stairwell is set aside"',
      "status: proposed",
      `base: { rules: ${RULES_VERSION}, cards: ${CARDS_VERSION} }`,
      "provenance: A test file.",
      "",
      "rules:",
      "  stairwell: chosen",
      "",
      "cards: []",
      "",
    ].join("\n"),
  );
});

describe("bin/nvu rules", () => {
  it("prints what gs361 changes, marked as a proposal", () => {
    const { status, output } = nvu("rules", "--ruleset", "gs361");
    expect(status).toBe(0);
    const lines = output.split("\n");
    expect(lines[0]).toBe("PROPOSED — not a ruling");
    expect(output).toContain("RULES: no change. Every rule is the rulebook's.");
    expect(output).toContain("Pocket Dynamo (removed from the card list; source #361): x3 -> (removed)");
    expect(output).toContain("cost: 2 -> 1");
    expect(output).not.toContain("8 -> 8");
  });

  it("writes a rule option as the rule a player follows", () => {
    const { status, output } = nvu("rules", "--ruleset", chosen);
    expect(status).toBe(0);
    expect(output).toContain("[Setup, Floor deck] A floor's Stairwell is not shuffled into its Floor deck.");
  });

  it("refuses a rule set that is not there", () => {
    const { status, output } = nvu("rules", "--ruleset", "no-such-set");
    expect(status).toBe(64);
    expect(output).toContain("No rule set at");
  });
});

describe("bin/nvu card --ruleset", () => {
  it("prints the card as the rule set has it", () => {
    const { output } = nvu("card", "Cutting Torch", "--ruleset", "gs361");
    expect(output).toContain("As rule set gs361 has it. PROPOSED — not a ruling.");
    expect(output).toContain("Cutting Torch [cost 1; Oomph 8; Good Stuff]");
    expect(nvu("card", "Pocket Dynamo", "--ruleset", "gs361").status).toBe(1);
  });
});

describe("bin/nvu play under a rule set", () => {
  it("starts under gs361, records it, continues by id, and replays", () => {
    const started = nvu("play", "new", "--seed", "10003", "--ruleset", "gs361");
    expect(started.status).toBe(0);
    expect(started.output).toContain("Rule set gs361 (hash ");
    expect(started.output).toContain("PROPOSED — not a ruling");
    const path = join(cwd, "runs", "10003.json");
    const file = JSON.parse(readFileSync(path, "utf8")) as RunFile;
    expect(file.ruleset?.id).toBe("gs361");
    expect(file.cards).not.toBe(undefined);

    expect(nvu("play", "flip").status).toBe(0);
    const replayed = nvu("replay", path, "--quiet");
    expect(replayed.status).toBe(0);
    expect(replayed.output).toContain("under rule set gs361");

    // The same file, claiming another version of the rule set, is refused everywhere.
    const tampered = join(cwd, "tampered.json");
    writeFileSync(tampered, JSON.stringify({ ...file, ruleset: { ...file.ruleset, hash: "000000000000" } }));
    const refused = nvu("replay", tampered);
    expect(refused.status).toBe(2);
    expect(refused.output).toContain("was recorded under rule set gs361 (hash 000000000000); this is rule set gs361");
    expect(nvu("play", "show", "--run", tampered).status).toBe(2);
  });

  it("goes to a set-aside Stairwell by name, and needs the rule set's file again when it is not in the lab's folder", () => {
    const started = nvu("play", "new", "--seed", "10004", "--ruleset", chosen);
    expect(started.output).toContain("Set aside: ");
    expect(started.output).toContain("stairwell — go to ");

    const without = nvu("play", "stairwell");
    expect(without.status).toBe(2);
    expect(without.output).toContain("Pass the rule set's file with --ruleset FILE.");

    const went = nvu("play", "stairwell", "--ruleset", chosen);
    expect(went.status).toBe(0);
    expect(went.output).toContain("You are in: ");
    expect(went.output).toMatch(/Room: .* \(stairwell\)/);

    const again = nvu("play", "stairwell", "--ruleset", chosen);
    expect(again.status).toBe(1);
    expect(again.output).toContain("Refused: ");
  });

  it("refuses the stairwell move under the rulebook's rules", () => {
    nvu("play", "new", "--seed", "10005");
    const refused = nvu("play", "stairwell");
    expect(refused.status).toBe(1);
    expect(refused.output).toContain("The Stairwell is in the Floor deck under these rules");
  });
});
