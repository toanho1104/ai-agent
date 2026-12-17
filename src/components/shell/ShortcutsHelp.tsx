"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Kbd, Modal } from "@/components/ui";
import { useUI, useUIHost } from "@/components/ui-state";
import { initialShortcutState, resolveShortcut, type ShortcutState } from "@/lib/shortcuts";
import { now } from "@/lib/clock";

const ROWS: Array<{ keys: string[]; label: string }> = [
  { keys: ["⌘K", "Ctrl+K"], label: "Open command palette" },
  { keys: ["n"], label: "New task" },
  { keys: ["g", "d"], label: "Go to Dashboard" },
  { keys: ["g", "p"], label: "Go to Projects" },
  { keys: ["g", "t"], label: "Go to Tasks" },
  { keys: ["g", "c"], label: "Go to Calendar" },
  { keys: ["?"], label: "Show this help" },
];

export function ShortcutsHelp() {
  const { helpOpen, setHelpOpen } = useUIHost();
  return (
    <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Keyboard shortcuts">
      <ul className="divide-y divide-border">
        {ROWS.map((r) => (
          <li key={r.label} className="flex items-center justify-between py-2 text-sm">
            <span>{r.label}</span>
            <span className="flex items-center gap-1">
              {r.keys.map((k, i) => (
                <span key={k} className="flex items-center gap-1">
                  {i > 0 && r.keys[0] === "g" ? <span className="text-xs text-muted">then</span> : i > 0 ? <span className="text-xs text-muted">or</span> : null}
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

/** Window-level key listener wiring resolveShortcut to the UI actions. */
export function GlobalShortcuts() {
  const router = useRouter();
  const { openTaskForm, openHelp } = useUI();
  const { paletteOpen, setPaletteOpen } = useUIHost();
  const state = useRef<ShortcutState>(initialShortcutState);
  const palette = useRef(paletteOpen);
  useEffect(() => { palette.current = paletteOpen; }, [paletteOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = resolveShortcut(state.current, {
        key: e.key,
        metaKey: e.metaKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        target: e.target as HTMLElement | null,
        now: now().getTime(),
      });
      state.current = r.nextState;
      if (!r.action) return;
      const dialogOpen = !!document.querySelector("dialog[open]");
      if (dialogOpen && !(r.action === "palette" && palette.current)) return;
      e.preventDefault();
      if (r.action === "palette") setPaletteOpen(!palette.current);
      else if (r.action === "help") openHelp();
      else if (r.action === "newTask") openTaskForm();
      else if (r.action.startsWith("go:")) router.push(r.action.slice(3));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, openTaskForm, openHelp, setPaletteOpen]);
  return null;
}
