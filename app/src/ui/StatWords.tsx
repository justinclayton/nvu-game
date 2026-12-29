/* The words Oomph and Scramble, bold and each in its own colour wherever the
 * game prints them: on cards, in the room's brief, in the log and in the
 * rulebook. `table.css` holds the colours, one pair for card stock and one for
 * the dark table. */

import type { Stat } from "@domain/types";

const isStat = (part: string): part is Stat => part === "Oomph" || part === "Scramble";

const parts = (text: string): readonly string[] => text.split(/\b(Oomph|Scramble)\b/);

const classOf = (stat: Stat): string => `stat-word stat-word--${stat.toLowerCase()}`;

export function StatWords({ text }: { readonly text: string }) {
  return parts(text).map((part, i) =>
    isStat(part) ? (
      <span key={i} className={classOf(part)}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** The same, as DOM nodes, for the log, which draws its lines outside React. */
export function statWordNodes(text: string): readonly (string | HTMLElement)[] {
  return parts(text).map((part) => {
    if (!isStat(part)) return part;
    const word = document.createElement("span");
    word.className = classOf(part);
    word.textContent = part;
    return word;
  });
}
