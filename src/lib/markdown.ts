export type MdNode =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | { type: "bold"; children: MdNode[] }
  | { type: "italic"; children: MdNode[] }
  | { type: "link"; href: string; children: MdNode[] }
  | { type: "mention"; name: string }
  | { type: "br" };

const SAFE = ["http:", "https:", "mailto:"];
const safeHref = (h: string) => {
  try { return SAFE.includes(new URL(h).protocol); } catch { return false; }
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Never produces HTML: output is a node tree the renderer maps to React elements. */
export function parseMarkdown(src: string, mentionNames: string[]): MdNode[] {
  const names = [...mentionNames].sort((a, b) => b.length - a.length);
  const mention = names.length ? `|(?<![\\p{L}\\p{N}])@(${names.map(esc).join("|")})(?!\\w)` : "";
  const re = () => new RegExp(`\\*\\*(.+?)\\*\\*|\\*(.+?)\\*|\`([^\`]+)\`|\\[([^\\]]+)\\]\\(([^)\\s]+)\\)|\\n${mention}`, "giu");

  const inline = (s: string): MdNode[] => {
    const out: MdNode[] = [];
    let last = 0;
    const text = (t: string) => t && out.push({ type: "text", text: t });
    for (const m of s.matchAll(re())) {
      text(s.slice(last, m.index));
      last = m.index + m[0].length;
      if (m[1] !== undefined) out.push({ type: "bold", children: inline(m[1]) });
      else if (m[2] !== undefined) out.push({ type: "italic", children: inline(m[2]) });
      else if (m[3] !== undefined) out.push({ type: "code", text: m[3] });
      else if (m[4] !== undefined) {
        if (safeHref(m[5]!)) out.push({ type: "link", href: m[5]!, children: inline(m[4]) });
        else text(m[0]); // unsafe scheme: plain text, never a link
      } else if (m[6] !== undefined) out.push({ type: "mention", name: names.find((n) => n.toLowerCase() === m[6]!.toLowerCase())! });
      else out.push({ type: "br" });
    }
    text(s.slice(last));
    return out;
  };
  return inline(src);
}
