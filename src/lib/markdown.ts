import type { User } from "./types";

export type InlineNode =
  | { type: "text"; text: string }
  | { type: "bold"; children: InlineNode[] }
  | { type: "italic"; children: InlineNode[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; children: InlineNode[] }
  | { type: "mention"; text: string; userId: string };

/** Only these URL schemes are rendered as links. */
export function isSafeUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(url.trim());
}

const TOKEN = /`([^`\n]+)`|\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*|\[([^\]\n]+)\]\(([^)\s]+)\)|@([\p{L}][\p{L}\p{N}_]*(?: [\p{Lu}][\p{L}\p{N}_]*)?)/gu;

/** Find a user mentioned by "@First" or "@First Last" at the start of the captured text. */
export function resolveMention(captured: string, users: User[]): { user: User; length: number } | null {
  const lower = captured.toLowerCase();
  const full = users.find((u) => u.name.toLowerCase() === lower);
  if (full) return { user: full, length: captured.length };
  const first = captured.split(" ")[0]!.toLowerCase();
  const byFirst = users.find((u) => u.name.split(" ")[0]!.toLowerCase() === first);
  return byFirst ? { user: byFirst, length: first.length } : null;
}

export function parseInline(src: string, users: User[] = []): InlineNode[] {
  const out: InlineNode[] = [];
  let last = 0;
  const push = (text: string) => {
    if (text) out.push({ type: "text", text });
  };
  for (const m of src.matchAll(TOKEN)) {
    const start = m.index!;
    if (m[6] !== undefined) {
      const hit = resolveMention(m[6], users);
      if (!hit) continue;
      push(src.slice(last, start));
      out.push({ type: "mention", text: `@${m[6].slice(0, hit.length)}`, userId: hit.user.id });
      last = start + 1 + hit.length;
      // The regex may have consumed a trailing word that is not part of the name; re-scan from `last`.
      const rest = parseInline(src.slice(last), users);
      return [...out, ...rest];
    }
    push(src.slice(last, start));
    if (m[1] !== undefined) out.push({ type: "code", text: m[1] });
    else if (m[2] !== undefined) out.push({ type: "bold", children: parseInline(m[2], users) });
    else if (m[3] !== undefined) out.push({ type: "italic", children: parseInline(m[3], users) });
    else if (isSafeUrl(m[5]!)) out.push({ type: "link", href: m[5]!, children: parseInline(m[4]!, users) });
    else out.push({ type: "text", text: m[4]! });
    last = start + m[0].length;
  }
  push(src.slice(last));
  return out;
}

/** Lines of inline nodes; the renderer puts <br> between lines. No raw HTML is ever produced. */
export function parseMarkdown(src: string, users: User[] = []): InlineNode[][] {
  return src.replace(/\r\n/g, "\n").split("\n").map((line) => parseInline(line, users));
}

/** Users mentioned in a comment body. */
export function findMentions(body: string, users: User[]): User[] {
  const found = new Map<string, User>();
  const walk = (nodes: InlineNode[]) => {
    for (const n of nodes) {
      if (n.type === "mention") {
        const u = users.find((x) => x.id === n.userId);
        if (u) found.set(u.id, u);
      } else if ("children" in n) walk(n.children);
    }
  };
  for (const line of parseMarkdown(body, users)) walk(line);
  return [...found.values()];
}
