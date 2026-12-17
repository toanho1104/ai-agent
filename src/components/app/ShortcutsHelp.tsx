"use client";
import { Kbd, Modal } from "@/components/ui";

const SHORTCUTS: Array<[string[], string]> = [
  [["⌘K", "Ctrl+K"], "Open the command palette"],
  [["?"], "Show this help"],
  [["n"], "New task"],
  [["g", "d"], "Go to Dashboard"],
  [["g", "p"], "Go to Projects"],
  [["g", "t"], "Go to Tasks"],
  [["g", "c"], "Go to Calendar"],
  [["Esc"], "Close dialogs and menus"],
];

export function ShortcutsHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <ul className="space-y-2">
        {SHORTCUTS.map(([keys, label]) => (
          <li key={label} className="flex items-center justify-between gap-4">
            <span>{label}</span>
            <span className="flex items-center gap-1">
              {keys.map((k, i) => <span key={k} className="flex items-center gap-1">{i > 0 && (keys.length === 2 && keys[0] === "g" ? <span className="text-xs text-muted">then</span> : <span className="text-xs text-muted">or</span>)}<Kbd>{k}</Kbd></span>)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-muted">Shortcuts are ignored while typing in a field.</p>
    </Modal>
  );
}
