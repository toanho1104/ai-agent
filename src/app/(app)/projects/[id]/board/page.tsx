"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { Badge, Button, EmptyState, PageHeader, Select } from "@/components/ui";
import { moveTask } from "@/lib/actions";
import { filterTasks } from "@/lib/filters";
import type { Task, TaskStatus } from "@/lib/types";
import { mutate, useApp } from "@/components/app/AppProvider";
import { FilterBar, useUrlFilters } from "@/components/app/FilterBar";
import { DueDate, LabelChip, PriorityBadge, STATUSES, SubtaskProgress, UserAvatar, taskCodeOf } from "@/components/app/common";

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const { data, today, fmt, openTask } = useApp();
  const { filters, setFilters } = useUrlFilters();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; index: number } | null>(null);
  const [announce, setAnnounce] = useState("");
  const colRefs = useRef<Record<string, HTMLElement | null>>({});
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <EmptyState title="Project not found" action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>} />;
  const disabled = project.status === "archived";
  const projectTasks = data.tasks.filter((t) => t.projectId === project.id);
  const visible = filterTasks(projectTasks, { ...filters, project: "" }, { data, today, weekStartsOn: data.settings.weekStartsOn });
  const column = (s: TaskStatus, list: Task[]) => list.filter((t) => t.status === s).sort((a, b) => a.order - b.order);

  /** Map an index in the visible column to an index in the full column (filters may hide cards). */
  function fullIndex(status: TaskStatus, visIdx: number, movingId: string) {
    const vis = column(status, visible).filter((t) => t.id !== movingId);
    const full = column(status, projectTasks).filter((t) => t.id !== movingId);
    const next = vis[visIdx];
    return next ? full.findIndex((t) => t.id === next.id) : full.length;
  }
  function doMove(taskId: string, status: TaskStatus, visIdx: number) {
    const t = projectTasks.find((x) => x.id === taskId);
    if (!t) return;
    mutate((d, c) => moveTask(d, taskId, status, fullIndex(status, visIdx, taskId), c));
    setAnnounce(`Moved ${taskCodeOf(data, t)} to ${STATUSES.find((s) => s.id === status)!.label}`);
  }
  function indexFromPointer(status: TaskStatus, y: number) {
    const cards = [...(colRefs.current[status]?.querySelectorAll<HTMLElement>("[data-card]") ?? [])].filter((el) => el.dataset.card !== dragId);
    let idx = cards.length;
    for (let i = 0; i < cards.length; i++) {
      const r = cards[i]!.getBoundingClientRect();
      if (y < r.top + r.height / 2) { idx = i; break; }
    }
    return idx;
  }

  return (
    <>
      <PageHeader title={`${project.name} board`} description={project.key} actions={<Link href={`/projects/${project.id}`} className="text-[13px] text-primary hover:underline">Project overview</Link>} />
      {disabled ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-3 py-2 text-[13px] text-warning">This project is archived. The board is read-only.</p> : null}
      <FilterBar filters={filters} onChange={setFilters} hideProject />
      <p className="sr-only" aria-live="polite">{announce}</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((s) => {
          const list = column(s.id, visible);
          return (
            <section
              key={s.id}
              aria-label={`${s.label} column`}
              ref={(el) => { colRefs.current[s.id] = el; }}
              onDragOver={(e) => { if (disabled || !dragId) return; e.preventDefault(); setOver({ status: s.id, index: indexFromPointer(s.id, e.clientY) }); }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }}
              onDrop={(e) => { e.preventDefault(); if (dragId && over) doMove(dragId, over.status, over.index); setDragId(null); setOver(null); }}
              className={`flex min-h-48 flex-col gap-2 rounded-lg bg-surface-2 p-3 ${over?.status === s.id ? "ring-2 ring-ring" : ""}`}
            >
              <header className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[13px] font-semibold">{s.label} <Badge tone={s.tone} aria-label={`${list.length} tasks`}>{list.length}</Badge></h2>
                {disabled ? null : <Button size="sm" variant="ghost" aria-label={`Add task to ${s.label}`} onClick={() => openTask({ projectId: project.id, status: s.id })}>+</Button>}
              </header>
              {list.length === 0 ? <p className="rounded-md border border-dashed border-border p-4 text-center text-[13px] text-muted">No tasks</p> : null}
              {list.map((t, i) => (
                <div key={t.id}>
                  {over?.status === s.id && over.index === i ? <div className="mb-2 h-1 rounded-full bg-primary" aria-hidden /> : null}
                  <article
                    data-card={t.id}
                    draggable={!disabled}
                    onDragStart={(e) => { setDragId(t.id); e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; }}
                    onDragEnd={() => { setDragId(null); setOver(null); }}
                    className={`rounded-md border border-border bg-surface p-3 shadow-sm ${dragId === t.id ? "opacity-50" : ""} ${disabled ? "" : "cursor-grab"}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-muted"><span className="font-mono">{taskCodeOf(data, t)}</span><PriorityBadge priority={t.priority} /></div>
                    <Link href={`/tasks/${t.id}`} className="mt-1 block text-sm font-medium hover:underline">{t.title}</Link>
                    {t.labelIds.length ? <div className="mt-2 flex flex-wrap gap-1">{t.labelIds.map((l) => data.labels.find((x) => x.id === l)).filter((l) => !!l).map((l) => <LabelChip key={l!.id} label={l!} />)}</div> : null}
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2"><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={22} /><DueDate task={t} today={today} fmt={fmt} /></span>
                      <SubtaskProgress task={t} />
                    </div>
                    {disabled ? null : (
                      <div className="mt-2 flex items-center gap-1 border-t border-border pt-2">
                        <Button size="sm" variant="ghost" aria-label={`Move ${taskCodeOf(data, t)} up`} disabled={i === 0} onClick={() => doMove(t.id, s.id, i - 1)}>↑</Button>
                        <Button size="sm" variant="ghost" aria-label={`Move ${taskCodeOf(data, t)} down`} disabled={i === list.length - 1} onClick={() => doMove(t.id, s.id, i + 1)}>↓</Button>
                        <Select aria-label={`Move ${taskCodeOf(data, t)} to column`} className="h-8 flex-1 text-xs" value="" onChange={(e) => { if (e.target.value) doMove(t.id, e.target.value as TaskStatus, column(e.target.value as TaskStatus, visible).filter((x) => x.id !== t.id).length); }}>
                          <option value="">Move to…</option>
                          {STATUSES.filter((x) => x.id !== t.status).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                        </Select>
                      </div>
                    )}
                  </article>
                </div>
              ))}
              {over?.status === s.id && over.index >= list.length && list.length > 0 ? <div className="h-1 rounded-full bg-primary" aria-hidden /> : null}
            </section>
          );
        })}
      </div>
    </>
  );
}
