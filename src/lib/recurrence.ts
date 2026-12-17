import type { Task } from "./types";
import { addDays, addMonths } from "./dates";

export function nextDueDate(base: string, recurrence: Task["recurrence"]): string {
  if (recurrence === "daily") return addDays(base, 1);
  if (recurrence === "weekly") return addDays(base, 7);
  if (recurrence === "monthly") return addMonths(base, 1);
  return base;
}

/** Build the next copy of a recurring task (caller assigns id/number/order/timestamps). */
export function buildRecurringCopy(task: Task, today: string): Omit<Task, "id" | "number" | "order" | "createdAt" | "updatedAt"> | null {
  if (task.recurrence === "none") return null;
  const base = task.dueDate ?? today;
  return {
    projectId: task.projectId,
    title: task.title,
    description: task.description,
    status: "todo",
    priority: task.priority,
    assigneeId: task.assigneeId,
    labelIds: [...task.labelIds],
    dueDate: nextDueDate(base, task.recurrence),
    estimateHours: task.estimateHours,
    subtasks: task.subtasks.map((s) => ({ ...s, done: false })),
    timeEntries: [],
    recurrence: task.recurrence,
    completedAt: null,
  };
}
