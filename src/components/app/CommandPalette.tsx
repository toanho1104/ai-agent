"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, cn } from "@/components/ui";
import { taskCode } from "@/lib/filters";
import { fuzzyFilter } from "@/lib/search";
import { useDB, useUI } from "./context";
import { NAV } from "./Sidebar";

interface Item { id: string; group: string; label: string; hint?: string; run: () => void }

function Body({ close }: { close: () => void }) {
  const { data, run } = useDB();
  const ui = useUI();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const id = setTimeout(() => inputRef.current?.focus(), 0); return () => clearTimeout(id); }, []);

  const items = useMemo(() => {
    const go = (href: string) => () => { close(); router.push(href); };
    const actions: Item[] = [
      { id: "a-task", group: "Actions", label: "New task", hint: "n", run: () => { close(); ui.openTask(); } },
      { id: "a-project", group: "Actions", label: "New project", run: () => { close(); ui.openProject(null); } },
      ...NAV.map((n) => ({ id: `go-${n.href}`, group: "Actions", label: `Go to ${n.label}`, run: go(n.href) })),
      { id: "a-help", group: "Actions", label: "Show keyboard shortcuts", hint: "?", run: () => { close(); ui.openHelp(); } },
      { id: "a-theme", group: "Actions", label: "Toggle dark mode", run: () => { close(); run((d) => ({ ...d, settings: { ...d.settings, theme: document.documentElement.dataset.theme === "dark" ? "light" : "dark" } })); } },
    ];
    const projects: Item[] = data.projects.map((p) => ({ id: p.id, group: "Projects", label: p.name, hint: p.key, run: go(`/projects/${p.id}`) }));
    const tasks: Item[] = data.tasks.map((t) => ({ id: t.id, group: "Tasks", label: `${taskCode(t, data.projects)} ${t.title}`, run: go(`/tasks/${t.id}`) }));
    if (!q.trim()) return [...actions.slice(0, 6), ...projects.slice(0, 4)];
    return [
      ...fuzzyFilter(actions, q, (i) => i.label, 5),
      ...fuzzyFilter(projects, q, (i) => `${i.label} ${i.hint}`, 5),
      ...fuzzyFilter(tasks, q, (i) => i.label, 10),
    ];
  }, [q, data.projects, data.tasks, run, ui, router, close]);

  const active = Math.min(sel, Math.max(0, items.length - 1));
  return (
    <div>
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded
        aria-controls="palette-list"
        aria-activedescendant={items[active] ? `palette-${items[active].id}` : undefined}
        aria-label="Search tasks, projects and actions"
        placeholder="Type a task code, title, project or action…"
        value={q}
        onChange={(e) => { setQ(e.target.value); setSel(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setSel((active + 1) % Math.max(1, items.length)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setSel((active - 1 + items.length) % Math.max(1, items.length)); }
          else if (e.key === "Enter") { e.preventDefault(); items[active]?.run(); }
        }}
        className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
      <ul id="palette-list" role="listbox" aria-label="Results" className="mt-2 max-h-80 overflow-y-auto">
        {items.length === 0 ? <li className="px-3 py-6 text-center text-[13px] text-muted">No results</li> : null}
        {items.map((it, i) => (
          <li key={it.id} id={`palette-${it.id}`} role="option" aria-selected={i === active}>
            {i === 0 || items[i - 1]!.group !== it.group ? <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">{it.group}</div> : null}
            <button type="button" tabIndex={-1} onMouseEnter={() => setSel(i)} onClick={it.run} className={cn("flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm", i === active && "bg-surface-2")}>
              <span>{it.label}</span>{it.hint ? <span className="font-mono text-xs text-muted">{it.hint}</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title="Command palette">{open ? <Body close={onClose} /> : null}</Modal>;
}
