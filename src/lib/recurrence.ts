import { addDays, addMonths } from "./dates";
import type { ISODate, Recurrence, Task } from "./types";

export function nextDueDate(base: ISODate, recurrence: Recurrence): ISODate {
  if (recurrence === "daily") return addDays(base, 1);
  if (recurrence === "weekly") return addDays(base, 7);
  if (recurrence === "monthly") return addMonths(base, 1);
  return base;
}

/** Builds the next copy of a recurring task. The caller assigns id, number and order. */
export function buildRecurringCopy(task: Task, todayISO: ISODate, nowISO: string): Omit<Task, "id" | "number" | "order"> {
  const { id: _id, number: _n, order: _o, ...rest } = task;
  void _id; void _n; void _o;
  return {
    ...rest,
    status: "todo",
    dueDate: nextDueDate(task.dueDate ?? todayISO, task.recurrence),
    subtasks: task.subtasks.map((s) => ({ ...s, id: `${s.id}-r${nowISO}`, done: false })),
    timeEntries: [],
    createdAt: nowISO,
    updatedAt: nowISO,
    completedAt: null,
  };
}
