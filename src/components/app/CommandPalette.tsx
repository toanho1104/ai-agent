"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { fuzzyScore } from "@/lib/fuzzy";
import { taskCode } from "@/lib/selectors";
import { act, useDB } from "@/lib/store";
import { updateSettings } from "@/lib/actions";
import { useUi } from "./UiProvider";

interface Item { id: string; label: string; hint: string; search: string; run: () => void }

const GO: Array<[string, string]> = [
  ["Dashboard", "/"], ["My tasks", "/my-tasks"], ["Projects", "/projects"], ["Tasks", "/tasks"], ["Calendar", "/calendar"],
  ["Team", "/team"], ["Activity", "/activity"], ["Reports", "/reports"], ["Settings", "/settings"], ["Labels", "/settings/labels"], ["Data", "/settings/data"],
];

function Palette({ onClose }: { onClose: () => void }) {
  const d = useDB();
  const router = useRouter();
  const ui = useUi();
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState(0);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => router.push(href);
    const actions: Item[] = [
      { id: "a-new", label: "New task", hint: "Action", search: "new task create", run: () => ui.newTask() },
      { id: "a-theme", label: "Toggle dark mode", hint: "Action", search: "toggle theme dark light mode", run: () => act((x) => updateSettings(x, { theme: document.documentElement.dataset.theme === "dark" ? "light" : "dark" })) },
      { id: "a-keys", label: "Keyboard shortcuts", hint: "Action", search: "keyboard shortcuts help", run: () => ui.openShortcuts() },
      ...GO.map(([name, href]) => ({ id: `go-${href}`, label: `Go to ${name}`, hint: "Navigate", search: `go to ${name}`, run: go(href) })),
    ];
    const projects: Item[] = d.projects.map((p) => ({ id: `p-${p.id}`, label: p.name, hint: `Project ${p.key}`, search: `${p.key} ${p.name}`, run: go(`/projects/${p.id}`) }));
    const tasks: Item[] = d.tasks.map((t) => {
      const c = taskCode(t, d.projects);
      return { id: `t-${t.id}`, label: `${c} ${t.title}`, hint: "Task", search: `${c} ${t.title}`, run: go(`/tasks/${t.id}`) };
    });
    return [...actions, ...projects, ...tasks];
  }, [d.projects, d.tasks, router, ui]);

  const results = useMemo(() => {
    if (!query.trim()) return items.filter((i) => i.hint !== "Task").slice(0, 12);
    return items
      .map((i) => ({ i, s: fuzzyScore(query, i.search) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.i);
  }, [items, query]);
  const active = Math.min(sel, Math.max(results.length - 1, 0));

  const run = (i: Item | undefined) => { if (!i) return; onClose(); i.run(); };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((active + 1) % Math.max(results.length, 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((active - 1 + results.length) % Math.max(results.length, 1)); }
    else if (e.key === "Enter") { e.preventDefault(); run(results[active]); }
  };

  return (
    <div>
      <input
        data-autofocus
        role="combobox"
        aria-expanded
        aria-controls="palette-list"
        aria-activedescendant={results[active] ? `palette-${results[active]!.id}` : undefined}
        aria-label="Search tasks, projects and actions"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setSel(0); }}
        onKeyDown={onKeyDown}
        placeholder="Search tasks, projects, actions…"
        className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
      <ul id="palette-list" role="listbox" aria-label="Results" className="mt-3 max-h-72 overflow-y-auto">
        {results.length === 0 ? <li className="px-3 py-6 text-center text-[13px] text-muted">No results</li> : null}
        {results.map((r, idx) => (
          <li
            key={r.id}
            id={`palette-${r.id}`}
            role="option"
            aria-selected={idx === active}
            onMouseMove={() => setSel(idx)}
            onClick={() => run(r)}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm ${idx === active ? "bg-surface-2" : ""}`}
          >
            <span className="truncate">{r.label}</span>
            <span className="shrink-0 text-xs text-muted">{r.hint}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Command palette">
      {open ? <Palette onClose={onClose} /> : null}
    </Modal>
  );
}
