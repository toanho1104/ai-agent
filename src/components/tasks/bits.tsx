"use client";
import Link from "next/link";
import type { Label, Priority, Task, TaskStatus, User } from "@/lib/types";
import { Avatar, Badge, type Tone } from "@/components/ui";
import { PRIORITY_LABEL, STATUS_LABEL } from "@/lib/filters";
import { useDB } from "@/components/app/context";

export const STATUS_TONE: Record<TaskStatus, Tone> = { todo: "neutral", in_progress: "info", review: "warning", done: "success" };
export const PRIORITY_TONE: Record<Priority, Tone> = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };

export const StatusBadge = ({ status }: { status: TaskStatus }) => <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
export const PriorityBadge = ({ priority }: { priority: Priority }) => <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Badge>;

export function LabelChip({ label }: { label: Label }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs">
      <span aria-hidden className="inline-block size-2 rounded-full" style={{ background: label.color }} />
      {label.name}
    </span>
  );
}

export function UserAvatar({ user, size = 24 }: { user: User | undefined | null; size?: number }) {
  if (!user) return <span title="Unassigned" aria-label="Unassigned" className="inline-flex items-center justify-center rounded-full border border-dashed border-border text-muted" style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>?</span>;
  return <Avatar name={user.name} color={user.color} size={size} />;
}

/** Due date text; overdue (open and before today) shows in danger color with a text marker. */
export function DueText({ task }: { task: Pick<Task, "dueDate" | "status"> }) {
  const { today, fmt } = useDB();
  if (!task.dueDate) return <span className="text-muted">No date</span>;
  const overdue = task.status !== "done" && task.dueDate < today;
  return overdue ? <span className="font-medium text-danger">⚠ {fmt(task.dueDate)} (overdue)</span> : <span>{fmt(task.dueDate)}</span>;
}

export function TaskLink({ task, children }: { task: Task; children?: React.ReactNode }) {
  const { data } = useDB();
  const p = data.projects.find((x) => x.id === task.projectId);
  return (
    <Link href={`/tasks/${task.id}`} className="hover:underline">
      <span className="font-mono text-xs text-muted">{p?.key}-{task.number}</span> {children ?? task.title}
    </Link>
  );
}

export function subtaskProgress(t: Task): string | null {
  return t.subtasks.length ? `${t.subtasks.filter((s) => s.done).length}/${t.subtasks.length}` : null;
}
