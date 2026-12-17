/** Subsequence match. null = no match; higher = better. */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();
  let score = 0;
  let ti = 0;
  let prev = -2;
  for (let qi = 0; qi < q.length; qi++) {
    const idx = t.indexOf(q[qi], ti);
    if (idx === -1) return null;
    let s = 1;
    if (idx === prev + 1) s += 5; // consecutive
    if (idx === 0) s += 8; // prefix
    else if (/[\s\-_/.]/.test(t[idx - 1])) s += 4; // word start
    score += s;
    prev = idx;
    ti = idx + 1;
  }
  if (t.startsWith(q)) score += 10;
  else if (t.includes(q)) score += 3;
  return score - Math.min(prev, 50) * 0.01 - (t.length - q.length) * 0.001;
}

export function fuzzyFilter<T>(items: T[], query: string, text: (t: T) => string): T[] {
  if (!query.trim()) return items;
  return items
    .map((item, i) => ({ item, i, s: fuzzyScore(query, text(item)) }))
    .filter((x): x is { item: T; i: number; s: number } => x.s !== null)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.item);
}
