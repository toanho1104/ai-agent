"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, Badge, ColorDot, cn, type Tone } from "@/components/ui";
import type { Label, Priority, Project, Task, TaskStatus, User } from "@/lib/types";
import { formatDate } from "@/lib/dates";
import { isOverdue, PRIORITY_LABEL, STATUS_LABEL } from "@/lib/filters";
import { taskCode } from "@/lib/ops";
import { useApp } from "@/components/AppProvider";

export const STATUS_TONE: Record<TaskStatus, Tone> = { todo: "neutral", in_progress: "info", review: "warning", done: "success" };
export const PRIORITY_TONE: Record<Priority, Tone> = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Badge>;
}
export function LabelChip({ label }: { label: Label }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs">
      <ColorDot color={label.color} />{label.name}
    </span>
  );
}
export function UserAvatar({ user, size = 24 }: { user: User | undefined | null; size?: number }) {
  return user ? <Avatar name={user.name} color={user.color} size={size} /> : null;
}
export function useFormatDate() {
  const { data } = useApp();
  return (d: string | null | undefined) => formatDate(d, data.settings.dateFormat);
}
/** Due date text; overdue is red and carries an "Overdue" word so color is never the only signal. */
export function DueDate({ task }: { task: Pick<Task, "dueDate" | "status"> }) {
  const { today } = useApp();
  const fmt = useFormatDate();
  if (!task.dueDate) return <span className="text-muted">—</span>;
  const over = isOverdue(task, today);
  return (
    <span className={cn("whitespace-nowrap", over ? "text-danger" : "text-muted")}>
      {over ? <span aria-hidden>⚠ </span> : null}{fmt(task.dueDate)}{over ? <span className="sr-only"> (overdue)</span> : null}
    </span>
  );
}
export function ProjectChip({ project }: { project: Project | undefined }) {
  if (!project) return <span className="text-muted">—</span>;
  return <span className="inline-flex items-center gap-1.5"><ColorDot color={project.color} />{project.name}</span>;
}
export function TaskLink({ task, className, children }: { task: Task; className?: string; children?: ReactNode }) {
  const { data } = useApp();
  return <Link href={`/tasks/${task.id}`} className={cn("hover:underline", className)}>{children ?? taskCode(data, task)}</Link>;
}
export function subtaskProgress(t: Task): string | null {
  return t.subtasks.length ? `${t.subtasks.filter((s) => s.done).length}/${t.subtasks.length}` : null;
}

const ICONS: Record<string, string> = {
  dashboard: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  check: "M5 12l5 5L20 7",
  folder: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  team: "M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 19v-1a4 4 0 00-3-3.9M16 3.1a3.5 3.5 0 010 6.8",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  chart: "M4 20V10M10 20V4M16 20v-8M22 20H2",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 00-2-1.2L14 3h-4l-.6 2.6a7 7 0 00-2 1.2l-2.3-.9-2 3.4 2 1.5a7 7 0 000 2.4l-2 1.5 2 3.4 2.3-.9a7 7 0 002 1.2L10 21h4l.6-2.6a7 7 0 002-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z",
  menu: "M4 6h16M4 12h16M4 18h16",
  bell: "M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8zM10 21h4",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  sun: "M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z",
  stop: "M6 6h12v12H6z",
  play: "M7 4l13 8-13 8z",
  plus: "M12 5v14M5 12h14",
};
export function Icon({ name, size = 18 }: { name: keyof typeof ICONS | string; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={ICONS[name] ?? ""} />
    </svg>
  );
}
