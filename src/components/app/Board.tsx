"use client";
import { useMemo, useState, type DragEvent } from "react";
import { Badge, Button, cn, EmptyState } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import type { Project, TaskStatus } from "@/lib/types";
import { filterTasks, STATUS_LABEL, STATUSES, type TaskFilters } from "@/lib/filters";
import { useUi } from "./ui-context";
import { TaskCard } from "./TaskCard";

export function Board({ project, filters, filtersActive, onClear }: { project: Project; filters: TaskFilters; filtersActive: boolean; onClear: () => void }) {
  const { data, actions, today } = useApp();
  const { openTaskForm } = useUi();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; beforeId: string | null } | null>(null);
  const disabled = project.status === "archived";

  const columns = useMemo(() => {
    const tasks = filterTasks(data.tasks.filter((t) => t.projectId === project.id), filters, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
    return STATUSES.map((s) => ({ status: s, tasks: tasks.filter((t) => t.status === s).sort((a, b) => a.order - b.order) }));
  }, [data, project.id, filters, today]);

  const total = columns.reduce((n, c) => n + c.tasks.length, 0);

  const onCardOver = (status: TaskStatus, idx: number) => (e: DragEvent) => {
    if (!dragId) return;
    e.preventDefault();
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const col = columns.find((c) => c.status === status)!.tasks;
    const beforeId = e.clientY < r.top + r.height / 2 ? col[idx]!.id : (col[idx + 1]?.id ?? null);
    setOver((o) => (o?.status === status && o.beforeId === beforeId ? o : { status, beforeId }));
  };
  const drop = (status: TaskStatus) => (e: DragEvent) => {
    e.preventDefault();
    if (dragId && over && over.status === status && over.beforeId !== dragId) actions.moveTask(dragId, status, over.beforeId);
    setDragId(null);
    setOver(null);
  };

  if (filtersActive && total === 0) {
    return <EmptyState title="No tasks match these filters" description="Try removing a filter to see more tasks." action={<Button variant="secondary" onClick={onClear}>Clear filters</Button>} />;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {columns.map((col) => (
        <section
          key={col.status}
          aria-label={`${STATUS_LABEL[col.status]}, ${col.tasks.length} tasks`}
          onDragOver={(e) => { if (!dragId) return; e.preventDefault(); setOver((o) => (o?.status === col.status ? o : { status: col.status, beforeId: null })); }}
          onDrop={drop(col.status)}
          className={cn("flex min-h-40 flex-col rounded-lg bg-surface-2 p-3", over?.status === col.status && dragId && "ring-2 ring-ring")}
        >
          <header className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">{STATUS_LABEL[col.status]} <Badge>{col.tasks.length}</Badge></h2>
            {!disabled ? (
              <button type="button" aria-label={`Add task to ${STATUS_LABEL[col.status]}`} onClick={() => openTaskForm({ projectId: project.id, status: col.status })} className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-text">+</button>
            ) : null}
          </header>
          <ul className="flex flex-1 flex-col gap-2">
            {col.tasks.map((t, i) => (
              <TaskCard
                key={t.id}
                task={t}
                disabled={disabled}
                index={i}
                count={col.tasks.length}
                dropBefore={!!dragId && over?.status === col.status && over.beforeId === t.id && dragId !== t.id}
                onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; setDragId(t.id); }}
                onDragEnd={() => { setDragId(null); setOver(null); }}
                onDragOver={onCardOver(col.status, i)}
                onMove={(status, dir) => {
                  if (dir === "up") actions.moveTask(t.id, status, col.tasks[i - 1]?.id ?? null);
                  else if (dir === "down") actions.moveTask(t.id, status, col.tasks[i + 2]?.id ?? null);
                  else actions.moveTask(t.id, status, null);
                }}
              />
            ))}
          </ul>
          {col.tasks.length === 0 ? <p className="py-4 text-center text-[13px] text-muted">No tasks</p> : null}
          {dragId && over?.status === col.status && over.beforeId === null ? <div className="mt-2 h-0.5 rounded bg-primary" aria-hidden /> : null}
        </section>
      ))}
    </div>
  );
}
