import type { ReactNode } from "react";
import { parseMarkdown, type MdNode } from "@/lib/markdown";

function render(nodes: MdNode[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text": return n.text;
      case "br": return <br key={i} />;
      case "bold": return <strong key={i}>{render(n.children)}</strong>;
      case "italic": return <em key={i}>{render(n.children)}</em>;
      case "code": return <code key={i} className="rounded bg-surface-2 px-1 font-mono text-[0.9em]">{n.text}</code>;
      case "mention": return <span key={i} className="rounded bg-surface-2 px-1 font-medium text-primary">@{n.name}</span>;
      case "link": return <a key={i} href={n.href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{render(n.children)}</a>;
    }
  });
}

export function Markdown({ source, mentionNames = [] }: { source: string; mentionNames?: string[] }) {
  return <p className="break-words">{render(parseMarkdown(source, mentionNames))}</p>;
}
