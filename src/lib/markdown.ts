import type { User } from "./types";

export type Inline =
  | { type: "text"; text: string }
  | { type: "bold"; children: Inline[] }
  | { type: "italic"; children: Inline[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; text: string }
  | { type: "mention"; text: string; userId: string };

/** Only http(s) and mailto links are ever rendered as links. */
export function isSafeUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:)[^\s]+$/i.test(url.trim());
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Names that can be mentioned: full name or first name, case-insensitive. */
function mentionRegex(users: User[]): RegExp | null {
  const names = new Set<string>();
  for (const u of users) {
    names.add(u.name);
    const first = u.name.split(/\s+/)[0];
    if (first) names.add(first);
  }
  if (names.size === 0) return null;
  const alt = [...names].sort((a, b) => b.length - a.length).map(escapeRe).join("|");
  return new RegExp(`@(${alt})(?![\\p{L}\\p{N}_])`, "iu");
}

export function resolveMention(name: string, users: User[]): User | undefined {
  const n = name.toLowerCase();
  return users.find((u) => u.name.toLowerCase() === n) ?? users.find((u) => u.name.split(/\s+/)[0]!.toLowerCase() === n);
}

/** Ids of users mentioned with @Name in a body (deduplicated). */
export function findMentions(body: string, users: User[]): string[] {
  const re = mentionRegex(users);
  if (!re) return [];
  const g = new RegExp(re.source, "giu");
  const ids = new Set<string>();
  for (const m of body.matchAll(g)) {
    const u = resolveMention(m[1]!, users);
    if (u) ids.add(u.id);
  }
  return [...ids];
}

const MENTION = "@@MENTION@@";

export function parseInline(src: string, users: User[] = [], allowNested = true): Inline[] {
  const mention = mentionRegex(users);
  const parts = [
    "`([^`]+)`", // 1 code
    "\\*\\*(.+?)\\*\\*", // 2 bold
    "\\*([^*\\s](?:[^*]*[^*\\s])?)\\*", // 3 italic
    "\\[([^\\]]+)\\]\\(([^)\\s]+)\\)", // 4,5 link
    "(https?://[^\\s<>]+[^\\s<>.,;:!?)])", // 6 bare url
    mention ? `(${mention.source.replace(/\((?!\?)/g, "(?:")})` : `(${MENTION})`, // 7 mention
  ];
  const re = new RegExp(parts.join("|"), "giu");
  const out: Inline[] = [];
  let last = 0;
  const push = (t: string) => { if (t) out.push({ type: "text", text: t }); };
  for (const m of src.matchAll(re)) {
    push(src.slice(last, m.index));
    last = m.index! + m[0].length;
    if (m[1] !== undefined) out.push({ type: "code", text: m[1] });
    else if (m[2] !== undefined) out.push({ type: "bold", children: allowNested ? parseInline(m[2], users, false) : [{ type: "text", text: m[2] }] });
    else if (m[3] !== undefined) out.push({ type: "italic", children: allowNested ? parseInline(m[3], users, false) : [{ type: "text", text: m[3] }] });
    else if (m[4] !== undefined) {
      if (isSafeUrl(m[5]!)) out.push({ type: "link", href: m[5]!, text: m[4] });
      else push(m[0]);
    } else if (m[6] !== undefined) {
      out.push({ type: "link", href: m[6], text: m[6] });
    } else if (m[7] !== undefined && mention) {
      const u = resolveMention(m[7].slice(1), users);
      if (u) out.push({ type: "mention", text: m[7], userId: u.id });
      else push(m[7]);
    } else push(m[0]);
  }
  push(src.slice(last));
  return out;
}

/** Lines of inline nodes; each line break starts a new entry. */
export function parseMarkdown(body: string, users: User[] = []): Inline[][] {
  return body.replace(/\r\n?/g, "\n").split("\n").map((line) => parseInline(line, users));
}
