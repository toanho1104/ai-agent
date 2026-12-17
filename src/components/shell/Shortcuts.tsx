"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Kbd, Modal } from "@/components/ui";
import { now } from "@/lib/clock";
import { handleKey } from "@/lib/shell";
import { useTaskModal } from "./AppProviders";

const LIST: [string, string][] = [
  ["⌘K / Ctrl+K", "Open command palette"],
  ["n", "New task"],
  ["g then d", "Go to Dashboard"],
  ["g then p", "Go to Projects"],
  ["g then t", "Go to Tasks"],
  ["g then c", "Go to Calendar"],
  ["?", "Show this help"],
  ["Esc", "Close dialog or menu"],
];

const isTyping = (el: Element | null) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || (el as HTMLElement).isContentEditable);

export function Shortcuts() {
  const router = useRouter();
  const { open } = useTaskModal();
  const [help, setHelp] = useState(false);
  const pending = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(document.activeElement) || document.querySelector("dialog[open]")) return;
      const r = handleKey(e.key, now().getTime(), pending.current);
      pending.current = r.pendingAt;
      if (!r.action) return;
      e.preventDefault();
      if (r.action.type === "new-task") open();
      else if (r.action.type === "help") setHelp(true);
      else router.push(r.action.href);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, router]);

  return (
    <Modal open={help} onClose={() => setHelp(false)} title="Keyboard shortcuts">
      <dl className="space-y-2">
        {LIST.map(([k, d]) => (
          <div key={k} className="flex items-center justify-between gap-4">
            <dt><Kbd>{k}</Kbd></dt>
            <dd className="text-muted">{d}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
