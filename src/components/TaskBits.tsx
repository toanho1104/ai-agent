"use client";
import Link from "next/link";
import { Avatar, Badge, ColorDot, type Tone } from "@/components/ui";
import { isOverdue } from "@/lib/filters";
import { PRIORITY_LABEL, STATUS_LABEL } from "@/lib/ops";
import type { Label, Priority, Task, TaskStatus } from "@/lib/types";
import { useApp } from "./AppContext";

const statusTone: Record<TaskStatus, Tone> = { todo: "neutral", in_progress: "info", review: "warning", done: "success" };
const priorityTone: Record<Priority, Tone> = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };

export const StatusBadge = ({ status }: { status: TaskStatus }) => <Badge tone={statusTone[status]}>{STATUS_LABEL[status]}</Badge>;
export const PriorityBadge = ({ priority }: { priority: Priority }) => <Badge tone={priorityTone[priority]}>{PRIORITY_LABEL[priority]}</Badge>;

export function LabelChip({ label }: { label: Label }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs">
      <ColorDot color={label.color} />{label.name}
    </span>
  );
}

export function DueDate({ task }: { task: Pick<Task, "dueDate" | "status"> }) {
  const { fmt, today } = useApp();
  if (!task.dueDate) return <span className="text-muted">No date</span>;
  const over = isOverdue(task, today);
  return <span className={over ? "font-medium text-danger" : "text-muted"}>{over ? "⚠ " : ""}{fmt(task.dueDate)}{over ? " (overdue)" : ""}</span>;
}

export function AssigneeAvatar({ userId, size = 24 }: { userId: string | null; size?: number }) {
  const { users } = useApp();
  const u = userId ? users.get(userId) : null;
  if (!u) return <span className="text-muted">Unassigned</span>;
  return <Avatar name={u.name} color={u.color} size={size} />;
}

export function SubtaskProgress({ task }: { task: Task }) {
  if (!task.subtasks.length) return null;
  const done = task.subtasks.filter((s) => s.done).length;
  return <span className="text-xs text-muted" aria-label={`${done} of ${task.subtasks.length} subtasks done`}>☑ {done}/{task.subtasks.length}</span>;
}

export function TaskLink({ task, showTitle = true }: { task: Task; showTitle?: boolean }) {
  const { code } = useApp();
  return (
    <Link href={`/tasks/${task.id}`} className="hover:underline">
      <span className="font-mono text-xs text-muted">{code(task)}</span>
      {showTitle ? <span className="ml-2 font-medium">{task.title}</span> : null}
    </Link>
  );
}
