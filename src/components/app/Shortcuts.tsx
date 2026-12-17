"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Kbd, Modal } from "@/components/ui";

export const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ["⌘K", "Ctrl+K"], label: "Open command palette" },
  { keys: ["?"], label: "Show this help" },
  { keys: ["n"], label: "New task" },
  { keys: ["g", "d"], label: "Go to Dashboard" },
  { keys: ["g", "p"], label: "Go to Projects" },
  { keys: ["g", "t"], label: "Go to Tasks" },
  { keys: ["g", "c"], label: "Go to Calendar" },
  { keys: ["Esc"], label: "Close dialog or palette" },
];
const GO: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };

export function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
}

export function useGlobalShortcuts(h: { openPalette: () => void; openHelp: () => void; newTask: () => void }) {
  const router = useRouter();
  const { openPalette, openHelp, newTask } = h;
  useEffect(() => {
    let pendingG = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openPalette();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || document.querySelector("dialog[open]")) return;
      if (pendingG && Date.now() - pendingG < 1500) {
        pendingG = 0;
        const href = GO[e.key.toLowerCase()];
        if (href) {
          e.preventDefault();
          router.push(href);
        }
        return;
      }
      pendingG = 0;
      if (e.key === "?") { e.preventDefault(); openHelp(); }
      else if (e.key === "n") { e.preventDefault(); newTask(); }
      else if (e.key === "g") pendingG = Date.now();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, openPalette, openHelp, newTask]);
}

export function ShortcutsHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <ul className="flex flex-col gap-2">
        {SHORTCUTS.map((s) => (
          <li key={s.label} className="flex items-center justify-between text-sm">
            <span>{s.label}</span>
            <span className="flex items-center gap-1">{s.keys.map((k, i) => <span key={k} className="flex items-center gap-1">{i > 0 && s.keys.length > 1 && s.label.startsWith("Go") ? <span className="text-xs text-muted">then</span> : i > 0 ? <span className="text-xs text-muted">or</span> : null}<Kbd>{k}</Kbd></span>)}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
