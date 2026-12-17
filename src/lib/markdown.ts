export type Inline =
  | { t: "text"; v: string }
  | { t: "bold" | "italic"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "mention"; name: string }
  | { t: "br" };

export function isSafeUrl(u: string): boolean {
  // Strip whitespace/control chars browsers ignore inside schemes.
  const s = u.replace(/[\u0000-\u0020\u007f]/g, "");
  return /^(https?:|mailto:)/i.test(s);
}

const isWord = (c: string | undefined) => !!c && /[\p{L}\p{N}_]/u.test(c);

function parse(src: string, names: string[]): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ t: "text", v: buf });
    buf = "";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\r" && src[i + 1] === "\n") { i++; continue; }
    if (ch === "\n" || ch === "\r") { flush(); out.push({ t: "br" }); i++; continue; }
    if (ch === "`") {
      const end = src.indexOf("`", i + 1);
      if (end > i + 1 && !src.slice(i + 1, end).includes("\n")) {
        flush(); out.push({ t: "code", v: src.slice(i + 1, end) }); i = end + 1; continue;
      }
    }
    if (ch === "*" && src[i + 1] === "*") {
      const end = src.indexOf("**", i + 2);
      if (end > i + 2) {
        flush(); out.push({ t: "bold", c: parse(src.slice(i + 2, end), names) }); i = end + 2; continue;
      }
    }
    if (ch === "*" && src[i + 1] !== "*") {
      let end = -1;
      for (let j = i + 1; j < src.length; j++) {
        if (src[j] === "*" && src[j + 1] !== "*" && src[j - 1] !== "*") { end = j; break; }
        if (src[j] === "\n") break;
      }
      if (end > i + 1) {
        flush(); out.push({ t: "italic", c: parse(src.slice(i + 1, end), names) }); i = end + 1; continue;
      }
    }
    if (ch === "[") {
      const close = src.indexOf("](", i + 1);
      if (close > i && !src.slice(i + 1, close).includes("[")) {
        let depth = 1;
        let j = close + 2;
        while (j < src.length && depth > 0) {
          if (src[j] === "(") depth++;
          else if (src[j] === ")") depth--;
          else if (src[j] === "\n") break;
          if (depth > 0) j++;
        }
        if (depth === 0) {
          const label = src.slice(i + 1, close);
          const href = src.slice(close + 2, j).trim();
          if (isSafeUrl(href)) {
            flush(); out.push({ t: "link", href, c: parse(label, names) });
          } else {
            buf += src.slice(i, j + 1); // unsafe: keep as plain text
          }
          i = j + 1; continue;
        }
      }
    }
    if (ch === "@" && !isWord(src[i - 1])) {
      const rest = src.slice(i + 1).toLowerCase();
      const hit = names.find((n) => rest.startsWith(n.toLowerCase()) && !isWord(src[i + 1 + n.length]));
      if (hit) {
        flush(); out.push({ t: "mention", name: hit }); i += 1 + hit.length; continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return out;
}

/** Tiny safe inline markdown. Never produces HTML; raw markup stays text. */
export function parseMarkdown(src: string, mentionNames: string[] = []): Inline[] {
  const names = [...mentionNames].filter(Boolean).sort((a, b) => b.length - a.length);
  return parse(src, names);
}
