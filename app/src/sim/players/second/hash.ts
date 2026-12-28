/* Small hashes of card names, so a heap of cards or a pile in order can be
 * compared as one short string instead of a sorted list. Two copies of a card
 * hash alike, which is what lets the planner treat them as one card. */

const known = new Map<string, number>();

/** FNV-1a over the name, 32 bits. */
export function nameHash(name: string): number {
  const found = known.get(name);
  if (found !== undefined) return found;
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h >>>= 0;
  known.set(name, h);
  return h;
}

/** A heap as two sums, so heaps can be added together. */
export interface HeapSum {
  readonly n: number;
  readonly a: number;
  readonly b: number;
}

type Named = { readonly name: string };

const sums = new WeakMap<readonly Named[], HeapSum>();

/** The sums of a pile. Piles are immutable and shared between states, so each is summed once. */
export function heapSum(cards: readonly Named[]): HeapSum {
  const found = sums.get(cards);
  if (found) return found;
  let a = 0;
  let b = 0;
  for (const card of cards) {
    const h = nameHash(card.name);
    a += h;
    b += Math.imul(h ^ (h >>> 15), 0x9e3779b1) >>> 0;
  }
  const sum = { n: cards.length, a, b };
  sums.set(cards, sum);
  return sum;
}

export const addSums = (x: HeapSum, y: HeapSum): HeapSum => ({ n: x.n + y.n, a: x.a + y.a, b: x.b + y.b });

export const sumKey = (s: HeapSum): string => `${String(s.n)}.${s.a.toString(36)}.${s.b.toString(36)}`;

/** A heap: the same string for the same cards in any order. */
export const heapKey = (cards: readonly Named[]): string => sumKey(heapSum(cards));

const orders = new WeakMap<readonly Named[], string>();

/** A pile in order: the same string only for the same cards in the same order. */
export function orderKey(cards: readonly Named[]): string {
  const found = orders.get(cards);
  if (found) return found;
  let a = 0x811c9dc5;
  let b = 0x9e3779b1;
  for (const card of cards) {
    const h = nameHash(card.name);
    a = Math.imul(a ^ h, 0x01000193);
    b = (Math.imul(b, 31) + h) | 0;
  }
  const key = `${String(cards.length)}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
  orders.set(cards, key);
  return key;
}
