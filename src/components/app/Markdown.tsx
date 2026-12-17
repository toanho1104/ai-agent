import { Fragment } from "react";
import { parseMarkdown, type InlineNode } from "@/lib/markdown";
import type { User } from "@/lib/types";

function renderNodes(nodes: InlineNode[]) {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text": return <Fragment key={i}>{n.text}</Fragment>;
      case "bold": return <strong key={i}>{renderNodes(n.children)}</strong>;
      case "italic": return <em key={i}>{renderNodes(n.children)}</em>;
      case "code": return <code key={i} className="rounded-sm bg-surface-2 px-1 font-mono text-[13px]">{n.text}</code>;
      case "link": return <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{renderNodes(n.children)}</a>;
      case "mention": return <span key={i} className="rounded-sm bg-primary/15 px-1 font-medium text-primary">{n.text}</span>;
    }
  });
}

/** Safe markdown subset: React text nodes only, so raw HTML is never injected. */
export function Markdown({ source, users }: { source: string; users: User[] }) {
  const lines = parseMarkdown(source, users);
  return (
    <p className="break-words text-sm">
      {lines.map((l, i) => (
        <Fragment key={i}>
          {i > 0 ? <br /> : null}
          {renderNodes(l)}
        </Fragment>
      ))}
    </p>
  );
}
