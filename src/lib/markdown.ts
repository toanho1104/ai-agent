import type { ID, User } from "./types";

export type MdToken =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "italic"; text: string }
  | { type: "code"; text: string }
  | { type: "link"; text: string; href: string }
  | { type: "mention"; text: string; userId: ID }
  | { type: "br" };

export function isSafeUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(url.trim());
}

/** Resolves "@Name" at the start of `s` (without the @) to a user and the matched length. */
function matchMention(s: string, users: Pick<User, "id" | "name">[]): { userId: ID; len: number } | null {
  const lower = s.toLowerCase();
  let best: { userId: ID; len: number } | null = null;
  const boundary = (len: number) => !/^[\p{L}\p{N}]/u.test(s.slice(len));
  for (const u of users) {
    for (const cand of [u.name, u.name.split(/\s+/)[0]!]) {
      if (cand && lower.startsWith(cand.toLowerCase()) && boundary(cand.length) && (!best || cand.length > best.len)) {
        best = { userId: u.id, len: cand.length };
      }
    }
  }
  return best;
}

const INLINE = /\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<]+)|@/gu;

function inline(line: string, users: Pick<User, "id" | "name">[]): MdToken[] {
  const out: MdToken[] = [];
  let last = 0;
  const pushText = (t: string) => {
    if (!t) return;
    const prev = out[out.length - 1];
    if (prev && prev.type === "text") prev.text += t;
    else out.push({ type: "text", text: t });
  };
  INLINE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = INLINE.exec(line))) {
    pushText(line.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[1] !== undefined) out.push({ type: "bold", text: m[1] });
    else if (m[2] !== undefined) out.push({ type: "italic", text: m[2] });
    else if (m[3] !== undefined) out.push({ type: "code", text: m[3] });
    else if (m[4] !== undefined) {
      if (isSafeUrl(m[5]!)) out.push({ type: "link", text: m[4], href: m[5]! });
      else pushText(m[0]);
    } else if (m[6] !== undefined) {
      const url = m[6].replace(/[.,;:!?)]+$/, "");
      out.push({ type: "link", text: url, href: url });
      last = m.index + url.length;
      INLINE.lastIndex = last;
    } else {
      const mention = matchMention(line.slice(m.index + 1), users);
      if (mention && (m.index === 0 || /\s|[(,;:]/.test(line[m.index - 1]!))) {
        out.push({ type: "mention", text: "@" + line.slice(m.index + 1, m.index + 1 + mention.len), userId: mention.userId });
        last = m.index + 1 + mention.len;
        INLINE.lastIndex = last;
      } else pushText("@");
    }
  }
  pushText(line.slice(last));
  return out;
}

/** Parses the safe markdown subset into tokens. No HTML is ever produced. */
export function parseMarkdown(body: string, users: Pick<User, "id" | "name">[] = []): MdToken[] {
  const out: MdToken[] = [];
  body.split(/\r?\n/).forEach((line, i) => {
    if (i > 0) out.push({ type: "br" });
    out.push(...inline(line, users));
  });
  return out;
}

export function findMentions(body: string, users: Pick<User, "id" | "name">[]): ID[] {
  const ids = new Set<ID>();
  for (const t of parseMarkdown(body, users)) if (t.type === "mention") ids.add(t.userId);
  return [...ids];
}
