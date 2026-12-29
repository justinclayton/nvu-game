/* The player's own randomness: numbers drawn from its seed and a label.
 *
 * A label gives the same number every time it is asked for within one turn,
 * so a plan thought through again after the first card is played comes out
 * the same way, the way a person who has made up their mind keeps going.
 */

import { nextRandom, shuffle } from "@domain/rng";
import type { Rng } from "../../rng";

/** FNV-1a over the label, folded into the seed. */
export function mix(rng: Rng, label: string): Rng {
  let h = (rng ^ 0x811c9dc5) | 0;
  for (let i = 0; i < label.length; i++) {
    h ^= label.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h | 0;
}

/** A number in [0, 1) for this label. */
export function uniform(rng: Rng, label: string): number {
  const [, s] = nextRandom(mix(rng, label));
  return nextRandom(s)[0];
}

/** A standard normal draw for this label (Box-Muller). */
export function gaussian(rng: Rng, label: string): number {
  const [a, s1] = nextRandom(mix(rng, label));
  const [b, s2] = nextRandom(s1);
  const [c] = nextRandom(s2);
  // The first draw after a mix is weakly spread; use the second and third.
  void a;
  return Math.sqrt(-2 * Math.log(Math.max(b, 1e-12))) * Math.cos(2 * Math.PI * c);
}

export function shuffled<T>(items: readonly T[], rng: Rng, label: string): readonly T[] {
  return shuffle(items, mix(rng, label))[0];
}

/** The seed moved on, for the next turn's thinking. */
export const advance = (rng: Rng): Rng => nextRandom(rng)[1];
