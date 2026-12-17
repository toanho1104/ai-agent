import type { User } from "./types";

export type MdNode =
  | { type: "text"; text: string }
  | { type: "bold"; children: MdNode[] }
  | { type: "italic"; children: MdNode[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; children: MdNode[] }
  | { type: "mention"; text: string; userId: string }
  | { type: "br" };

export function isSafeUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(url.trim());
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Find a user mentioned at the start of `s` (which begins right after "@"). Longest name wins. */
function matchMention(s: string, users: User[]): { user: User; len: number } | null {
  let best: { user: User; len: number } | null = null;
  for (const u of users) {
    for (const name of [u.name, u.name.split(/\s+/)[0]!]) {
      if (!name) continue;
      const m = new RegExp(`^${escapeRe(name)}(?![\\p{L}\\p{N}_])`, "iu").exec(s);
      if (m && (!best || m[0].length > best.len)) best = { user: u, len: m[0].length };
    }
  }
  return best;
}

export function findMentions(body: string, users: User[]): User[] {
  const found = new Map<string, User>();
  for (let i = 0; i < body.length; i++) {
    if (body[i] === "@" && (i === 0 || /[\s(]/.test(body[i - 1]!))) {
      const m = matchMention(body.slice(i + 1), users);
      if (m) found.set(m.user.id, m.user);
    }
  }
  return [...found.values()];
}

function parseInline(s: string, users: User[]): MdNode[] {
  const out: MdNode[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ type: "text", text: buf });
    buf = "";
  };
  let i = 0;
  while (i < s.length) {
    const rest = s.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^`([^`\n]+)`/.exec(rest))) {
      flush();
      out.push({ type: "code", text: m[1]! });
      i += m[0].length;
    } else if ((m = /^\*\*([^\n]+?)\*\*/.exec(rest))) {
      flush();
      out.push({ type: "bold", children: parseInline(m[1]!, users) });
      i += m[0].length;
    } else if ((m = /^\*([^*\n]+)\*/.exec(rest))) {
      flush();
      out.push({ type: "italic", children: parseInline(m[1]!, users) });
      i += m[0].length;
    } else if ((m = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(rest))) {
      flush();
      if (isSafeUrl(m[2]!)) out.push({ type: "link", href: m[2]!, children: parseInline(m[1]!, users) });
      else out.push({ type: "text", text: m[1]! });
      i += m[0].length;
    } else if ((m = /^https?:\/\/[^\s<>()]+/i.exec(rest))) {
      flush();
      const url = m[0].replace(/[.,;:!?]+$/, "");
      out.push({ type: "link", href: url, children: [{ type: "text", text: url }] });
      i += url.length;
    } else if (s[i] === "@" && (i === 0 || /[\s(]/.test(s[i - 1]!))) {
      const mm = matchMention(rest.slice(1), users);
      if (mm) {
        flush();
        out.push({ type: "mention", text: "@" + rest.slice(1, 1 + mm.len), userId: mm.user.id });
        i += 1 + mm.len;
      } else {
        buf += s[i];
        i += 1;
      }
    } else {
      buf += s[i];
      i += 1;
    }
  }
  flush();
  return out;
}

/** Safe markdown subset → node tree. Never produces raw HTML. */
export function parseMarkdown(body: string, users: User[] = []): MdNode[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const out: MdNode[] = [];
  lines.forEach((line, idx) => {
    if (idx > 0) out.push({ type: "br" });
    out.push(...parseInline(line, users));
  });
  return out;
}
