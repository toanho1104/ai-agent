"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Kbd, Modal } from "@/components/ui";
import { useUi } from "./AppContext";

export const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ["⌘/Ctrl", "K"], label: "Open command palette" },
  { keys: ["?"], label: "Show this help" },
  { keys: ["N"], label: "New task" },
  { keys: ["G", "D"], label: "Go to Dashboard" },
  { keys: ["G", "P"], label: "Go to Projects" },
  { keys: ["G", "T"], label: "Go to Tasks" },
  { keys: ["G", "C"], label: "Go to Calendar" },
  { keys: ["Esc"], label: "Close dialog or menu" },
];

const GO: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };

export function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName);
}

export function Shortcuts() {
  const router = useRouter();
  const { openTaskForm, setPaletteOpen, helpOpen, setHelpOpen } = useUi();
  const pendingG = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (document.querySelector("dialog[open]")) return;
      const k = e.key;
      if (pendingG.current && Date.now() - pendingG.current < 1500) {
        pendingG.current = 0;
        const dest = GO[k.toLowerCase()];
        if (dest) { e.preventDefault(); router.push(dest); return; }
      }
      if (k === "?") { e.preventDefault(); setHelpOpen(true); }
      else if (k === "n") { e.preventDefault(); openTaskForm(); }
      else if (k === "g") pendingG.current = Date.now();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, openTaskForm, setPaletteOpen, setHelpOpen]);

  if (!helpOpen) return null;
  return (
    <Modal open onClose={() => setHelpOpen(false)} title="Keyboard shortcuts">
      <ul className="flex flex-col gap-2">
        {SHORTCUTS.map((s) => (
          <li key={s.label} className="flex items-center justify-between text-sm">
            <span>{s.label}</span>
            <span className="flex items-center gap-1">{s.keys.map((k, i) => <span key={k} className="flex items-center gap-1">{i > 0 ? <span className="text-xs text-muted">then</span> : null}<Kbd>{k}</Kbd></span>)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-muted">Shortcuts are ignored while typing in a field.</p>
    </Modal>
  );
}
