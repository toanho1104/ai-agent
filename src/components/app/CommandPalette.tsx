"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Input, Modal } from "@/components/ui";
import { updateSettings } from "@/lib/actions";
import { fuzzyScore } from "@/lib/fuzzy";
import { mutate, useApp } from "./AppProvider";
import { taskCodeOf } from "./common";

interface Item { id: string; label: string; hint: string; run: () => void }

const PAGES: Array<[string, string]> = [
  ["Dashboard", "/"], ["My tasks", "/my-tasks"], ["Projects", "/projects"], ["Tasks", "/tasks"], ["Calendar", "/calendar"],
  ["Team", "/team"], ["Activity", "/activity"], ["Reports", "/reports"], ["Settings", "/settings"], ["Labels", "/settings/labels"], ["Data", "/settings/data"],
];

export function CommandPalette({ onClose, onHelp }: { onClose: () => void; onHelp: () => void }) {
  const { data, openTask, openProject } = useApp();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);

  const items = useMemo(() => {
    const go = (href: string) => () => { onClose(); router.push(href); };
    const all: Item[] = [
      { id: "a-task", label: "New task", hint: "Action", run: () => { onClose(); openTask(); } },
      { id: "a-project", label: "New project", hint: "Action", run: () => { onClose(); openProject(); } },
      { id: "a-help", label: "Keyboard shortcuts", hint: "Action", run: onHelp },
      {
        id: "a-theme", label: "Toggle dark mode", hint: "Action",
        run: () => { onClose(); mutate((d) => updateSettings(d, { theme: document.documentElement.dataset.theme === "dark" ? "light" : "dark" })); },
      },
      ...PAGES.map(([n, href]): Item => ({ id: `p-${href}`, label: `Go to ${n}`, hint: "Page", run: go(href) })),
      ...data.projects.map((p): Item => ({ id: `proj-${p.id}`, label: `${p.name} (${p.key})`, hint: "Project", run: go(`/projects/${p.id}`) })),
      ...data.tasks.map((t): Item => ({ id: `t-${t.id}`, label: `${taskCodeOf(data, t)} ${t.title}`, hint: "Task", run: go(`/tasks/${t.id}`) })),
    ];
    if (!q.trim()) return all.slice(0, 12);
    return all
      .map((i) => ({ i, s: fuzzyScore(q, i.label) }))
      .filter((x): x is { i: Item; s: number } => x.s !== null)
      .sort((a, b) => b.s - a.s)
      .slice(0, 10)
      .map((x) => x.i);
  }, [q, data, router, onClose, openTask, openProject, onHelp]);

  const active = Math.min(index, Math.max(0, items.length - 1));
  return (
    <Modal open onClose={onClose} title="Command palette">
      <div
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setIndex((active + 1) % Math.max(1, items.length)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((active - 1 + items.length) % Math.max(1, items.length)); }
          else if (e.key === "Enter") { e.preventDefault(); items[active]?.run(); }
        }}
      >
        <Input
          role="combobox"
          aria-label="Search tasks, projects and actions"
          aria-expanded
          aria-controls="palette-list"
          aria-activedescendant={items[active] ? `pal-${items[active]!.id}` : undefined}
          placeholder="Type a task code, title, project or action…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setIndex(0); }}
          autoFocus
        />
        <ul id="palette-list" role="listbox" aria-label="Results" className="mt-3 flex max-h-72 flex-col overflow-y-auto">
          {items.length === 0 ? <li className="px-3 py-6 text-center text-[13px] text-muted">No results.</li> : null}
          {items.map((it, i) => (
            <li
              key={it.id}
              id={`pal-${it.id}`}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => setIndex(i)}
              onClick={it.run}
              className={`flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm ${i === active ? "bg-surface-2" : ""}`}
            >
              <span>{it.label}</span>
              <span className="text-xs text-muted">{it.hint}</span>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
