import type { User } from "./types";

export type Inline =
  | { t: "text"; v: string }
  | { t: "bold" | "italic"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; v: string }
  | { t: "mention"; v: string }
  | { t: "br" };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const isSafeUrl = (u: string) => /^(https?:\/\/|mailto:)/i.test(u.trim());

/** Names that can follow "@": full names and first names, longest first. */
function mentionNames(users: User[]) {
  const names = new Set<string>();
  for (const u of users) { names.add(u.name); names.add(u.name.split(/\s+/)[0]!); }
  return [...names].filter(Boolean).sort((a, b) => b.length - a.length);
}

/** Users mentioned in a body, by "@Full Name" or "@First". */
export function findMentions(body: string, users: User[]): User[] {
  const lower = body.toLowerCase();
  return users.filter((u) => [u.name, u.name.split(/\s+/)[0]!].some((n) => new RegExp(`@${esc(n.toLowerCase())}(?![\\p{L}\\p{N}])`, "u").test(lower)));
}

/** Parses a safe markdown subset into tokens. Never produces HTML; the UI renders tokens as React nodes. */
export function parseMarkdown(src: string, users: User[] = []): Inline[] {
  const names = mentionNames(users);
  const mention = names.length ? `|@(${names.map(esc).join("|")})(?![\\p{L}\\p{N}])` : "";
  const re = () => new RegExp(`\`([^\`]+)\`|\\*\\*(.+?)\\*\\*|\\*(.+?)\\*|\\[([^\\]]+)\\]\\(([^)\\s]+)\\)${mention}`, "gu");
  const inline = (text: string): Inline[] => {
    const out: Inline[] = [];
    let last = 0;
    for (const m of text.matchAll(re())) {
      if (m.index > last) out.push({ t: "text", v: text.slice(last, m.index) });
      if (m[1] !== undefined) out.push({ t: "code", v: m[1] });
      else if (m[2] !== undefined) out.push({ t: "bold", c: inline(m[2]) });
      else if (m[3] !== undefined) out.push({ t: "italic", c: inline(m[3]) });
      else if (m[4] !== undefined) out.push(isSafeUrl(m[5]!) ? { t: "link", href: m[5]!.trim(), v: m[4] } : { t: "text", v: m[0] });
      else out.push({ t: "mention", v: `@${m[6]}` });
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push({ t: "text", v: text.slice(last) });
    return out;
  };
  const out: Inline[] = [];
  src.split(/\r?\n/).forEach((line, i) => {
    if (i > 0) out.push({ t: "br" });
    out.push(...inline(line));
  });
  return out;
}
