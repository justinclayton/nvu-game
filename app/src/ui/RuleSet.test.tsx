// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runData, type RunFile } from "@application/exportRun";
import { createSession, createSessionFrom } from "@application/session";
import { CARD_CONTENT } from "@content/index";
import { BASELINE_ID, rulesetById, RULESETS, type BundledRuleset } from "@content/rulesets";
import { lab, labRoom } from "@domain/__fixtures__/switches";
import { card, pile, player } from "@domain/__fixtures__/rig";
import { App } from "./App";
import type { RuleSetSetting } from "./RuleSet";

/* The table under a proposed rule set: the picker, the strip that says so,
 * the Stairwell slot, and the states a rule set adds to a character's side. */

afterEach(cleanup);

const noop = () => undefined;

/** A rule set made up for the test: today's cards, the Stairwell set aside and not to be Fled. */
const CHOSEN: BundledRuleset = {
  id: "test-chosen",
  title: "A test rule set",
  provenance: "A test.",
  base: { rules: "R46", cards: "C71" },
  hash: "aaaaaaaaaaaa",
  cardListId: "x",
  rules: { stairwell: "chosen", stairwellFlee: "forbidden", stairwellStand: "stay" },
  content: CARD_CONTENT,
  overrides: [{ op: "set", target: "Crowbar", source: "#361", why: null, changes: ["count: 5 -> 2"] }],
};

const baseline = (): BundledRuleset => {
  const found = rulesetById(BASELINE_ID);
  if (!found) throw new Error("no baseline rule set is bundled");
  return found;
};

const setting = (current: BundledRuleset, onChange: (id: string) => void = noop): RuleSetSetting => ({
  current,
  all: [baseline(), CHOSEN],
  onChange,
});

const underChosen = () => createSession(10006, CHOSEN.content, { simplified: true, rules: CHOSEN.rules });

describe("the rule-set picker", () => {
  it("lists the bundled rule sets and starts a run under the one picked", () => {
    const onChange = vi.fn();
    render(<App session={createSession(7, CARD_CONTENT)} onNewRun={noop} onOpenRun={() => null} ruleset={setting(baseline(), onChange)} />);
    const picker = screen.getByRole("combobox", { name: /Rule set/ });
    expect(within(picker).getAllByRole("option").map((o) => o.getAttribute("value"))).toEqual([BASELINE_ID, "test-chosen"]);
    expect((picker as HTMLSelectElement).value).toBe(BASELINE_ID);
    fireEvent.change(picker, { target: { value: "test-chosen" } });
    expect(onChange).toHaveBeenCalledWith("test-chosen");
  });

  it("is not drawn when the table is told of no rule sets, and shows no strip for today's rules", () => {
    render(<App session={createSession(7, CARD_CONTENT)} onNewRun={noop} onOpenRun={() => null} />);
    expect(screen.queryByRole("combobox", { name: /Rule set/ })).toBeNull();
    cleanup();
    render(<App session={createSession(7, CARD_CONTENT)} onNewRun={noop} onOpenRun={() => null} ruleset={setting(baseline())} />);
    expect(screen.queryByText("PROPOSED rule set")).toBeNull();
    expect(document.querySelector('[data-slot="stairwell"]')).toBeNull();
  });

  it("offers every rule set bundled at build time, the baseline first", () => {
    expect(RULESETS[0]?.id).toBe(BASELINE_ID);
    expect(RULESETS.length).toBeGreaterThan(1);
  });
});

