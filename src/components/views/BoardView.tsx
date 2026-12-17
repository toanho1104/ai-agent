"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState, type DragEvent } from "react";
import { IconPlus } from "@/components/icons";
import { STATUS_LABEL, STATUSES } from "@/components/task/shared";
import { TaskCard } from "@/components/task/TaskCard";
import { TaskFilterBar } from "@/components/task/TaskFilterBar";
import { useTaskFilters } from "@/components/task/useTaskFilters";
import { Badge, Button, EmptyState, PageHeader, Popover } from "@/components/ui";
import { useUI } from "@/components/ui-state";
import { filterTasks } from "@/lib/filters";
import type { Task, TaskStatus } from "@/lib/types";
import { dropIndex, fullColumnIndex, stepIndex } from "@/lib/views";
import { useActions } from "@/store/actions";
import { useFmt, useLoaded } from "@/store/hooks";

type DropTarget = { status: TaskStatus; index: number };

function MoveMenu({
  task,
  column,
  visible,
  onMove,
}: {
  task: Task;
  column: Task[];
  visible: Task[];
  onMove: (status: TaskStatus, index: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const pos = visible.findIndex((t) => t.id === task.id);
  const item = "block w-full rounded-md px-3 py-1.5 text-left text-sm hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const step = (dir: -1 | 1) => {
    const to = stepIndex(pos, visible.length, dir);
    if (to === null) return;
    const others = column.filter((t) => t.id !== task.id).map((t) => t.id);
    const visOthers = visible.filter((t) => t.id !== task.id).map((t) => t.id);
    onMove(task.status, fullColumnIndex(visOthers, others, to));
    setOpen(false);
  };
  return (
    <Popover
      open={open}
      onClose={close}
      className="w-44 p-1"
      trigger={
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Move ${task.title}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          Move
        </Button>
      }
    >
      <div role="menu" aria-label={`Move ${task.title}`}>
        {STATUSES.filter((s) => s !== task.status).map((s) => (
          <button
            key={s}
            type="button"
            role="menuitem"
            aria-label={`Move to ${STATUS_LABEL[s]}`}
            className={item}
            onClick={() => { onMove(s, Number.MAX_SAFE_INTEGER); setOpen(false); }}
          >
            Move to {STATUS_LABEL[s]}
          </button>
        ))}
        <button type="button" role="menuitem" aria-label="Move up" className={item} disabled={pos <= 0} onClick={() => step(-1)}>Move up</button>
        <button type="button" role="menuitem" aria-label="Move down" className={item} disabled={pos < 0 || pos >= visible.length - 1} onClick={() => step(1)}>Move down</button>
      </div>
    </Popover>
  );
}

export function BoardView() {
  const params = useParams<{ id: string }>();
  const d = useLoaded();
  const ui = useUI();
  const actions = useActions();
  const fmt = useFmt();
  const { filters, setFilters } = useTaskFilters();
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<DropTarget | null>(null);

  const project = d.projects.find((p) => p.id === params.id);
  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        description="This project does not exist or was removed."
        action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>}
      />
    );
  }
  const archived = project.status === "archived";
  const projectTasks = d.tasks.filter((t) => t.projectId === project.id);
  const shown = new Set(
    filterTasks(projectTasks, { ...filters, project: project.id }, { projects: d.projects, today: fmt.today, weekStartsOn: fmt.weekStartsOn }).map((t) => t.id),
  );
  const columnOf = (s: TaskStatus) => projectTasks.filter((t) => t.status === s).sort((a, b) => a.order - b.order);

  const endDrag = () => { setDragId(null); setTarget(null); };
  const onDragOver = (e: DragEvent<HTMLElement>, status: TaskStatus) => {
    if (archived || !dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const cards = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-card-id]")).filter((el) => el.dataset.cardId !== dragId);
    const mids = cards.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    const index = dropIndex(e.clientY, mids);
    setTarget((cur) => (cur && cur.status === status && cur.index === index ? cur : { status, index }));
  };
  const onDrop = (e: DragEvent<HTMLElement>, status: TaskStatus) => {
    if (archived || !dragId) return;
    e.preventDefault();
    const full = columnOf(status).filter((t) => t.id !== dragId).map((t) => t.id);
    const vis = columnOf(status).filter((t) => t.id !== dragId && shown.has(t.id)).map((t) => t.id);
    const visIdx = target && target.status === status ? target.index : vis.length;
    actions.moveTask(dragId, status, fullColumnIndex(vis, full, visIdx));
    endDrag();
  };

  return (
    <div>
      <PageHeader
        title={`${project.name} board`}
        description={`${projectTasks.length} ${projectTasks.length === 1 ? "task" : "tasks"}`}
        actions={<Link href={`/projects/${project.id}`} className="text-sm text-primary hover:underline">Project overview</Link>}
      />
      {archived ? (
        <div role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-warning-bg px-4 py-3 text-sm text-warning">
          <Badge tone="warning">Archived</Badge>
          This project is archived. The board is read-only: dragging, moving and adding tasks are disabled.
        </div>
      ) : null}
      <div className="mb-4">
        <TaskFilterBar
          filters={{ ...filters, project: project.id }}
          setFilters={(f) => setFilters({ ...f, project: "" })}
          lockProject
        />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((status) => {
          const column = columnOf(status);
          const visible = column.filter((t) => shown.has(t.id));
          const visibleOthers = visible.filter((t) => t.id !== dragId);
          const over = target?.status === status ? target.index : null;
          const indicator = <div aria-hidden data-testid="drop-indicator" className="h-1 rounded-full bg-primary" />;
          return (
            <section
              key={status}
              aria-label={`${STATUS_LABEL[status]} column`}
              onDragOver={(e) => onDragOver(e, status)}
              onDrop={(e) => onDrop(e, status)}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setTarget((c) => (c?.status === status ? null : c)); }}
              className={`flex min-h-48 flex-col gap-2 rounded-lg border bg-surface-2 p-3 ${over !== null ? "border-primary" : "border-border"}`}
            >
              <header className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  {STATUS_LABEL[status]}
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted" aria-label={`${visible.length} ${visible.length === 1 ? "task" : "tasks"}`}>{visible.length}</span>
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Add task to ${STATUS_LABEL[status]}`}
                  disabled={archived}
                  onClick={() => ui.openTaskForm({ projectId: project.id, status })}
                >
                  <IconPlus size={16} />
                </Button>
              </header>
              <div className="flex flex-col gap-2">
                {visible.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[13px] text-muted">
                    {column.length === 0 ? "No tasks" : "No tasks match the filters"}
                  </p>
                ) : null}
                {visible.length === 0 && over !== null ? indicator : null}
                {visible.map((task) => {
                  const othersIdx = visibleOthers.findIndex((t) => t.id === task.id);
                  const before = over !== null && task.id !== dragId && othersIdx === over;
                  return (
                    <div key={task.id} className="flex flex-col gap-2">
                      {before ? indicator : null}
                      <div
                        data-card-id={task.id}
                        draggable={!archived}
                        onDragStart={(e) => {
                          if (archived) return;
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", task.id);
                          setDragId(task.id);
                        }}
                        onDragEnd={endDrag}
                        className={`flex flex-col gap-1 ${dragId === task.id ? "opacity-50" : ""}`}
                      >
                        <TaskCard task={task} />
                        <div className="flex justify-end">
                          {archived ? (
                            <Button variant="ghost" size="sm" disabled aria-label={`Move ${task.title} (disabled: project is archived)`}>Move</Button>
                          ) : (
                            <MoveMenu task={task} column={column} visible={visible} onMove={(s, i) => actions.moveTask(task.id, s, i)} />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {over !== null && visible.length > 0 && over >= visibleOthers.length ? indicator : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
