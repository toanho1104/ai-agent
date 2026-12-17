"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, cn } from "@/components/ui";
import { useUI, useUIHost } from "@/components/ui-state";
import { fuzzyFilter } from "@/lib/fuzzy";
import { useLoaded, useTaskLookup } from "@/store/hooks";

type Item = { id: string; label: string; hint: string; run: () => void };

const PAGES: Array<[string, string]> = [
  ["Dashboard", "/"], ["My tasks", "/my-tasks"], ["Projects", "/projects"], ["Tasks", "/tasks"], ["Calendar", "/calendar"],
  ["Team", "/team"], ["Activity", "/activity"], ["Reports", "/reports"], ["Settings", "/settings"],
];
const MAX = 30;

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useUIHost();
  return (
    <Modal open={paletteOpen} onClose={() => setPaletteOpen(false)} title="Command palette" className="max-w-xl">
      {paletteOpen ? <PaletteBody onClose={() => setPaletteOpen(false)} /> : null}
    </Modal>
  );
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const d = useLoaded();
  const lookup = useTaskLookup();
  const router = useRouter();
  const { openTaskForm } = useUI();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, []);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => { onClose(); router.push(href); };
    const actions: Item[] = [
      { id: "a-new", label: "New task", hint: "Action", run: () => { onClose(); openTaskForm(); } },
      ...PAGES.map(([name, href]): Item => ({ id: `a-${href}`, label: `Go to ${name}`, hint: "Action", run: go(href) })),
    ];
    const projects: Item[] = d.projects.map((p) => ({ id: `p-${p.id}`, label: `${p.name} (${p.key})`, hint: "Project", run: go(`/projects/${p.id}`) }));
    const tasks = fuzzyFilter(d.tasks, query, (t) => `${lookup.code(t)} ${t.title}`);
    const taskItems: Item[] = (query.trim() ? tasks : tasks.slice(0, 5)).map((t) => ({
      id: `t-${t.id}`,
      label: `${lookup.code(t)}  ${t.title}`,
      hint: "Task",
      run: go(`/tasks/${t.id}`),
    }));
    return [
      ...fuzzyFilter(actions, query, (i) => i.label),
      ...fuzzyFilter(projects, query, (i) => i.label),
      ...taskItems,
    ].slice(0, MAX);
  }, [d.projects, d.tasks, query, lookup, onClose, router, openTaskForm]);

  const current = Math.min(active, Math.max(0, items.length - 1));
  useEffect(() => {
    document.getElementById(`palette-opt-${current}`)?.scrollIntoView?.({ block: "nearest" });
  }, [current]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(items.length ? (current + 1) % items.length : 0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(items.length ? (current - 1 + items.length) % items.length : 0); }
    else if (e.key === "Enter") { e.preventDefault(); items[current]?.run(); }
  };

  return (
    <div>
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded="true"
        aria-controls="palette-listbox"
        aria-activedescendant={items.length ? `palette-opt-${current}` : undefined}
        aria-autocomplete="list"
        aria-label="Search tasks, projects and actions"
        placeholder="Search tasks, projects, actions..."
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onKeyDown={onKeyDown}
        className="h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text placeholder:text-muted"
      />
      <ul id="palette-listbox" role="listbox" aria-label="Results" className="mt-3 max-h-80 overflow-y-auto">
        {items.map((it, i) => (
          <li
            key={it.id}
            id={`palette-opt-${i}`}
            role="option"
            aria-selected={i === current}
            onMouseMove={() => setActive(i)}
            onClick={it.run}
            className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm", i === current && "bg-surface-2")}
          >
            <span className="truncate">{it.label}</span>
            <span className="shrink-0 text-xs text-muted">{it.hint}</span>
          </li>
        ))}
      </ul>
      {items.length === 0 ? <p className="py-6 text-center text-[13px] text-muted">No results for &ldquo;{query}&rdquo;.</p> : null}
    </div>
  );
}
