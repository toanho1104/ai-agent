"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { DueDate, LabelChip, PriorityBadge, UserAvatar, useCode } from "@/components/app/bits";
import { useApp, useTaskForm } from "@/components/app/context";
import { FilterBar, useFilters } from "@/components/app/FilterBar";
import { NotFound } from "@/components/app/Shell";
import { Badge, Button, cn, EmptyState, PageHeader, Select } from "@/components/ui";
import * as A from "@/lib/actions";
import { applyFilters, hasFilters } from "@/lib/filters";
import { STATUSES, STATUS_LABEL } from "@/lib/labels";
import type { ID, Task, TaskStatus } from "@/lib/types";

export default function Board() {
  const { id } = useParams<{ id: string }>();
  const { data, run, today } = useApp();
  const { filters, setFilters } = useFilters();
  const openTask = useTaskForm();
  const code = useCode();
  const [drag, setDrag] = useState<ID | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; beforeId: ID | null } | null>(null);
  const p = data.projects.find((x) => x.id === id);
  if (!p) return <NotFound what="Project" />;
  const readOnly = p.status === "archived";
  const all = data.tasks.filter((t) => t.projectId === p.id);
  const shown = applyFilters(all, { ...filters, project: p.id }, { projects: data.projects, today, weekStartsOn: data.settings.weekStartsOn });
  const fullCol = (s: TaskStatus, skip?: ID) => all.filter((t) => t.status === s && t.id !== skip).sort((a, b) => a.order - b.order);

  const move = (taskId: ID, status: TaskStatus, beforeId: ID | null) => {
    const col = fullCol(status, taskId);
    const idx = beforeId ? col.findIndex((t) => t.id === beforeId) : col.length;
    run((d, c) => A.moveTask(d, taskId, status, idx < 0 ? col.length : idx, c));
  };
  const shift = (t: Task, delta: number) => {
    const idx = fullCol(t.status).findIndex((x) => x.id === t.id);
    run((d, c) => A.moveTask(d, t.id, t.status, idx + delta, c));
  };

  return (
    <>
      <PageHeader title={`${p.name} board`} description={readOnly ? undefined : "Drag cards between columns, or use the buttons on each card."}
        actions={<Link href={`/projects/${p.id}`} className="text-[13px] text-primary hover:underline">Project overview</Link>} />
      {readOnly ? <div className="mb-4"><Badge tone="warning">This project is archived. The board is read-only.</Badge></div> : null}
      <FilterBar filters={filters} setFilters={setFilters} hideProject />
      {hasFilters(filters) && shown.length === 0 ? <EmptyState title="No tasks match these filters" action={<Button variant="secondary" onClick={() => setFilters({ ...filters, q: "", status: [], priority: [], assignee: "", labels: [], due: "" })}>Clear filters</Button>} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUSES.map((s) => {
            const col = shown.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
            return (
              <section
                key={s} aria-label={`${STATUS_LABEL[s]} column`}
                onDragOver={(e) => { if (drag && !readOnly) { e.preventDefault(); setOver((o) => (o?.status === s ? o : { status: s, beforeId: null })); } }}
                onDrop={(e) => { e.preventDefault(); if (drag && over) move(drag, over.status, over.beforeId); setDrag(null); setOver(null); }}
                className={cn("flex min-h-40 flex-col gap-2 rounded-lg bg-surface-2 p-3", over?.status === s && "ring-2 ring-ring")}
              >
                <header className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold">{STATUS_LABEL[s]} <span className="text-[13px] font-normal text-muted">({col.length})</span></h2>
                  <Button variant="ghost" size="sm" aria-label={`Add task to ${STATUS_LABEL[s]}`} disabled={readOnly} onClick={() => openTask({ projectId: p.id, status: s })}>+</Button>
                </header>
                {col.map((t) => {
                  const done = t.subtasks.filter((x) => x.done).length;
                  return (
                    <article
                      key={t.id} draggable={!readOnly} aria-label={`${code(t)} ${t.title}`}
                      onDragStart={(e) => { setDrag(t.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.id); }}
                      onDragEnd={() => { setDrag(null); setOver(null); }}
                      onDragOver={(e) => {
                        if (!drag || readOnly) return;
                        e.preventDefault(); e.stopPropagation();
                        const r = e.currentTarget.getBoundingClientRect();
                        const after = e.clientY > r.top + r.height / 2;
                        const next = after ? col[col.indexOf(t) + 1]?.id ?? null : t.id;
                        setOver({ status: s, beforeId: next === drag ? null : next });
                      }}
                      className={cn("flex flex-col gap-2 rounded-md border border-border bg-surface p-3 shadow-sm", drag === t.id && "opacity-50", over?.status === s && over.beforeId === t.id && "border-t-2 border-t-primary")}
                    >
                      <div className="flex items-center justify-between text-xs text-muted"><span className="font-mono">{code(t)}</span><PriorityBadge priority={t.priority} /></div>
                      <Link href={`/tasks/${t.id}`} className="text-sm font-medium hover:underline">{t.title}</Link>
                      {t.labelIds.length ? <div className="flex flex-wrap gap-1">{t.labelIds.map((l) => { const x = data.labels.find((y) => y.id === l); return x ? <LabelChip key={l} label={x} /> : null; })}</div> : null}
                      <div className="flex items-center justify-between text-xs">
                        <DueDate task={t} />
                        <span className="flex items-center gap-2">
                          {t.subtasks.length ? <span className="text-muted" aria-label={`${done} of ${t.subtasks.length} subtasks done`}>{done}/{t.subtasks.length}</span> : null}
                          <UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={20} />
                        </span>
                      </div>
                      {readOnly ? null : (
                        <div className="flex items-center gap-1 border-t border-border pt-2">
                          <Select aria-label={`Move ${code(t)} to column`} className="h-7 flex-1 text-xs" value={t.status} onChange={(e) => move(t.id, e.target.value as TaskStatus, null)}>
                            {STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
                          </Select>
                          <Button variant="ghost" size="sm" aria-label={`Move ${code(t)} up`} onClick={() => shift(t, -1)}>↑</Button>
                          <Button variant="ghost" size="sm" aria-label={`Move ${code(t)} down`} onClick={() => shift(t, 1)}>↓</Button>
                        </div>
                      )}
                    </article>
                  );
                })}
                {col.length === 0 ? <p className="py-4 text-center text-[13px] text-muted">No tasks</p> : null}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
