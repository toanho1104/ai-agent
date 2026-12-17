import type { ID, User } from "./types";

const isWord = (c: string | undefined) => !!c && /[\p{L}\p{N}_]/u.test(c);

/** Ids of members mentioned as `@Full Name` or `@FirstName` (case-insensitive, longest first). */
export function extractMentions(body: string, members: User[]): ID[] {
  const cands: Array<{ key: string; id: ID }> = [];
  for (const m of members) {
    const full = m.name.trim().toLowerCase();
    if (full) cands.push({ key: full, id: m.id });
    const first = full.split(/\s+/)[0];
    if (first && first !== full) cands.push({ key: first, id: m.id });
  }
  cands.sort((a, b) => b.key.length - a.key.length);
  // Blank out fenced and inline code (keeping offsets) so `@Name` in code is not a mention.
  const blank = (m: string) => " ".repeat(m.length);
  const lower = body.replace(/```[\s\S]*?(```|$)/g, blank).replace(/`[^`\n]*`/g, blank).toLowerCase();
  const found: ID[] = [];
  for (let i = 0; i < lower.length; i++) {
    if (lower[i] !== "@" || isWord(lower[i - 1])) continue;
    const hit = cands.find((c) => lower.startsWith(c.key, i + 1) && !isWord(lower[i + 1 + c.key.length]));
    if (hit) {
      if (!found.includes(hit.id)) found.push(hit.id);
      i += hit.key.length;
    }
  }
  return found;
}
