"use client";
import { Fragment, useState, type DragEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, EmptyState, PageHeader } from "@/components/ui";
import { STATUS_LABELS } from "@/components/tasks/badges";
import { TaskFilterBar, useTaskFilters } from "@/components/tasks/TaskFilterBar";
import { useTaskModal } from "@/components/shell/AppProviders";
import { BoardCard } from "./BoardCard";
import { BOARD_STATUSES, columnTasks, dropIndex, resolveMoveIndex } from "@/lib/board";
import { todayISO } from "@/lib/dates";
import { filterTasks } from "@/lib/filters";
import { moveTask } from "@/lib/mutations";
import { useAppData, useUpdate } from "@/lib/store";
import type { ID, TaskStatus } from "@/lib/types";

export function BoardView() {
  const { id } = useParams<{ id: string }>();
  const data = useAppData()!;
  const update = useUpdate();
  const modal = useTaskModal();
  const { filters } = useTaskFilters();
  const [drag, setDrag] = useState<ID | null>(null);
  const [over, setOver] = useState<{ status: TaskStatus; index: number } | null>(null);
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <EmptyState title="Project not found" description="It may have been removed." action={<Link href="/projects" className="text-primary underline">Back to projects</Link>} />;

  const today = todayISO();
  const interactive = project.status !== "archived";
  const all = data.tasks.filter((t) => t.projectId === project.id);
  const visible = filterTasks(data, all, { ...filters, project: null }, today, data.settings.weekStartsOn);

  const move = (taskId: ID, status: TaskStatus, visIndex: number) =>
    update((d) => moveTask(d, taskId, status, resolveMoveIndex(all, visible, taskId, status, visIndex)));
  const indexAt = (e: DragEvent<HTMLElement>) => {
    const mids = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-card-id]")]
      .filter((el) => el.dataset.cardId !== drag)
      .map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    return dropIndex(mids, e.clientY);
  };

  return (
    <>
      <PageHeader title={`${project.name} board`} description={project.key} actions={<Link href={`/projects/${project.id}`} className="text-sm text-primary underline">Back to project</Link>} />
      {interactive ? null : <div role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-sm text-warning">This project is archived. The board is read-only.</div>}
      <TaskFilterBar hide={["project"]} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {BOARD_STATUSES.map((status) => {
          const cards = columnTasks(visible, status);
          const shown = cards.filter((t) => t.id !== drag);
          const at = over?.status === status ? over.index : -1;
          const indicator = <li key="drop" aria-hidden className="h-1 rounded-full bg-primary" />;
          return (
            <section key={status} aria-labelledby={`col-${status}`} className="rounded-lg border border-border bg-surface-2 p-3">
              <h2 id={`col-${status}`} className="mb-3 flex items-center justify-between text-sm font-semibold">
                <span className="flex items-center gap-2">{STATUS_LABELS[status]} <Badge>{cards.length}</Badge></span>
                {interactive ? <Button variant="ghost" aria-label={`Add task to ${STATUS_LABELS[status]}`} onClick={() => modal.open({ projectId: project.id, status })}>+</Button> : null}
              </h2>
              <ul
                className="flex min-h-16 flex-col gap-2"
                onDragOver={interactive ? (e) => { if (!drag) return; e.preventDefault(); const index = indexAt(e); if (over?.status !== status || over.index !== index) setOver({ status, index }); } : undefined}
                onDragLeave={interactive ? (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); } : undefined}
                onDrop={interactive ? (e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData("text/plain");
                  if (taskId && all.some((t) => t.id === taskId)) move(taskId, status, indexAt(e));
                  setDrag(null); setOver(null);
                } : undefined}
              >
                {cards.length === 0 && at < 0 ? <li className="text-[13px] text-muted">No tasks</li> : null}
                {[...shown, null].map((t, i) => (
                  <Fragment key={t?.id ?? "end"}>
                    {at === i ? indicator : null}
                    {t ? (
                      <BoardCard
                        data={data} task={t} today={today} interactive={interactive} dragging={false}
                        isFirst={i === 0 && !drag} isLast={i === shown.length - 1 && !drag}
                        onDragStart={() => setDrag(t.id)} onDragEnd={() => { setDrag(null); setOver(null); }}
                        onMove={(s) => move(t.id, s, Infinity)}
                        onShift={(dir) => move(t.id, status, i + dir)}
                      />
                    ) : null}
                  </Fragment>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
