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

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <ul className="divide-y divide-border">
        {SHORTCUTS.map(([keys, desc]) => (
          <li key={desc} className="flex items-center justify-between py-2 text-sm">
            <span>{desc}</span>
            <span className="flex items-center gap-1">
              {keys.map((k, i) => (
                <span key={k} className="flex items-center gap-1">
                  {i > 0 ? <span className="text-xs text-muted">{keys.length === 2 && keys[0] === "g" ? "then" : "or"}</span> : null}
                  <Kbd>{k}</Kbd>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-muted">Shortcuts are ignored while typing in a field.</p>
    </Modal>
  );
}
