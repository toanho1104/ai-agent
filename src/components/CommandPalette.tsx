"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, type KeyboardEvent } from "react";
import { Kbd, Modal, cn } from "@/components/ui";
import { fuzzyScore } from "@/lib/fuzzy";
import { updateSettings } from "@/lib/ops";
import { useApp, useUi } from "./AppContext";

interface Item { id: string; group: "Actions" | "Projects" | "Tasks"; label: string; hint?: string; run: () => void }

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useUi();
  if (!paletteOpen) return null;
  return <Palette onClose={() => setPaletteOpen(false)} />;
}

function Palette({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const router = useRouter();
  const { openTaskForm, openProjectForm } = useUi();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  const items = useMemo(() => {
    const go = (href: string) => () => router.push(href);
    const actions: Item[] = [
      { id: "a-new-task", group: "Actions", label: "New task", hint: "N", run: () => openTaskForm() },
      { id: "a-new-project", group: "Actions", label: "New project", run: () => openProjectForm(null) },
      { id: "a-dash", group: "Actions", label: "Go to Dashboard", hint: "G D", run: go("/") },
      { id: "a-my", group: "Actions", label: "Go to My tasks", run: go("/my-tasks") },
      { id: "a-projects", group: "Actions", label: "Go to Projects", hint: "G P", run: go("/projects") },
      { id: "a-tasks", group: "Actions", label: "Go to Tasks", hint: "G T", run: go("/tasks") },
      { id: "a-cal", group: "Actions", label: "Go to Calendar", hint: "G C", run: go("/calendar") },
      { id: "a-team", group: "Actions", label: "Go to Team", run: go("/team") },
      { id: "a-act", group: "Actions", label: "Go to Activity", run: go("/activity") },
      { id: "a-rep", group: "Actions", label: "Go to Reports", run: go("/reports") },
      { id: "a-set", group: "Actions", label: "Go to Settings", run: go("/settings") },
      { id: "a-theme", group: "Actions", label: "Toggle dark mode", run: () => app.update((d) => updateSettings(d, { theme: document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark" })) },
    ];
    const projects: Item[] = app.data.projects.map((p) => ({ id: `p-${p.id}`, group: "Projects", label: `${p.name} (${p.key})`, run: go(`/projects/${p.id}`) }));
    const tasks: Item[] = app.data.tasks.map((t) => ({ id: `t-${t.id}`, group: "Tasks", label: `${app.code(t)}  ${t.title}`, run: go(`/tasks/${t.id}`) }));
    const q = query.trim();
    if (!q) return [...actions.slice(0, 6), ...projects.slice(0, 3)];
    const rank = (list: Item[], limit: number) =>
      list.map((it) => ({ it, s: fuzzyScore(q, it.label) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.it);
    return [...rank(actions, 5), ...rank(projects, 4), ...rank(tasks, 8)];
  }, [query, app, router, openTaskForm, openProjectForm]);

  const sel = Math.min(index, Math.max(0, items.length - 1));
  const choose = (it: Item | undefined) => { if (!it) return; onClose(); it.run(); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setIndex((sel + 1) % Math.max(1, items.length)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((sel - 1 + items.length) % Math.max(1, items.length)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(items[sel]); }
  };

  return (
    <Modal open onClose={onClose} title="Command palette">
      <div onKeyDown={onKey}>
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[sel] ? `pal-${items[sel]!.id}` : undefined}
          aria-label="Search tasks, projects and actions"
          placeholder="Search tasks, projects, actions…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
          className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <ul id="palette-list" role="listbox" aria-label="Results" className="mt-3 flex flex-col gap-0.5">
          {items.length === 0 ? <li className="px-3 py-6 text-center text-[13px] text-muted">No results for “{query}”</li> : null}
          {items.map((it, i) => (
            <li
              key={it.id}
              id={`pal-${it.id}`}
              role="option"
              aria-selected={i === sel}
              onMouseMove={() => setIndex(i)}
              onClick={() => choose(it)}
              className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm", i === sel && "bg-surface-2")}
            >
              <span className="truncate">{it.label}</span>
              <span className="flex shrink-0 items-center gap-2 text-xs text-muted">{it.hint ? <Kbd>{it.hint}</Kbd> : null}{it.group}</span>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
