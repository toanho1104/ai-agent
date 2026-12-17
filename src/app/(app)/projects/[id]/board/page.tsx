"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, EmptyState, PageHeader, cn } from "@/components/ui";
import { FilterBar } from "@/components/app/FilterBar";
import { TaskCard } from "@/components/app/TaskCard";
import { useFilters } from "@/components/app/useFilters";
import { useUi } from "@/components/app/UiProvider";
import { Icon } from "@/components/app/icons";
import { moveTask } from "@/lib/actions";
import { todayISO } from "@/lib/clock";
import { applyFilters, hasFilters } from "@/lib/filters";
import { STATUSES, STATUS_LABEL, sortByOrder } from "@/lib/selectors";
import { act, useDB } from "@/lib/store";
import type { TaskStatus } from "@/lib/types";

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const d = useDB();
  const ui = useUi();
  const { filters, setFilters, clear } = useFilters();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; beforeId: string | null } | null>(null);
  const project = d.projects.find((p) => p.id === id);
  if (!project) return <EmptyState title="Project not found" action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>} />;
  const archived = project.status === "archived";
  const all = d.tasks.filter((t) => t.projectId === project.id);
  const visible = applyFilters(all, { ...filters, project: "" }, { projects: d.projects, today: todayISO(), weekStartsOn: d.settings.weekStartsOn });
  const columns = STATUSES.map((s) => ({ status: s, tasks: sortByOrder(visible.filter((t) => t.status === s)) }));

  const drop = (status: TaskStatus, beforeId: string | null) => {
    if (dragId && !archived) act((x, actor) => moveTask(x, dragId, status, beforeId, actor));
    setDragId(null);
    setOver(null);
  };

  return (
    <>
      <PageHeader
        title={`${project.name} board`}
        description={archived ? "This project is archived. The board is read-only." : "Drag cards between columns, or use the card menu to move them with the keyboard."}
        actions={
          <>
            <Link href={`/projects/${project.id}`} className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2">Overview</Link>
            <Button disabled={archived} onClick={() => ui.newTask({ projectId: project.id })}>New task</Button>
          </>
        }
      />
      {archived ? <div className="mb-4"><Badge tone="warning">Archived: board disabled</Badge></div> : null}
      <FilterBar filters={filters} onChange={setFilters} onClear={clear} hide={["project"]} />
      {hasFilters(filters) && visible.length === 0 ? (
        <EmptyState title="No tasks match these filters" description="Try changing or clearing a filter." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((col) => (
            <section
              key={col.status}
              aria-label={`${STATUS_LABEL[col.status]} column`}
              onDragOver={(e) => { if (dragId && !archived) { e.preventDefault(); if (!over || over.status !== col.status || over.beforeId !== null) setOver({ status: col.status, beforeId: null }); } }}
              onDrop={(e) => { e.preventDefault(); drop(col.status, over?.status === col.status ? over.beforeId : null); }}
              className={cn("flex min-h-48 flex-col rounded-lg bg-surface-2 p-3", over?.status === col.status && "ring-2 ring-ring")}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold">{STATUS_LABEL[col.status]} <span className="ml-1 text-[13px] font-normal text-muted" aria-label={`${col.tasks.length} tasks`}>{col.tasks.length}</span></h2>
                <button type="button" disabled={archived} aria-label={`Add task to ${STATUS_LABEL[col.status]}`} onClick={() => ui.newTask({ projectId: project.id, status: col.status })} className="rounded-md p-1 text-muted hover:bg-surface hover:text-text disabled:opacity-50"><Icon name="plus" size={16} /></button>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                {col.tasks.length === 0 ? <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[13px] text-muted">No tasks</p> : null}
                {col.tasks.map((t, i) => (
                  <div
                    key={t.id}
                    onDragOver={(e) => {
                      if (!dragId || archived) return;
                      e.preventDefault();
                      e.stopPropagation();
                      const r = e.currentTarget.getBoundingClientRect();
                      const before = e.clientY < r.top + r.height / 2 ? t.id : (col.tasks[i + 1]?.id ?? null);
                      if (!over || over.status !== col.status || over.beforeId !== before) setOver({ status: col.status, beforeId: before });
                    }}
                    className={cn(over?.status === col.status && over.beforeId === t.id && dragId !== t.id && "border-t-2 border-primary pt-1")}
                  >
                    <TaskCard
                      task={t}
                      disabled={archived}
                      dragging={dragId === t.id}
                      onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.id); setDragId(t.id); }}
                      onDragEnd={() => { setDragId(null); setOver(null); }}
                      canUp={i > 0}
                      canDown={i < col.tasks.length - 1}
                      onMove={(to) => {
                        if ("status" in to) act((x, actor) => moveTask(x, t.id, to.status, null, actor));
                        else if (to.dir === "up") act((x, actor) => moveTask(x, t.id, col.status, col.tasks[i - 1]!.id, actor));
                        else act((x, actor) => moveTask(x, t.id, col.status, col.tasks[i + 2]?.id ?? null, actor));
                      }}
                    />
                  </div>
                ))}
                {over?.status === col.status && over.beforeId === null && dragId && col.tasks.length > 0 ? <div className="h-1 rounded-full bg-primary" aria-hidden /> : null}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
