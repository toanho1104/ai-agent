import type { ReactNode } from "react";
import { parseMarkdown, type Inline } from "@/lib/markdown";
import type { User } from "@/lib/types";

function render(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.t) {
      case "text": return n.v;
      case "br": return <br key={i} />;
      case "bold": return <strong key={i}>{render(n.c)}</strong>;
      case "italic": return <em key={i}>{render(n.c)}</em>;
      case "code": return <code key={i} className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[0.9em]">{n.v}</code>;
      case "link": return <a key={i} href={n.href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{render(n.c)}</a>;
      case "mention": return <mark key={i} className="rounded bg-info-bg px-1 text-info">@{n.name}</mark>;
    }
  });
}

export function Markdown({ source, members }: { source: string; members: User[] }) {
  const names = members.flatMap((m) => {
    const full = m.name.trim();
    const first = full.split(/\s+/)[0];
    return first && first !== full ? [full, first] : [full];
  });
  return <div className="break-words text-sm text-text">{render(parseMarkdown(source, names))}</div>;
}
