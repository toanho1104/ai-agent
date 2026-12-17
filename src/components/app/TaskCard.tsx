"use client";
import type { DragEvent } from "react";
import Link from "next/link";
import { Avatar, cn } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import type { Task, TaskStatus } from "@/lib/types";
import { STATUS_LABEL, STATUSES } from "@/lib/filters";
import { taskCode } from "@/lib/ops";
import { DueDate, LabelChip, PriorityBadge, subtaskProgress } from "./common";

interface Props {
  task: Task;
  disabled: boolean;
  /** Position inside the visible column, for the up/down buttons. */
  index: number;
  count: number;
  dropBefore: boolean;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  onDragOver: (e: DragEvent) => void;
  onMove: (status: TaskStatus, dir: "up" | "down" | null) => void;
}

const btn = "flex size-6 items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-text disabled:opacity-30 disabled:hover:bg-transparent";

export function TaskCard({ task, disabled, index, count, dropBefore, onDragStart, onDragEnd, onDragOver, onMove }: Props) {
  const { data } = useApp();
  const code = taskCode(data, task);
  const assignee = data.users.find((u) => u.id === task.assigneeId);
  const labels = data.labels.filter((l) => task.labelIds.includes(l.id));
  const progress = subtaskProgress(task);
  const si = STATUSES.indexOf(task.status);
  const prev = STATUSES[si - 1];
  const next = STATUSES[si + 1];
  return (
    <li
      draggable={!disabled}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      className={cn("group rounded-lg border border-border bg-surface p-3 shadow-sm", !disabled && "cursor-grab active:cursor-grabbing", dropBefore && "border-t-2 border-t-primary")}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted">{code}</span>
        <PriorityBadge priority={task.priority} />
      </div>
      <Link href={`/tasks/${task.id}`} className="block text-sm font-medium hover:underline">{task.title}</Link>
      {labels.length ? <div className="mt-2 flex flex-wrap gap-1">{labels.map((l) => <LabelChip key={l.id} label={l} />)}</div> : null}
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-2">
          <DueDate task={task} />
          {progress ? <span className="text-muted" aria-label={`Subtasks ${progress}`}>☑ {progress}</span> : null}
        </span>
        {assignee ? <Avatar name={assignee.name} color={assignee.color} size={22} /> : <span className="text-muted">Unassigned</span>}
      </div>
      {!disabled ? (
        <div role="group" aria-label={`Move ${code}`} className="mt-2 flex gap-1 border-t border-border pt-2 md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100">
          <button type="button" className={btn} disabled={!prev} onClick={() => prev && onMove(prev, null)} aria-label={`Move ${code} to ${prev ? STATUS_LABEL[prev] : "previous column"}`}>←</button>
          <button type="button" className={btn} disabled={!next} onClick={() => next && onMove(next, null)} aria-label={`Move ${code} to ${next ? STATUS_LABEL[next] : "next column"}`}>→</button>
          <button type="button" className={btn} disabled={index === 0} onClick={() => onMove(task.status, "up")} aria-label={`Move ${code} up`}>↑</button>
          <button type="button" className={btn} disabled={index >= count - 1} onClick={() => onMove(task.status, "down")} aria-label={`Move ${code} down`}>↓</button>
        </div>
      ) : null}
    </li>
  );
}
