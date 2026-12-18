"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type DragEvent } from "react";
import { Avatar, Badge, Button, EmptyState, PageHeader, Select, cn } from "@/components/ui";
import { useApp, useUi } from "@/components/AppContext";
import { FilterBar, useTaskFilters } from "@/components/FilterBar";
import { Icons } from "@/components/Icons";
import { DueDate, LabelChip, PriorityBadge, SubtaskProgress } from "@/components/TaskBits";
import { filterTasks, hasFilters } from "@/lib/filters";
import { STATUS_LABEL, STATUS_ORDER, moveTask } from "@/lib/ops";
import type { Task, TaskStatus } from "@/lib/types";

interface DropTarget { status: TaskStatus; beforeId: string | null }

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const app = useApp();
  const { openTaskForm } = useUi();
  const [filters, setFilters, clearFilters] = useTaskFilters();
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<DropTarget | null>(null);
  const project = app.projects.get(id);
  if (!project) return <EmptyState title="Project not found" action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>} />;
  const archived = project.status === "archived";
  const all = app.data.tasks.filter((t) => t.projectId === project.id);
  const visible = filterTasks(all, { ...filters, project: "" }, { today: app.today, weekStartsOn: app.weekStartsOn, codeOf: app.code });
  const column = (s: TaskStatus) => all.filter((t) => t.status === s).sort((a, b) => a.order - b.order);

  const move = (taskId: string, status: TaskStatus, index: number) => app.act((d, actor) => moveTask(d, taskId, status, index, actor));

  function drop(status: TaskStatus) {
    if (!dragId || archived) return;
    const col = column(status).filter((t) => t.id !== dragId);
    const idx = target?.beforeId ? col.findIndex((t) => t.id === target.beforeId) : col.length;
    move(dragId, status, idx < 0 ? col.length : idx);
    setDragId(null); setTarget(null);
  }
  const overCard = (e: DragEvent, status: TaskStatus, t: Task) => {
    if (!dragId) return;
    e.preventDefault(); e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const after = e.clientY > r.top + r.height / 2;
    const col = visible.filter((x) => x.status === status && x.id !== dragId).sort((a, b) => a.order - b.order);
    const i = col.findIndex((x) => x.id === t.id);
    setTarget({ status, beforeId: after ? col[i + 1]?.id ?? null : t.id });
  };

  return (
    <>
      <PageHeader
        title={`${project.name} board`}
        description={archived ? "Archived project: the board is read-only." : "Drag cards between columns, or use the move controls on each card."}
        actions={<><Link href={`/projects/${project.id}`} className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2">Overview</Link><Button disabled={archived} onClick={() => openTaskForm({ projectId: project.id })}>New task</Button></>}
      />
      <FilterBar filters={filters} onChange={setFilters} onClear={clearFilters} hideProject />
      {hasFilters(filters) && visible.length === 0 ? <EmptyState title="No tasks match your filters" description="Try changing or clearing the filters." action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_ORDER.map((s) => {
            const cards = visible.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
            return (
              <section
                key={s}
                aria-label={`${STATUS_LABEL[s]} column`}
                onDragOver={(e) => { if (dragId && !archived) { e.preventDefault(); if (target?.status !== s || target.beforeId !== null && !cards.some((c) => c.id === target.beforeId)) setTarget({ status: s, beforeId: null }); } }}
                onDrop={(e) => { e.preventDefault(); drop(s); }}
                className={cn("flex min-h-40 flex-col gap-2 rounded-lg bg-surface-2 p-3", target?.status === s && dragId && "ring-2 ring-ring")}
              >
                <header className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold">{STATUS_LABEL[s]} <Badge>{cards.length}</Badge></h2>
                  <button type="button" disabled={archived} aria-label={`Add task to ${STATUS_LABEL[s]}`} onClick={() => openTaskForm({ projectId: project.id, status: s })} className="rounded-md p-1 text-muted hover:bg-surface disabled:opacity-40">{Icons.plus}</button>
                </header>
                {cards.length === 0 ? <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[13px] text-muted">No tasks</p> : null}
                {cards.map((t, i) => {
                  const assignee = t.assigneeId ? app.users.get(t.assigneeId) : null;
                  const colAll = column(s);
                  const pos = colAll.findIndex((x) => x.id === t.id);
                  return (
                    <div key={t.id}>
                      {target?.status === s && target.beforeId === t.id && dragId !== t.id ? <div className="mb-2 h-0.5 rounded bg-primary" aria-hidden /> : null}
                      <article
                        draggable={!archived}
                        onDragStart={(e) => { setDragId(t.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.id); }}
                        onDragEnd={() => { setDragId(null); setTarget(null); }}
                        onDragOver={(e) => overCard(e, s, t)}
                        aria-label={`${app.code(t)} ${t.title}`}
                        className={cn("rounded-md border border-border bg-surface p-3 shadow-sm", !archived && "cursor-grab", dragId === t.id && "opacity-50")}
                      >
                        <div className="mb-1 flex items-center justify-between text-xs text-muted"><span className="font-mono">{app.code(t)}</span><PriorityBadge priority={t.priority} /></div>
                        <Link href={`/tasks/${t.id}`} className="text-sm font-medium hover:underline">{t.title}</Link>
                        {t.labelIds.length ? <div className="mt-2 flex flex-wrap gap-1">{t.labelIds.map((l) => app.labels.get(l)).filter((l) => !!l).map((l) => <LabelChip key={l!.id} label={l!} />)}</div> : null}
                        <div className="mt-2 flex items-center justify-between gap-2 text-xs"><DueDate task={t} /><span className="flex items-center gap-2"><SubtaskProgress task={t} />{assignee ? <Avatar name={assignee.name} color={assignee.color} size={22} /> : null}</span></div>
                        {!archived ? (
                          <div className="mt-2 flex items-center gap-1 border-t border-border pt-2">
                            <Select aria-label={`Move ${app.code(t)} to column`} value={t.status} onChange={(e) => move(t.id, e.target.value as TaskStatus, column(e.target.value as TaskStatus).length)} className="h-7 flex-1 text-xs">
                              {STATUS_ORDER.map((o) => <option key={o} value={o}>{STATUS_LABEL[o]}</option>)}
                            </Select>
                            <button type="button" aria-label={`Move ${app.code(t)} up`} disabled={pos <= 0} onClick={() => move(t.id, s, pos - 1)} className="rounded-sm p-1 text-muted hover:bg-surface-2 disabled:opacity-30">{Icons.up}</button>
                            <button type="button" aria-label={`Move ${app.code(t)} down`} disabled={pos >= colAll.length - 1} onClick={() => move(t.id, s, pos + 1)} className="rounded-sm p-1 text-muted hover:bg-surface-2 disabled:opacity-30">{Icons.down}</button>
                          </div>
                        ) : null}
                      </article>
                      {i === cards.length - 1 && target?.status === s && target.beforeId === null && dragId ? <div className="mt-2 h-0.5 rounded bg-primary" aria-hidden /> : null}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
