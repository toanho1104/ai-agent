/** Safe markdown subset → token tree. Rendering to React never injects raw HTML. */
export type MdToken =
  | { type: "text"; text: string }
  | { type: "bold"; children: MdToken[] }
  | { type: "italic"; children: MdToken[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; children: MdToken[] }
  | { type: "mention"; name: string }
  | { type: "br" };

export function isSafeUrl(url: string): boolean {
  const u = url.trim();
  // eslint-disable-next-line no-control-regex
  const cleaned = u.replace(/[\u0000-\u0020]/g, "");
  return /^(https?:\/\/|mailto:)/i.test(cleaned) || /^[/#]/.test(cleaned);
}

function parseInline(src: string, names: string[]): MdToken[] {
  const out: MdToken[] = [];
  let buf = "";
  const flush = () => { if (buf) { out.push({ type: "text", text: buf }); buf = ""; } };
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = rest.match(/^`([^`\n]+)`/))) {
      flush(); out.push({ type: "code", text: m[1]! }); i += m[0].length; continue;
    }
    if ((m = rest.match(/^\*\*([^\n]+?)\*\*/))) {
      flush(); out.push({ type: "bold", children: parseInline(m[1]!, names) }); i += m[0].length; continue;
    }
    if ((m = rest.match(/^\*([^*\n]+?)\*/))) {
      flush(); out.push({ type: "italic", children: parseInline(m[1]!, names) }); i += m[0].length; continue;
    }
    if ((m = rest.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)/))) {
      flush();
      if (isSafeUrl(m[2]!)) out.push({ type: "link", href: m[2]!, children: parseInline(m[1]!, names) });
      else out.push({ type: "text", text: m[1]! });
      i += m[0].length; continue;
    }
    if (rest[0] === "@" && (i === 0 || /\s|[(\[]/.test(src[i - 1]!))) {
      const hit = findMention(rest.slice(1), names);
      if (hit) { flush(); out.push({ type: "mention", name: hit }); i += 1 + hit.length; continue; }
    }
    if ((m = rest.match(/^https?:\/\/[^\s<>()]+/))) {
      flush(); out.push({ type: "link", href: m[0], children: [{ type: "text", text: m[0] }] }); i += m[0].length; continue;
    }
    buf += src[i]; i++;
  }
  flush();
  return out;
}

/** Longest matching full name, or first name, case-insensitive. Returns the matched text as written. */
function findMention(after: string, names: string[]): string | null {
  const candidates: string[] = [];
  for (const n of names) {
    candidates.push(n);
    const first = n.split(/\s+/)[0];
    if (first && first !== n) candidates.push(first);
  }
  candidates.sort((a, b) => b.length - a.length);
  const lower = after.toLowerCase();
  for (const c of candidates) {
    if (lower.startsWith(c.toLowerCase())) {
      const next = after[c.length];
      if (!next || !/[\p{L}\p{N}_]/u.test(next)) return after.slice(0, c.length);
    }
  }
  return null;
}

export function parseMarkdown(body: string, memberNames: string[] = []): MdToken[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const out: MdToken[] = [];
  lines.forEach((line, idx) => {
    if (idx > 0) out.push({ type: "br" });
    out.push(...parseInline(line, memberNames));
  });
  return out;
}

/** User ids mentioned in a body ("@Linh" or "@Linh Tran"). */
export function findMentions(body: string, users: Array<{ id: string; name: string }>): string[] {
  const tokens = parseMarkdown(body, users.map((u) => u.name));
  const found = new Set<string>();
  const walk = (ts: MdToken[]) => {
    for (const t of ts) {
      if (t.type === "mention") {
        const n = t.name.toLowerCase();
        const u = users.find((x) => x.name.toLowerCase() === n) ?? users.find((x) => x.name.split(/\s+/)[0]!.toLowerCase() === n);
        if (u) found.add(u.id);
      } else if (t.type === "bold" || t.type === "italic" || t.type === "link") walk(t.children);
    }
  };
  walk(tokens);
  return [...found];
}
