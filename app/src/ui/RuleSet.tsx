/* The rule set a table is played under: the picker in the header, and the
 * strip that says, for as long as the game is on screen, that these are not
 * the rulebook's rules.
 *
 * A rule set is a proposal (design/lab/rulesets/<id>.yaml), never a ruling.
 * The sentences are the ones `bin/nvu rules` prints (application/rulesText.ts).
 */

import { createContext, useContext } from "react";

import { PROPOSED_MARK, ruleSetDifferences } from "@application/rulesText";
import { BASELINE_ID, type BundledRuleset } from "@content/rulesets";

/** What the composition root tells the table about rule sets. Left out, the table offers none. */
export interface RuleSetSetting {
  /** The rule set this run is under; null for the rulebook and the card list alone. */
  readonly current: BundledRuleset | null;
  readonly all: readonly BundledRuleset[];
  /** A rule set the address asked for that this table does not have; the table says so. */
  readonly unknown?: string | null | undefined;
  /** Start a new run under the rule set with this id. */
  readonly onChange: (id: string) => void;
}

const RuleSetContext = createContext<BundledRuleset | null>(null);

export const RuleSetProvider = RuleSetContext.Provider;

/** The rule set the run on the table is under, for a component that writes a run file. Null for none. */
export const useRuleSet = (): BundledRuleset | null => useContext(RuleSetContext);

/** A rule set that changes nothing is today's game: no strip, and no stamp in a run file. */
export const isProposal = (ruleset: BundledRuleset | null): ruleset is BundledRuleset =>
  ruleset !== null && (ruleset.id !== BASELINE_ID || Object.keys(ruleset.rules).length > 0 || ruleset.overrides.length > 0);

export function RuleSetPicker({ setting }: { readonly setting: RuleSetSetting }) {
  return (
    <label
      className="debug-toggle ruleset-picker"
      title="Start a new run under a proposed rule set. A rule set is a proposal, not a ruling."
    >
      Rule set
      <select
        value={setting.current?.id ?? BASELINE_ID}
        onChange={(e) => {
          setting.onChange(e.target.value);
        }}
      >
        {setting.all.map((r) => (
          <option key={r.id} value={r.id} title={r.title}>
            {r.id === BASELINE_ID ? "Today's rules" : r.id}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Always on screen under a proposed rule set: its name, and a panel of what differs from the rulebook. */
export function RuleSetStrip({ ruleset }: { readonly ruleset: BundledRuleset }) {
  const { rules, cards } = ruleSetDifferences(ruleset);
  return (
    <details className="ruleset-strip">
      <summary>
        <span className="ruleset-strip__mark">PROPOSED rule set</span>
        <span className="ruleset-strip__title">{ruleset.title}</span>
        <span className="ruleset-strip__more">
          {rules.length} rule {rules.length === 1 ? "difference" : "differences"}, {cards.length} card{" "}
          {cards.length === 1 ? "change" : "changes"} · what differs
        </span>
      </summary>
      <div className="ruleset-strip__panel" role="region" aria-label="What this rule set changes">
        <p className="ruleset-strip__note">
          {PROPOSED_MARK}. Rule set <b>{ruleset.id}</b>, read against rulebook {ruleset.base.rules} and card list{" "}
          {ruleset.base.cards} (hash {ruleset.hash}). Everything not listed is played as the rulebook and the card
          list say.
        </p>
        <h3>Rules</h3>
        {rules.length === 0 ? (
          <p>No change. Every rule is the rulebook&apos;s.</p>
        ) : (
          <ol>
            {rules.map((d, i) => (
              <li key={i}>
                <span className="ruleset-strip__where">{d.where}</span> {d.text}
              </li>
            ))}
          </ol>
        )}
        <h3>Cards</h3>
        {cards.length === 0 ? (
          <p>No change. Every card is as the card list prints it.</p>
        ) : (
          <ol>
            {cards.map((c, i) => (
              <li key={i}>
                <b>{c.target}</b> <span className="ruleset-strip__where">source {c.source}</span>{" "}
                {c.changes.length === 0 ? "nothing printed on the card changes" : c.changes.join("; ")}
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  );
}
