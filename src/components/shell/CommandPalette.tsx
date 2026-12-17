"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { useAppData } from "@/lib/store";
import { searchPalette, type PaletteItem } from "@/lib/fuzzy";
import { useTaskModal } from "./AppProviders";

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useAppData();
  const router = useRouter();
  const task = useTaskModal();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const items = useMemo(() => (data ? searchPalette(data, q) : []), [data, q]);
  const active = Math.min(sel, items.length - 1);

  const run = (i: PaletteItem | undefined) => {
    if (!i) return;
    onClose();
    if (i.action === "new-task") task.open();
    else if (i.href) router.push(i.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel(Math.min(active + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel(Math.max(active - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); run(items[active]); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Command palette">
      <div onKeyDown={onKeyDown}>
        <input
          autoFocus
          value={q}
          onChange={(e) => { setQ(e.target.value); setSel(0); }}
          role="combobox"
          aria-label="Search tasks, projects and actions"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[active] ? `palette-${active}` : undefined}
          placeholder="Search tasks, projects, actions..."
          className="h-10 w-full rounded-md border border-border bg-surface px-3"
        />
        <ul id="palette-list" role="listbox" aria-label="Results" className="mt-2 max-h-72 overflow-y-auto">
          {items.map((i, n) => (
            <li
              key={i.id}
              id={`palette-${n}`}
              role="option"
              aria-selected={n === active}
              onMouseMove={() => setSel(n)}
              onClick={() => run(i)}
              className={`flex cursor-pointer items-center justify-between rounded-md px-3 py-2 ${n === active ? "bg-surface-2" : ""}`}
            >
              <span className="truncate">{i.label}</span>
              <span className="ml-3 text-xs capitalize text-muted">{i.kind}</span>
            </li>
          ))}
          {items.length === 0 ? <li role="presentation" className="px-3 py-6 text-center text-muted">No results</li> : null}
        </ul>
      </div>
    </Modal>
  );
}
