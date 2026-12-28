/* Rank agreement between two gradings of the same items. */

/** Ranks from 1, ties sharing the mean of the places they take. */
export function ranks(values: readonly number[]): readonly number[] {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const out = new Array<number>(values.length).fill(0);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && order[j + 1]?.v === order[i]?.v) j += 1;
    const shared = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) {
      const at = order[k];
      if (at) out[at.i] = shared;
    }
    i = j + 1;
  }
  return out;
}

/** Spearman's rank correlation, ties allowed; null when either side does not vary. */
export function spearman(a: readonly number[], b: readonly number[]): number | null {
  if (a.length !== b.length || a.length < 2) return null;
  const ra = ranks(a);
  const rb = ranks(b);
  const mean = (xs: readonly number[]): number => xs.reduce((x, y) => x + y, 0) / xs.length;
  const ma = mean(ra);
  const mb = mean(rb);
  let cov = 0;
  let va = 0;
  let vb = 0;
  for (let i = 0; i < ra.length; i += 1) {
    const da = (ra[i] ?? 0) - ma;
    const db = (rb[i] ?? 0) - mb;
    cov += da * db;
    va += da * da;
    vb += db * db;
  }
  return va === 0 || vb === 0 ? null : cov / Math.sqrt(va * vb);
}

export interface Disagreement {
  readonly higher: string;
  readonly lower: string;
}

/**
 * Every pair the first grading orders strictly one way and the second orders
 * strictly the other way. `higher` is the item the first grading puts above.
 */
export function discordantPairs(ids: readonly string[], first: readonly number[], second: readonly number[]): readonly Disagreement[] {
  const out: Disagreement[] = [];
  for (let i = 0; i < ids.length; i += 1) {
    for (let j = 0; j < ids.length; j += 1) {
      const fi = first[i];
      const fj = first[j];
      const si = second[i];
      const sj = second[j];
      if (fi === undefined || fj === undefined || si === undefined || sj === undefined) continue;
      if (fi > fj && si < sj) out.push({ higher: ids[i] ?? "", lower: ids[j] ?? "" });
    }
  }
  return out;
}
