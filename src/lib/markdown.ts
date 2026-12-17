/** Safe markdown subset → token tree. No HTML is ever produced; the UI renders tokens as React nodes. */
export type Inline =
  | { t: "text"; v: string }
  | { t: "bold"; c: Inline[] }
  | { t: "italic"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "mention"; v: string }
  | { t: "br" };

export function isSafeUrl(url: string): boolean {
  const u = url.trim();
  if (/^(https?:\/\/|mailto:)/i.test(u)) return true;
  return /^[/#]/.test(u) && !u.startsWith("//");
}

/** names: display names of users that can be mentioned. */
export function parseInline(src: string, names: string[] = []): Inline[] {
  const out: Inline[] = [];
  const push = (t: Inline) => {
    const last = out[out.length - 1];
    if (t.t === "text" && last?.t === "text") last.v += t.v;
    else out.push(t);
  };
  const mentionWords = new Set<string>();
  for (const n of names) {
    mentionWords.add(n.toLowerCase());
    const first = n.split(/\s+/)[0];
    if (first) mentionWords.add(first.toLowerCase());
  }
  const sortedFull = [...names].sort((a, b) => b.length - a.length);
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    let m: RegExpMatchArray | null;
    if (rest[0] === "\n") {
      push({ t: "br" });
      i += 1;
    } else if ((m = rest.match(/^`([^`\n]+)`/))) {
      push({ t: "code", v: m[1]! });
      i += m[0].length;
    } else if ((m = rest.match(/^\*\*([^\n]+?)\*\*/))) {
      push({ t: "bold", c: parseInline(m[1]!, names) });
      i += m[0].length;
    } else if ((m = rest.match(/^\*([^*\n]+)\*/))) {
      push({ t: "italic", c: parseInline(m[1]!, names) });
      i += m[0].length;
    } else if ((m = rest.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)/))) {
      if (isSafeUrl(m[2]!)) push({ t: "link", href: m[2]!.trim(), c: parseInline(m[1]!, names) });
      else push({ t: "text", v: m[1]! });
      i += m[0].length;
    } else if ((m = rest.match(/^https?:\/\/[^\s<>()]+/))) {
      push({ t: "link", href: m[0], c: [{ t: "text", v: m[0] }] });
      i += m[0].length;
    } else if (rest[0] === "@" && (i === 0 || /\s|[(,.;:!?]/.test(src[i - 1]!))) {
      const full = sortedFull.find((n) => rest.slice(1, 1 + n.length).toLowerCase() === n.toLowerCase() && !/\w/.test(rest[1 + n.length] ?? ""));
      if (full) {
        push({ t: "mention", v: rest.slice(0, 1 + full.length) });
        i += 1 + full.length;
      } else if ((m = rest.match(/^@([\p{L}\p{N}_]+)/u)) && mentionWords.has(m[1]!.toLowerCase())) {
        push({ t: "mention", v: m[0] });
        i += m[0].length;
      } else {
        push({ t: "text", v: "@" });
        i += 1;
      }
    } else {
      push({ t: "text", v: src[i]! });
      i += 1;
    }
  }
  return out;
}

/** Users mentioned in a body (by full name or first name). */
export function findMentions<U extends { id: string; name: string }>(body: string, users: U[]): U[] {
  const found = new Set<string>();
  const walk = (ts: Inline[]) => {
    for (const t of ts) {
      if (t.t === "mention") found.add(t.v.slice(1).toLowerCase());
      else if (t.t === "bold" || t.t === "italic" || t.t === "link") walk(t.c);
    }
  };
  walk(parseInline(body, users.map((u) => u.name)));
  return users.filter((u) => found.has(u.name.toLowerCase()) || found.has((u.name.split(/\s+/)[0] ?? "").toLowerCase()));
}
