"use client";
import { Avatar, Badge, ColorDot, type Tone } from "@/components/ui";
import { isOverdue } from "@/lib/dates";
import type { ID, Label, Priority, Task, TaskStatus } from "@/lib/types";
import { useFmt, useTaskLookup } from "@/store/hooks";

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
export const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };

const STATUS_TONE: Record<TaskStatus, Tone> = { todo: "neutral", in_progress: "info", review: "warning", done: "success" };
const PRIORITY_TONE: Record<Priority, Tone> = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Badge>;
}

/** Label color is user data (LABEL_COLORS), applied through the dot's inline style. */
export function LabelChip({ label }: { label: Label }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2 py-0.5 text-xs text-text">
      <ColorDot color={label.color} />
      {label.name}
    </span>
  );
}

export function UserAvatar({ userId, size = 24 }: { userId: ID | null; size?: number }) {
  const lookup = useTaskLookup();
  const user = userId ? lookup.user(userId) : undefined;
  if (!user) {
    return (
      <span
        role="img"
        aria-label="Unassigned"
        title="Unassigned"
        className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted"
        style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      >
        ?
      </span>
    );
  }
  return <Avatar name={user.name} color={user.color} size={size} />;
}

export function DueDate({ task }: { task: Task }) {
  const fmt = useFmt();
  if (!task.dueDate) return <span className="text-muted" aria-label="No due date">—</span>;
  if (isOverdue(task.dueDate, fmt.today, task.status)) {
    return <span className="text-danger">{fmt.date(task.dueDate)} · overdue</span>;
  }
  return <span className="text-muted">{fmt.date(task.dueDate)}</span>;
}

export function SubtaskProgress({ task }: { task: Task }) {
  if (task.subtasks.length === 0) return null;
  const done = task.subtasks.filter((s) => s.done).length;
  return (
    <span className="text-xs text-muted" aria-label={`${done} of ${task.subtasks.length} subtasks done`}>
      {done}/{task.subtasks.length}
    </span>
  );
}

export function TaskCode({ task }: { task: Task }) {
  const lookup = useTaskLookup();
  return <span className="font-mono text-xs text-muted">{lookup.code(task)}</span>;
}
