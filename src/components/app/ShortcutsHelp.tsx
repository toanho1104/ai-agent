"use client";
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

export function ShortcutsHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <ul className="divide-y divide-border">
        {SHORTCUTS.map((s) => (
          <li key={s.label} className="flex items-center justify-between py-2 text-sm">
            <span>{s.label}</span>
            <span className="flex items-center gap-1">{s.keys.map((k, i) => <span key={k} className="flex items-center gap-1">{i > 0 ? <span className="text-xs text-muted">{s.keys[0] === "g" ? "then" : "or"}</span> : null}<Kbd>{k}</Kbd></span>)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Shortcuts are ignored while typing in a field.</p>
    </Modal>
  );
}
