/** Subsequence fuzzy score; null when no match. Higher is better. */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.toLowerCase().replace(/\s+/g, "");
  const t = text.toLowerCase();
  if (!q) return 0;
  const idx = t.indexOf(q);
  if (idx >= 0) return 1000 - idx - (t.length - q.length) * 0.1;
  let ti = 0;
  let score = 0;
  let prev = -2;
  for (const ch of q) {
    const f = t.indexOf(ch, ti);
    if (f < 0) return null;
    score += f === prev + 1 ? 5 : 1;
    prev = f;
    ti = f + 1;
  }
  return score;
}
