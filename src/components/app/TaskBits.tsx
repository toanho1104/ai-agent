"use client";
import Link from "next/link";
import { Avatar, Badge, ColorDot } from "@/components/ui";
import { PRIORITY_LABEL, PRIORITY_TONE, STATUS_LABEL, STATUS_TONE } from "@/lib/constants";
import { isOverdue } from "@/lib/filters";
import type { Label, Priority, Task, TaskStatus, User } from "@/lib/types";
import { cn } from "@/components/ui";
import { useData, useFmt, useToday } from "./AppProvider";

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge tone={PRIORITY_TONE[priority]}>{priority === "urgent" ? "! " : ""}{PRIORITY_LABEL[priority]}</Badge>;
}
export function LabelChip({ label }: { label: Label }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs">
      <ColorDot color={label.color} />
      {label.name}
    </span>
  );
}
export function UserAvatar({ user, size = 24 }: { user: User | undefined | null; size?: number }) {
  return user ? <Avatar name={user.name} color={user.color} size={size} /> : <span className="text-[13px] text-muted">Unassigned</span>;
}
export function DueDate({ task, className }: { task: Pick<Task, "dueDate" | "status">; className?: string }) {
  const fmt = useFmt();
  const today = useToday();
  if (!task.dueDate) return <span className={cn("text-muted", className)}>–</span>;
  const over = isOverdue(task, today);
  return (
    <span className={cn(over ? "font-medium text-danger" : "text-text", className)}>
      {over ? <span aria-hidden>⚠ </span> : null}
      {fmt(task.dueDate)}
      {over ? <span className="sr-only"> (overdue)</span> : null}
    </span>
  );
}
export function useTaskCode() {
  const { projects } = useData();
  return (t: Task) => `${projects.find((p) => p.id === t.projectId)?.key ?? "???"}-${t.number}`;
}
export function TaskLink({ task, className }: { task: Task; className?: string }) {
  return <Link href={`/tasks/${task.id}`} className={cn("hover:underline", className)}>{task.title}</Link>;
}
export function subtaskProgress(t: Task): string | null {
  return t.subtasks.length ? `${t.subtasks.filter((s) => s.done).length}/${t.subtasks.length}` : null;
}
