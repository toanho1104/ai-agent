import { Avatar, Badge, type Tone } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import type { DateFormat, ISODate, Label, Priority, TaskStatus, User } from "@/lib/types";

export const STATUS_LABELS: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const PRIORITY_LABELS: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
const STATUS_TONE: Record<TaskStatus, Tone> = { todo: "neutral", in_progress: "info", review: "warning", done: "success" };
const PRIORITY_TONE: Record<Priority, Tone> = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };

export const StatusBadge = ({ status }: { status: TaskStatus }) => <Badge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Badge>;
export const PriorityBadge = ({ priority }: { priority: Priority }) => <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABELS[priority]}</Badge>;

export function LabelChip({ label }: { label: Pick<Label, "name" | "color"> }) {
  return (
    <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium" style={{ color: label.color, borderColor: label.color }}>
      {label.name}
    </span>
  );
}

/** `overdue` is computed by the caller (selectors.isOverdue) so this stays free of clock access. */
export function DueDate({ due, format, overdue = false }: { due: ISODate | null; format: DateFormat; overdue?: boolean }) {
  if (!due) return <span className="text-muted">No due date</span>;
  return (
    <span className={overdue ? "text-danger" : "text-text"}>
      {formatDate(due, format)}
      {overdue ? <span className="ml-1 font-medium">Overdue</span> : null}
    </span>
  );
}

export function AssigneeAvatar({ user, size = 24 }: { user: Pick<User, "name" | "color"> | undefined; size?: number }) {
  if (!user) return <span className="text-muted">Unassigned</span>;
  return <Avatar name={user.name} color={user.color} size={size} />;
}
