"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Kbd } from "@/components/ui";
import { fuzzyScore } from "@/lib/fuzzy";
import { cn } from "@/components/ui";
import { useApp, useTaskForm } from "./context";

interface Item { id: string; label: string; hint: string; run: () => void }

function PaletteBody({ onClose }: { onClose: () => void }) {
  const { data } = useApp();
  const router = useRouter();
  const openTask = useTaskForm();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const items = useMemo(() => {
    const go = (href: string) => () => router.push(href);
    const actions: Item[] = [
      { id: "a-new", label: "New task", hint: "Action", run: () => openTask() },
      ...[["Dashboard", "/"], ["My tasks", "/my-tasks"], ["Projects", "/projects"], ["Tasks", "/tasks"], ["Calendar", "/calendar"], ["Team", "/team"], ["Activity", "/activity"], ["Reports", "/reports"], ["Settings", "/settings"]].map(([n, h]) => ({ id: `a-${h}`, label: `Go to ${n}`, hint: "Action", run: go(h!) })),
    ];
    const projects: Item[] = data.projects.map((p) => ({ id: p.id, label: `${p.key} ${p.name}`, hint: "Project", run: go(`/projects/${p.id}`) }));
    const tasks: Item[] = data.tasks.map((t) => {
      const k = `${data.projects.find((p) => p.id === t.projectId)?.key}-${t.number}`;
      return { id: t.id, label: `${k} ${t.title}`, hint: "Task", run: go(`/tasks/${t.id}`) };
    });
    const all = [...actions, ...projects, ...tasks];
    if (!q.trim()) return all.slice(0, 12);
    return all.map((i) => ({ i, s: fuzzyScore(q, i.label) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s).slice(0, 12).map((x) => x.i);
  }, [data, q, router, openTask]);

  useEffect(() => { list.current?.children[sel]?.scrollIntoView({ block: "nearest" }); }, [sel]);

  const choose = (i?: Item) => { if (!i) return; onClose(); i.run(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(items[sel]); }
  };

  return (
      <div onKeyDown={onKey}>
        <input
          autoFocus role="combobox" aria-expanded aria-controls="palette-list" aria-activedescendant={items[sel] ? `po-${items[sel]!.id}` : undefined}
          aria-label="Search tasks, projects and actions" placeholder="Search tasks, projects, actions…"
          className="mb-2 h-9 w-full rounded-md border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
        />
        <ul id="palette-list" role="listbox" ref={list} className="max-h-72 overflow-y-auto">
          {items.map((i, n) => (
            <li key={i.id} id={`po-${i.id}`} role="option" aria-selected={n === sel} onMouseEnter={() => setSel(n)} onClick={() => choose(i)}
              className={cn("flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm", n === sel && "bg-surface-2")}>
              <span className="truncate">{i.label}</span><span className="ml-3 text-xs text-muted">{i.hint}</span>
            </li>
          ))}
          {items.length === 0 ? <li className="px-3 py-6 text-center text-[13px] text-muted">No results</li> : null}
        </ul>
        <p className="mt-2 text-xs text-muted"><Kbd>↑</Kbd> <Kbd>↓</Kbd> to move, <Kbd>Enter</Kbd> to open, <Kbd>Esc</Kbd> to close</p>
      </div>
  );
}

export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title="Command palette">{open ? <PaletteBody onClose={onClose} /> : null}</Modal>;
}