describe("the PROPOSED strip", () => {
  it("is on screen under a proposed rule set, with what differs from the rulebook", () => {
    render(<App session={underChosen()} onNewRun={noop} onOpenRun={() => null} ruleset={setting(CHOSEN)} />);
    expect(screen.getByText("PROPOSED rule set")).toBeDefined();
    expect(screen.getByText("A test rule set")).toBeDefined();
    const panel = screen.getByRole("region", { name: "What this rule set changes", hidden: true });
    expect(panel.textContent).toContain("PROPOSED — not a ruling");
    expect(panel.textContent).toContain("A floor's Stairwell is not shuffled into its Floor deck.");
    expect(panel.textContent).toContain("You cannot Flee a Stairwell.");
    expect(panel.textContent).toContain("Crowbar");
    expect(panel.textContent).toContain("count: 5 -> 2");
  });

  it("says so when the address asked for a rule set this table does not have", () => {
    render(
      <App session={createSession(7, CARD_CONTENT)} onNewRun={noop} onOpenRun={() => null} ruleset={{ ...setting(baseline()), unknown: "nope" }} />,
    );
    expect(screen.getByRole("alert").textContent).toContain("No rule set “nope” is bundled with this table.");
  });

  it("stamps the rule set into the run file the table exports", () => {
    // What ExportControls hands the exporter under a proposal (the download itself is the browser's).
    const file = JSON.parse(runData(underChosen().getState(), new Date(0), undefined, CHOSEN).text) as RunFile;
    expect(file.ruleset).toEqual({ id: "test-chosen", hash: "aaaaaaaaaaaa", options: CHOSEN.rules });
  });
});

describe("the Stairwell slot", () => {
  it("draws the set-aside Stairwell, and going to it is a click on the card or the button", () => {
    const session = underChosen();
    render(<App session={session} onNewRun={noop} onOpenRun={() => null} ruleset={setting(CHOSEN)} />);
    const [aside] = session.getState().state.stairwells;
    if (!aside) throw new Error("no Stairwell was set aside");
    expect(screen.getByText("Stairwell · set aside")).toBeDefined();
    expect(document.querySelectorAll('[data-zone="stairwell"]')).toHaveLength(1);
    expect(screen.getByRole("button", { name: `Go to the Stairwell: ${aside.name}` })).toBeDefined();

    fireEvent.click(screen.getByTitle(`Go to the Stairwell: ${aside.name}`));
    expect(session.getState().state.activeRoom?.id).toBe(aside.id);
    expect(document.querySelectorAll('[data-zone="stairwell"]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-zone="room"]')).toHaveLength(1);
    expect(screen.getByText(/Cannot be Fled: meet no challenge and you face the room again next turn\./)).toBeDefined();
  });

  it("keeps a Stairwell that was not beaten in the slot as the one still faced", () => {
    const session = underChosen();
    render(<App session={session} onNewRun={noop} onOpenRun={() => null} ruleset={setting(CHOSEN)} />);
    const [aside] = session.getState().state.stairwells;
    if (!aside) throw new Error("no Stairwell was set aside");
    fireEvent.click(screen.getByRole("button", { name: `Go to the Stairwell: ${aside.name}` }));
    fireEvent.click(screen.getByRole("button", { name: "End Turn" }));
    expect(session.getState().state.heldRoom?.id).toBe(aside.id);
    expect(screen.getByText("Still facing")).toBeDefined();
    expect(document.querySelectorAll('[data-zone="stairwell"]')).toHaveLength(1);
    // The held Stairwell is not a card to click: the next turn's flip faces it again.
    expect(screen.queryByTitle(`Go to the Stairwell: ${aside.name}`)).toBeNull();
    expect(screen.getByRole("button", { name: "Start Next Turn" }).hasAttribute("disabled")).toBe(false);
  });
});

describe("a character's side under a rule set", () => {
  it("says last stand, and Down for the rest of the floor", () => {
    const state = lab(
      { lastStand: "deckAndDiscardEmpty", down: "outForFloor" },
      {
        phase: "Play",
        activeRoom: labRoom(),
        Red: player({ deck: [], discard: [], hand: [card("Shove")] }),
        Gray: player({ down: true, deck: pile("Duck Under", 3) }),
      },
    );
    render(<App session={createSessionFrom(state)} onNewRun={noop} onOpenRun={() => null} />);
    expect(screen.getByText("Last stand").className).toContain("status--last-stand");
    expect(screen.getByText("Down · out for the floor").className).toContain("status--down");
    // In last stand the card is free: one click plays it, with nothing to pay.
    expect(screen.getByTitle("Play Shove (costs 0)")).toBeDefined();
  });

  it("says Standing and Down under the rulebook's rules, as before", () => {
    const state = lab({}, { phase: "GameOver", outcome: "Defeat", Gray: player({ down: true }) });
    render(<App session={createSessionFrom(state)} onNewRun={noop} onOpenRun={() => null} />);
    expect(screen.getByText("Standing")).toBeDefined();
    expect(screen.getByText("Down").className).toContain("status--down");
  });
});
