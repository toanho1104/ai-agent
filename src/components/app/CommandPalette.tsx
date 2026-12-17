"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn, Modal } from "@/components/ui";
import { fuzzyScore } from "@/lib/fuzzy";
import { useData } from "./AppProvider";
import { useTaskModal } from "./TaskModal";
import { setTheme } from "./ThemeControls";

interface Item { id: string; label: string; hint: string; run: () => void }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Command palette">
      {open ? <PaletteBody onClose={onClose} /> : null}
    </Modal>
  );
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const data = useData();
  const router = useRouter();
  const { openNew } = useTaskModal();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, []);

  const catalog = useMemo(() => {
    const go = (href: string) => () => router.push(href);
    const actions: Item[] = [
      { id: "a-new", label: "New task", hint: "Action", run: () => openNew() },
      ...([["Dashboard", "/"], ["My tasks", "/my-tasks"], ["Projects", "/projects"], ["Tasks", "/tasks"], ["Calendar", "/calendar"], ["Team", "/team"], ["Activity", "/activity"], ["Reports", "/reports"], ["Settings", "/settings"]] as const).map(([n, h]) => ({ id: `a-${h}`, label: `Go to ${n}`, hint: "Navigate", run: go(h) })),
      { id: "a-dark", label: "Switch to dark theme", hint: "Action", run: () => setTheme("dark") },
      { id: "a-light", label: "Switch to light theme", hint: "Action", run: () => setTheme("light") },
    ];
    const projects: Item[] = data.projects.map((p) => ({ id: p.id, label: `${p.name} (${p.key})`, hint: "Project", run: go(`/projects/${p.id}`) }));
    const tasks: Item[] = data.tasks.map((t) => {
      const key = data.projects.find((p) => p.id === t.projectId)?.key ?? "";
      return { id: t.id, label: `${key}-${t.number} ${t.title}`, hint: "Task", run: go(`/tasks/${t.id}`) };
    });
    return { actions, all: [...actions, ...projects, ...tasks], projects };
  }, [data, router, openNew]);

  const items = useMemo<Item[]>(() => {
    if (!query.trim()) return [...catalog.actions.slice(0, 6), ...catalog.projects.slice(0, 3)];
    return catalog.all
      .map((i) => [i, fuzzyScore(query, i.label)] as const)
      .filter((x): x is readonly [Item, number] => x[1] !== null)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([i]) => i);
  }, [catalog, query]);

  const sel = Math.min(active, Math.max(0, items.length - 1));
  const choose = (i: Item | undefined) => {
    if (!i) return;
    onClose();
    i.run();
  };
  return (
    <div>
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded
        aria-controls="palette-list"
        aria-activedescendant={items[sel] ? `palette-${items[sel]!.id}` : undefined}
        aria-label="Search tasks, projects and actions"
        placeholder="Search tasks, projects, actions…"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive(Math.min(sel + 1, items.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(sel - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); choose(items[sel]); }
        }}
        className="mb-3 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
      <ul id="palette-list" role="listbox" aria-label="Results" className="flex flex-col gap-0.5">
        {items.map((i, idx) => (
          <li key={i.id} id={`palette-${i.id}`} role="option" aria-selected={idx === sel} onMouseMove={() => setActive(idx)} onClick={() => choose(i)} className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm", idx === sel && "bg-surface-2")}>
            <span className="truncate">{i.label}</span>
            <span className="shrink-0 text-xs text-muted">{i.hint}</span>
          </li>
        ))}
        {items.length === 0 ? <li className="px-3 py-6 text-center text-[13px] text-muted">No results for &ldquo;{query}&rdquo;</li> : null}
      </ul>
    </div>
  );
}
