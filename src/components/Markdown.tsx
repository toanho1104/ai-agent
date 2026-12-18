import type { ReactNode } from "react";
import { parseMarkdown, type MdToken } from "@/lib/markdown";

function render(tokens: MdToken[]): ReactNode[] {
  return tokens.map((t, i) => {
    switch (t.type) {
      case "text": return t.text;
      case "br": return <br key={i} />;
      case "bold": return <strong key={i}>{render(t.children)}</strong>;
      case "italic": return <em key={i}>{render(t.children)}</em>;
      case "code": return <code key={i} className="rounded-sm bg-surface-2 px-1 py-0.5 font-mono text-[12px]">{t.text}</code>;
      case "mention": return <span key={i} className="rounded-sm bg-primary/15 px-1 font-medium text-primary">@{t.name}</span>;
      case "link": {
        const external = /^https?:/i.test(t.href);
        return <a key={i} href={t.href} className="text-primary underline" {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>{render(t.children)}</a>;
      }
    }
  });
}

/** Renders the safe markdown subset as React nodes. Never uses dangerouslySetInnerHTML. */
export function Markdown({ body, memberNames }: { body: string; memberNames: string[] }) {
  return <div className="break-words text-sm">{render(parseMarkdown(body, memberNames))}</div>;
}
