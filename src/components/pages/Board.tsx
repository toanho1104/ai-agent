"use client";
import Link from "next/link";
import { useState } from "react";
import { useData, useMutate, useToday } from "@/components/app/AppProvider";
import { FilterBar } from "@/components/app/FilterBar";
import { NotFound } from "@/components/app/NotFound";
import { DueDate, LabelChip, PriorityBadge, subtaskProgress, UserAvatar, useTaskCode } from "@/components/app/TaskBits";
import { useTaskModal } from "@/components/app/TaskModal";
import { useTaskFilters } from "@/components/app/useTaskFilters";
import { Badge, Button, cn, ColorDot, EmptyState } from "@/components/ui";
import { moveTask } from "@/lib/actions";
import { STATUSES, STATUS_LABEL } from "@/lib/constants";
import { applyFilters, countActiveFilters } from "@/lib/filters";
import type { Task, TaskStatus } from "@/lib/types";

interface Drop { status: TaskStatus; index: number }

export function Board({ id }: { id: string }) {
  const data = useData();
  const mutate = useMutate();
  const today = useToday();
  const code = useTaskCode();
  const { openNew } = useTaskModal();
  const { filters, setFilters, clear } = useTaskFilters();
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <NotFound what="Project" href="/projects" back="Back to projects" />;
  const disabled = project.status === "archived";
  const all = data.tasks.filter((t) => t.projectId === id);
  const visible = applyFilters(all, { ...filters, project: "" }, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
  const visibleIds = new Set(visible.map((t) => t.id));
  const column = (s: TaskStatus, onlyVisible = true) => all.filter((t) => t.status === s && (!onlyVisible || visibleIds.has(t.id))).sort((a, b) => a.order - b.order);
  const filtered = countActiveFilters({ ...filters, project: "" }) > 0;

  /** Move to `index` within the visible column; translated to a position among all tasks of the column. */
  function move(taskId: string, status: TaskStatus, visibleIndex: number) {
    const vis = column(status).filter((t) => t.id !== taskId);
    const full = column(status, false).filter((t) => t.id !== taskId);
    const before = vis[visibleIndex];
    const index = before ? full.findIndex((t) => t.id === before.id) : full.length;
    mutate((d, c) => moveTask(d, taskId, status, index, c));
  }
  function nudge(t: Task, dir: -1 | 1, axis: "col" | "row") {
    if (axis === "col") {
      const next = STATUSES[STATUSES.indexOf(t.status) + dir];
      if (next) move(t.id, next, column(next).length);
    } else {
      const list = column(t.status);
      const i = list.findIndex((x) => x.id === t.id);
      const target = i + dir;
      if (target >= 0 && target < list.length) move(t.id, t.status, dir === -1 ? target : target + 1);
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ColorDot color={project.color} className="size-3.5" />
          <h1 className="text-xl font-semibold tracking-tight">{project.name} board</h1>
          {disabled ? <Badge tone="warning">Archived</Badge> : null}
        </div>
        <Link href={`/projects/${id}`} className="text-[13px] text-primary hover:underline">Project overview</Link>
      </div>
      {disabled ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-sm text-warning">This project is archived. The board is read-only.</p> : null}
      <FilterBar filters={filters} onChange={setFilters} onClear={clear} hideProject />
      {all.length === 0 ? <EmptyState title="No tasks yet" description="Add a task from any column's + button." /> : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((s) => {
          const list = column(s);
          return (
            <section
              key={s}
              aria-label={`${STATUS_LABEL[s]} column`}
              onDragOver={(e) => { if (dragId && !disabled) { e.preventDefault(); if (!(e.target as HTMLElement).closest("[data-card]")) setDrop({ status: s, index: list.filter((t) => t.id !== dragId).length }); } }}
              onDrop={(e) => { e.preventDefault(); if (dragId && drop && !disabled) move(dragId, drop.status, drop.index); setDragId(null); setDrop(null); }}
              className={cn("flex min-h-40 flex-col rounded-lg border border-border bg-surface-2 p-3", drop?.status === s && "ring-2 ring-ring")}
            >
              <header className="mb-3 flex items-center justify-between">
                <h2 className="text-[13px] font-semibold">{STATUS_LABEL[s]} <Badge className="ml-1">{list.length}</Badge></h2>
                <Button variant="ghost" size="sm" disabled={disabled} aria-label={`Add task to ${STATUS_LABEL[s]}`} onClick={() => openNew({ projectId: id, status: s })}>+</Button>
              </header>
              <ul className="flex flex-1 flex-col gap-2">
                {list.map((t, idx) => (
                  <li
                    key={t.id}
                    data-card
                    draggable={!disabled}
                    onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; setDragId(t.id); }}
                    onDragEnd={() => { setDragId(null); setDrop(null); }}
                    onDragOver={(e) => {
                      if (!dragId || disabled) return;
                      e.preventDefault();
                      const r = e.currentTarget.getBoundingClientRect();
                      const after = e.clientY > r.top + r.height / 2;
                      const without = list.filter((x) => x.id !== dragId);
                      const pos = without.findIndex((x) => x.id === t.id);
                      setDrop({ status: s, index: pos < 0 ? without.length : pos + (after ? 1 : 0) });
                    }}
                    className={cn("group rounded-md border border-border bg-surface p-3 shadow-sm", dragId === t.id && "opacity-50", drop?.status === s && drop.index === idx && dragId !== t.id && "border-t-2 border-t-primary")}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2"><span className="font-mono text-xs text-muted">{code(t)}</span><PriorityBadge priority={t.priority} /></div>
                    <Link href={`/tasks/${t.id}`} className="text-sm font-medium hover:underline">{t.title}</Link>
                    {t.labelIds.length ? <div className="mt-2 flex flex-wrap gap-1">{t.labelIds.map((l) => data.labels.find((x) => x.id === l)).filter((l) => !!l).map((l) => <LabelChip key={l.id} label={l} />)}</div> : null}
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2"><DueDate task={t} />{subtaskProgress(t) ? <span className="text-muted" title="Subtasks done">☑ {subtaskProgress(t)}</span> : null}</span>
                      <UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={22} />
                    </div>
                    {disabled ? null : (
                      <div role="group" aria-label={`Move ${code(t)}`} className="mt-2 flex gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                        <Button variant="secondary" size="sm" aria-label={`Move ${code(t)} to previous column`} disabled={s === "todo"} onClick={() => nudge(t, -1, "col")}>←</Button>
                        <Button variant="secondary" size="sm" aria-label={`Move ${code(t)} to next column`} disabled={s === "done"} onClick={() => nudge(t, 1, "col")}>→</Button>
                        <Button variant="secondary" size="sm" aria-label={`Move ${code(t)} up`} disabled={idx === 0} onClick={() => nudge(t, -1, "row")}>↑</Button>
                        <Button variant="secondary" size="sm" aria-label={`Move ${code(t)} down`} disabled={idx === list.length - 1} onClick={() => nudge(t, 1, "row")}>↓</Button>
                      </div>
                    )}
                  </li>
                ))}
                {list.length === 0 ? <li className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[13px] text-muted">{filtered ? "No matching tasks" : "No tasks"}</li> : null}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
