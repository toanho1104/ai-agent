"use client";
import { Fragment, useMemo, type ReactNode } from "react";
import { useApp } from "@/components/AppProvider";
import { parseMarkdown, type Inline } from "@/lib/markdown";

function renderInline(nodes: Inline[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text": return <Fragment key={i}>{n.text}</Fragment>;
      case "bold": return <strong key={i}>{renderInline(n.children)}</strong>;
      case "italic": return <em key={i}>{renderInline(n.children)}</em>;
      case "code": return <code key={i} className="rounded-sm bg-surface-2 px-1 py-0.5 font-mono text-[13px]">{n.text}</code>;
      case "link": return <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{n.text}</a>;
      case "mention": return <span key={i} className="rounded-sm bg-primary/15 px-1 font-medium text-primary">{n.text}</span>;
    }
  });
}

/** Safe markdown subset rendered as React elements: no raw HTML is ever injected. */
export function Markdown({ body }: { body: string }) {
  const { data } = useApp();
  const lines = useMemo(() => parseMarkdown(body, data.users), [body, data.users]);
  return (
    <div className="break-words text-sm">
      {lines.map((line, i) => (
        <Fragment key={i}>{renderInline(line)}{i < lines.length - 1 ? <br /> : null}</Fragment>
      ))}
    </div>
  );
}
