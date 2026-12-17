import Link from "next/link";
import type { ReactNode } from "react";
import { AssigneeAvatar, DueDate, PriorityBadge, StatusBadge } from "./badges";
import { isOverdue, taskCode, userById } from "@/lib/selectors";
import type { AppData, ISODate, Task } from "@/lib/types";

/** One compact task row: code, linked title, status, priority, due, assignee, plus an optional action slot. */
export function TaskListItem({ data, task, today, action }: { data: AppData; task: Task; today: ISODate; action?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-2.5 text-sm last:border-b-0">
      <span className="w-20 shrink-0 font-mono text-xs text-muted">{taskCode(data, task)}</span>
      <Link href={`/tasks/${task.id}`} className="min-w-40 flex-1 font-medium hover:text-primary hover:underline">{task.title}</Link>
      <StatusBadge status={task.status} />
      <PriorityBadge priority={task.priority} />
      <DueDate due={task.dueDate} format={data.settings.dateFormat} overdue={isOverdue(task, today)} />
      <AssigneeAvatar user={userById(data, task.assigneeId)} />
      {action}
    </li>
  );
}
