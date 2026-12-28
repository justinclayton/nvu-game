/* The composition root. This is the one place that knows a browser is involved:
 * it asks infrastructure for a seed, builds a session out of the card content,
 * and hands it to the UI. No layer imports across the table here.
 */

import { StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";

import { openRunFile } from "@application/replay";
import { createSession } from "@application/session";
import { CARD_CONTENT } from "@content/index";
import { BASELINE_ID, hashForRuleset, rulesetById, rulesetFromHash, RULESETS, type BundledRuleset } from "@content/rulesets";
import { freshSeed } from "@infrastructure/seed";
import { readSimplified, writeSimplified } from "@infrastructure/settings";
import { App } from "@ui/App";
import type { RuleSetSetting } from "@ui/RuleSet";

const container = document.getElementById("root");
if (!container) throw new Error("index.html is missing #root");
const root: Root = createRoot(container);

const simplifiedSetting = () => ({ initial: readSimplified(), onChange: writeSimplified });

/* The rule set the table is under: a proposal bundled at build time
 * (design/lab/rulesets), or null for the rulebook and the card list alone.
 * The address names it as `#ruleset-<id>`, so a link opens the table under a
 * rule set and the lab page can embed one per frame. */
let ruleset: BundledRuleset | null = null;
/** A `#ruleset-<id>` the address asked for that this build does not have. */
let unknownRuleset: string | null = null;

const HASH_ID = /^#ruleset-(.*)$/;

/** Read the address: the rule set it names, or none; an id this table does not have is kept to say so. */
function readHash(): void {
  const named = rulesetFromHash(window.location.hash);
  ruleset = named && named.id !== BASELINE_ID ? named : null;
  const asked = HASH_ID.exec(window.location.hash)?.[1];
  unknownRuleset = named === null && asked !== undefined ? decodeURIComponent(asked) : null;
}

/** Make the address name the rule set in play, without adding a step to the browser's history. */
function writeHash(): void {
  const want = ruleset ? hashForRuleset(ruleset.id) : "";
  if (window.location.hash === want || (want === "" && !HASH_ID.test(window.location.hash))) return;
  window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${want}`);
}

const rulesetSetting = (): RuleSetSetting => ({
  current: ruleset ?? rulesetById(BASELINE_ID) ?? null,
  all: RULESETS,
  unknown: unknownRuleset,
  onChange: (id) => {
    const picked = rulesetById(id) ?? null;
    ruleset = picked && picked.id !== BASELINE_ID ? picked : null;
    unknownRuleset = null;
    writeHash();
    startFresh();
  },
});

function startFresh(): void {
  const session = createSession(freshSeed(), ruleset?.content ?? CARD_CONTENT, {
    simplified: readSimplified(),
    ...(ruleset ? { rules: ruleset.rules } : {}),
  });
  root.render(
    <StrictMode>
      <App
        session={session}
        onNewRun={startFresh}
        onOpenRun={startReplay}
        simplified={simplifiedSetting()}
        ruleset={rulesetSetting()}
      />
    </StrictMode>,
  );
}

/**
 * A run file (the `.json` export, or one the CLI or a bot wrote) opens as a
 * replay: the table at the seed, and a bar that steps through the recording.
 * A run recorded under a bundled rule set selects that rule set and replays
 * under it. A file that cannot be replayed leaves the table as it is, and the
 * reason comes back for the table to show.
 */
function startReplay(text: string): string | null {
  const opened = openRunFile(text, CARD_CONTENT, rulesetById);
  if (!opened.ok) return opened.reason;
  const recorded = opened.rulesetId === null ? null : (rulesetById(opened.rulesetId) ?? null);
  ruleset = recorded && recorded.id !== BASELINE_ID ? recorded : null;
  unknownRuleset = null;
  writeHash();
  root.render(
    <StrictMode>
      <App
        session={opened.replay.getState().session}
        onNewRun={startFresh}
        onOpenRun={startReplay}
        replay={opened.replay}
        simplified={simplifiedSetting()}
        ruleset={rulesetSetting()}
      />
    </StrictMode>,
  );
  return null;
}

/**
 * Dev only: `?fixture=<name>` opens the app already parked on a named state,
 * so a PR can carry a screenshot of a screen that otherwise takes several
 * turns of play to reach. The dynamic import, guarded by `import.meta.env.DEV`,
 * is what lets a production build tree-shake the loader and every fixture out.
 */
function startFromFixture(name: string): void {
  void import("./devFixtures").then(({ loadFixture, UnknownFixture }) => {
    const found = loadFixture(name);
    root.render(
      <StrictMode>
        {found.ok ? (
          <App session={found.session} onNewRun={startFresh} onOpenRun={startReplay} />
        ) : (
          <UnknownFixture requested={found.requested} fixtures={found.fixtures} />
        )}
      </StrictMode>,
    );
  });
}

function start(): void {
  if (import.meta.env.DEV) {
    const fixture = new URLSearchParams(window.location.search).get("fixture");
    if (fixture !== null) {
      startFromFixture(fixture);
      return;
    }
  }
  readHash();
  startFresh();
  // A link to another rule set, followed in the same tab, starts a run under it.
  window.addEventListener("hashchange", () => {
    const before = ruleset;
    readHash();
    if (ruleset !== before || unknownRuleset !== null) startFresh();
  });
}

start();
