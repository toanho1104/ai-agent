"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, cn, Modal } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { fuzzyScore } from "@/lib/fuzzy";
import { taskCode } from "@/lib/ops";

interface Item { id: string; kind: "Task" | "Project" | "Action"; label: string; hint?: string; run: () => void }

interface Props {
  open: boolean;
  onClose: () => void;
  onNewTask: () => void;
  onNewProject: () => void;
  onHelp: () => void;
  onToggleTheme: () => void;
}

export function CommandPalette(props: Props) {
  return (
    <Modal open={props.open} onClose={props.onClose} title="Command palette">
      {props.open ? <PaletteBody {...props} /> : null}
    </Modal>
  );
}

function PaletteBody({ onClose, onNewTask, onNewProject, onHelp, onToggleTheme }: Props) {
  const { data } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo<Item[]>(() => {
    const go = (label: string, href: string): Item => ({ id: `go:${href}`, kind: "Action", label: `Go to ${label}`, run: () => router.push(href) });
    const actions: Item[] = [
      { id: "new-task", kind: "Action", label: "New task", hint: "n", run: onNewTask },
      { id: "new-project", kind: "Action", label: "New project", run: onNewProject },
      go("Dashboard", "/"), go("My tasks", "/my-tasks"), go("Projects", "/projects"), go("Tasks", "/tasks"), go("Calendar", "/calendar"),
      go("Team", "/team"), go("Activity", "/activity"), go("Reports", "/reports"), go("Settings", "/settings"), go("Labels", "/settings/labels"), go("Data settings", "/settings/data"),
      { id: "theme", kind: "Action", label: "Toggle theme", run: onToggleTheme },
      { id: "help", kind: "Action", label: "Show keyboard shortcuts", hint: "?", run: onHelp },
    ];
    const projects: Item[] = data.projects.map((p) => ({ id: `p:${p.id}`, kind: "Project", label: `${p.name}`, hint: p.key, run: () => router.push(`/projects/${p.id}`) }));
    const tasks: Item[] = data.tasks.map((t) => ({ id: `t:${t.id}`, kind: "Task", label: `${taskCode(data, t)} ${t.title}`, run: () => router.push(`/tasks/${t.id}`) }));
    const q = query.trim();
    if (!q) return [...actions.slice(0, 6), ...projects.slice(0, 4)];
    return [...actions, ...projects, ...tasks]
      .map((it) => ({ it, s: fuzzyScore(q, it.label) }))
      .filter((x): x is { it: Item; s: number } => x.s !== null)
      .sort((a, b) => b.s - a.s)
      .slice(0, 20)
      .map((x) => x.it);
  }, [data, query, router, onNewTask, onNewProject, onHelp, onToggleTheme]);

  const sel = Math.min(active, Math.max(items.length - 1, 0));
  const choose = (it: Item | undefined) => { if (!it) return; onClose(); it.run(); };

  return (
    <div>
      <input
        data-autofocus
        role="combobox"
        aria-expanded
        aria-controls="palette-list"
        aria-activedescendant={items[sel] ? `palette-${items[sel].id}` : undefined}
        aria-label="Search tasks, projects and actions"
        placeholder="Search tasks, projects, actions…"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive(Math.min(sel + 1, items.length - 1)); listRef.current?.children[Math.min(sel + 1, items.length - 1)]?.scrollIntoView({ block: "nearest" }); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(sel - 1, 0)); listRef.current?.children[Math.max(sel - 1, 0)]?.scrollIntoView({ block: "nearest" }); }
          else if (e.key === "Enter") { e.preventDefault(); choose(items[sel]); }
        }}
        className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-text placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ring"
      />
      {items.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-muted">No results for “{query}”.</p>
      ) : (
        <ul id="palette-list" role="listbox" aria-label="Results" ref={listRef} className="mt-3 max-h-80 overflow-y-auto">
          {items.map((it, i) => (
            <li
              key={it.id}
              id={`palette-${it.id}`}
              role="option"
              aria-selected={i === sel}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(it)}
              className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2", i === sel && "bg-surface-2")}
            >
              <span className="truncate">{it.label}</span>
              <span className="flex shrink-0 items-center gap-2">
                {it.hint ? <span className="text-xs text-muted">{it.hint}</span> : null}
                <Badge tone={it.kind === "Task" ? "info" : it.kind === "Project" ? "primary" : "neutral"}>{it.kind}</Badge>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
