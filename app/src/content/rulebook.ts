/* The rulebook, as the web game shows it.
 *
 * `rulebook.md` is the one place the rules are written down. The build takes
 * its text in whole, so an edit there shows in the game with no other change.
 * Kept out of `index.ts`: only a page drawn by Vite can import a file as text,
 * and the CLI reads that index too.
 */

import { readRulebook } from "../../../tools/rulebook-blocks.mjs";
import source from "../../../rulebook.md?raw";

export const RULEBOOK = readRulebook(source);
