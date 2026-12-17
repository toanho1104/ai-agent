"use client";
import Link from "next/link";
import { cn } from "@/components/ui";
import { todayISO } from "@/lib/clock";
import { STATUSES, STATUS_LABEL, isOverdue, subtaskProgress } from "@/lib/selectors";
import { useDB } from "@/lib/store";
import type { Task, TaskStatus } from "@/lib/types";
import { Icon } from "./icons";
import { DueDate, PriorityBadge, TaskLabels, UserAvatar, useTaskCode } from "./shared";

export function TaskCard({
  task, disabled, dragging, onDragStart, onDragEnd, onMove, canUp, canDown,
}: {
  task: Task; disabled: boolean; dragging: boolean;
  onDragStart: (e: React.DragEvent) => void; onDragEnd: () => void;
  onMove: (to: { status: TaskStatus } | { dir: "up" | "down" }) => void; canUp: boolean; canDown: boolean;
}) {
  const d = useDB();
  const code = useTaskCode();
  const sp = subtaskProgress(task);
  const assignee = d.users.find((u) => u.id === task.assigneeId);
  return (
    <article
      draggable={!disabled}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      data-task-id={task.id}
      className={cn("rounded-md border border-border bg-surface p-3 shadow-sm", !disabled && "cursor-grab", dragging && "opacity-40")}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <span className="font-mono text-xs text-muted">{code(task)}</span>
        <details className="relative">
          <summary aria-label={`Move ${code(task)}`} className="cursor-pointer list-none rounded-sm p-0.5 text-muted hover:bg-surface-2 [&::-webkit-details-marker]:hidden"><Icon name="more" size={16} /></summary>
          <div className="absolute right-0 z-10 mt-1 w-44 rounded-md border border-border bg-surface p-1 shadow-md">
            <button type="button" disabled={disabled || !canUp} onClick={() => onMove({ dir: "up" })} className="block w-full rounded-sm px-2 py-1.5 text-left text-[13px] hover:bg-surface-2 disabled:opacity-50">Move up</button>
            <button type="button" disabled={disabled || !canDown} onClick={() => onMove({ dir: "down" })} className="block w-full rounded-sm px-2 py-1.5 text-left text-[13px] hover:bg-surface-2 disabled:opacity-50">Move down</button>
            {STATUSES.filter((s) => s !== task.status).map((s) => (
              <button key={s} type="button" disabled={disabled} onClick={() => onMove({ status: s })} className="block w-full rounded-sm px-2 py-1.5 text-left text-[13px] hover:bg-surface-2 disabled:opacity-50">Move to {STATUS_LABEL[s]}</button>
            ))}
          </div>
        </details>
      </div>
      <Link href={`/tasks/${task.id}`} className="block text-sm font-medium hover:underline" draggable={false}>{task.title}</Link>
      <div className="mt-2 flex flex-wrap items-center gap-1.5"><PriorityBadge priority={task.priority} /><TaskLabels task={task} /></div>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-2">
          <DueDate date={task.dueDate} overdue={isOverdue(task, todayISO())} />
          {sp.total ? <span className="text-muted" aria-label={`${sp.done} of ${sp.total} subtasks done`}>{sp.done}/{sp.total}</span> : null}
        </span>
        <UserAvatar user={assignee} size={22} />
      </div>
    </article>
  );
}
