/** Subsequence fuzzy match. Returns null when no match, otherwise a score (higher is better). */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();
  const idx = t.indexOf(q);
  if (idx >= 0) return 1000 - idx - (t.length - q.length) * 0.1 + (idx === 0 ? 50 : 0);
  let ti = 0;
  let score = 0;
  let last = -2;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found < 0) return null;
    score += found === last + 1 ? 5 : 1;
    last = found;
    ti = found + 1;
  }
  return score;
}
