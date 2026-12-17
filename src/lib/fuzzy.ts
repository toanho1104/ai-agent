/** Returns a score (higher is better) or -1 when `query` does not match `text`. Substring beats subsequence. */
export function fuzzyScore(query: string, text: string): number {
  const q = query.toLowerCase().trim(), t = text.toLowerCase();
  if (!q) return 0;
  const i = t.indexOf(q);
  if (i >= 0) return 1000 - i - (t.length - q.length) * 0.01 + (i === 0 ? 100 : 0);
  let pos = 0, gaps = 0;
  for (const ch of q) {
    const next = t.indexOf(ch, pos);
    if (next < 0) return -1;
    gaps += next - pos;
    pos = next + 1;
  }
  return Math.max(1, 500 - gaps);
}
