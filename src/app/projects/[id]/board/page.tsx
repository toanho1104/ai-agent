"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge, Button, EmptyState, PageHeader, cn } from "@/components/ui";
import { STATUSES, STATUS_LABEL, applyFilters, taskCode } from "@/lib/filters";
import * as M from "@/lib/mutations";
import type { Task, TaskStatus } from "@/lib/types";
import { useDB, useUI } from "@/components/app/context";
import { DueText, LabelChip, PriorityBadge, UserAvatar, subtaskProgress } from "@/components/tasks/bits";
import { FiltersBar } from "@/components/tasks/FiltersBar";
import { useTaskFilters } from "@/components/tasks/useTaskFilters";

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const { data, today, run } = useDB();
  const ui = useUI();
  const { filters, setFilters, clear } = useTaskFilters();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; index: number } | null>(null);
  const [announce, setAnnounce] = useState("");
  const p = data.projects.find((x) => x.id === id);
  const columns = useMemo(() => {
    const all = data.tasks.filter((t) => t.projectId === id);
    const f = applyFilters(all, { ...filters, project: "" }, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
    return Object.fromEntries(STATUSES.map((s) => [s, f.filter((t) => t.status === s).sort((a, b) => a.order - b.order)])) as Record<TaskStatus, Task[]>;
  }, [data, id, filters, today]);
  if (!p) return <EmptyState title="Project not found" action={<Link href="/projects"><Button>Back to projects</Button></Link>} />;
  const disabled = p.status === "archived";

  const move = (taskId: string, status: TaskStatus, index: number) => {
    run((d, c) => M.moveTask(d, taskId, status, index, c));
    const t = data.tasks.find((x) => x.id === taskId);
    if (t) setAnnounce(`${taskCode(t, data.projects)} moved to ${STATUS_LABEL[status]}, position ${index + 1}`);
  };
  const dropIndex = (e: React.DragEvent) => {
    const cards = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[data-card]")).filter((el) => el.dataset.card !== dragId);
    const idx = cards.findIndex((el) => e.clientY < el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2);
    return idx < 0 ? cards.length : idx;
  };

  return (
    <>
      <PageHeader
        title={`${p.name} board`}
        description={disabled ? "Archived project: the board is read-only." : "Drag cards between columns, or use the card menu"}
        actions={<><Link href={`/projects/${p.id}`}><Button variant="secondary">Overview</Button></Link><Button disabled={disabled} onClick={() => ui.openTask({ projectId: p.id })}>New task</Button></>}
      />
      <FiltersBar filters={filters} setFilters={setFilters} clear={clear} hide={["project"]} />
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      <div className={cn("grid gap-4 md:grid-cols-2 xl:grid-cols-4", disabled && "opacity-70")}>
        {STATUSES.map((s) => (
          <section
            key={s}
            aria-label={`${STATUS_LABEL[s]} column`}
            onDragOver={(e) => { if (disabled || !dragId) return; e.preventDefault(); setOver({ status: s, index: dropIndex(e) }); }}
            onDrop={(e) => { if (disabled || !dragId) return; e.preventDefault(); move(dragId, s, dropIndex(e)); setDragId(null); setOver(null); }}
            className={cn("flex min-h-48 flex-col rounded-lg border border-border bg-surface-2 p-3", over?.status === s && "ring-2 ring-ring")}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold">{STATUS_LABEL[s]}<Badge>{columns[s].length}</Badge></h2>
              <Button size="sm" variant="ghost" disabled={disabled} aria-label={`Add task to ${STATUS_LABEL[s]}`} onClick={() => ui.openTask({ projectId: p.id, status: s })}>+</Button>
            </div>
            <ul className="flex flex-1 flex-col gap-2">
              {columns[s].length === 0 ? <li className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[13px] text-muted">No tasks</li> : null}
              {columns[s].map((t, i) => {
                const sp = subtaskProgress(t);
                return (
                  <li key={t.id} data-card={t.id} draggable={!disabled} onDragStart={(e) => { setDragId(t.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.id); }} onDragEnd={() => { setDragId(null); setOver(null); }}
                    className={cn("rounded-md border border-border bg-surface p-3 shadow-sm", dragId === t.id && "opacity-40", over?.status === s && over.index === i && dragId !== t.id && "border-t-2 border-t-primary")}>
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/tasks/${t.id}`} className="text-[13px] font-medium hover:underline"><span className="font-mono text-xs text-muted">{taskCode(t, data.projects)}</span><br />{t.title}</Link>
                      <PriorityBadge priority={t.priority} />
                    </div>
                    {t.labelIds.length ? <div className="mt-2 flex flex-wrap gap-1">{t.labelIds.map((l) => data.labels.find((x) => x.id === l)).filter((l) => !!l).map((l) => <LabelChip key={l.id} label={l} />)}</div> : null}
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2"><DueText task={t} />{sp ? <span className="text-muted" aria-label={`Subtasks ${sp}`}>☑ {sp}</span> : null}</span>
                      <UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={22} />
                    </div>
                    {!disabled ? (
                      <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-border pt-2">
                        <label className="sr-only" htmlFor={`mv-${t.id}`}>Move {taskCode(t, data.projects)} to column</label>
                        <select id={`mv-${t.id}`} value={s} onChange={(e) => move(t.id, e.target.value as TaskStatus, columns[e.target.value as TaskStatus].length)} className="h-7 rounded-sm border border-border bg-surface px-1 text-xs">
                          {STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
                        </select>
                        <Button size="sm" variant="ghost" className="h-7 px-2" disabled={i === 0} aria-label={`Move ${taskCode(t, data.projects)} up`} onClick={() => move(t.id, s, i - 1)}>↑</Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2" disabled={i === columns[s].length - 1} aria-label={`Move ${taskCode(t, data.projects)} down`} onClick={() => move(t.id, s, i + 1)}>↓</Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
