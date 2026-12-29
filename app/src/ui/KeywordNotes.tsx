/* What the keywords on a card mean, beside the card that prints them.
 *
 * `KeywordNotes` is the list a player sees, drawn by `Inspector` next to the
 * zoomed card. A screen reader gets the same words from the card itself:
 * `KeywordGlossary` holds every meaning once, out of sight, and each card points
 * at the ones it prints with `describedByKeywords`. */

import { KEYWORDS, keywordsOn, type Keyword } from "@content/keywords";
import type { Card, Room } from "@domain/types";
import { Inline } from "./Rulebook";

/** Past this many letters the notes are drawn wider, in two columns where there is room. */
const LONG = 620;

/** How many letters the notes hold, which says how much of the screen they need. */
export const lettersIn = (keywords: readonly Keyword[]): number =>
  keywords.reduce((sum, k) => sum + k.name.length + k.meaning.length, 0);

export function KeywordNotes({ keywords }: { readonly keywords: readonly Keyword[] }) {
  return (
    <div className={lettersIn(keywords) > LONG ? "keywords keywords--long" : "keywords"}>
      <dl>
        {keywords.map((k) => (
          <div key={k.id} className="keywords__entry">
            <dt>{k.name}</dt>
            <dd>
              <Inline text={k.meaning} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Every meaning, for the cards to point at. Drawn once on the page. */
export function KeywordGlossary() {
  return (
    <div hidden>
      {[...KEYWORDS.card, ...KEYWORDS.room.values()].map((k) => (
        <p key={k.id} id={k.id}>
          {k.name}: <Inline text={k.meaning} />
        </p>
      ))}
    </div>
  );
}

/** An `aria-describedby` for a card: its keywords' meanings, after `first` if it has a description of its own. */
export function describedByKeywords(item: Card | Room, first?: string): string | undefined {
  const ids = keywordsOn(item).map((k) => k.id);
  if (ids.length === 0) return undefined;
  return (first === undefined ? ids : [first, ...ids]).join(" ");
}
