import type { ReactNode } from "react";
import { parseInline, type Inline } from "@/lib/markdown";

function render(ts: Inline[], key = ""): ReactNode[] {
  return ts.map((t, i) => {
    const k = `${key}${i}`;
    switch (t.t) {
      case "text": return t.v;
      case "br": return <br key={k} />;
      case "bold": return <strong key={k}>{render(t.c, k)}</strong>;
      case "italic": return <em key={k}>{render(t.c, k)}</em>;
      case "code": return <code key={k} className="rounded-sm bg-surface-2 px-1 font-mono text-[13px]">{t.v}</code>;
      case "mention": return <span key={k} className="rounded-sm bg-primary/15 px-1 font-medium text-primary">{t.v}</span>;
      case "link": return <a key={k} href={t.href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{render(t.c, k)}</a>;
    }
  });
}

/** Renders the safe markdown subset as React nodes (never as raw HTML). */
export function Markdown({ source, names }: { source: string; names: string[] }) {
  return <p className="whitespace-pre-wrap break-words text-sm">{render(parseInline(source, names))}</p>;
}
