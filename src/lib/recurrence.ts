import { addDays, addMonthsClamped } from "./dates";
import type { ISODate, ISODateTime, Task } from "./types";

/** Next due date for a recurring task. A missing due date uses today as the base. */
export function nextDueDate(due: ISODate | null, recurrence: Task["recurrence"], today: ISODate): ISODate | null {
  if (recurrence === "none") return null;
  const base = due ?? today;
  if (recurrence === "daily") return addDays(base, 1);
  if (recurrence === "weekly") return addDays(base, 7);
  return addMonthsClamped(base, 1);
}

/** The copy created when a recurring task is completed. */
export function spawnRecurringCopy(task: Task, ids: { id: string; number: number; order: number; subtaskId: (i: number) => string }, today: ISODate, now: ISODateTime): Task {
  return {
    ...task,
    id: ids.id,
    number: ids.number,
    status: "todo",
    order: ids.order,
    dueDate: nextDueDate(task.dueDate, task.recurrence, today),
    subtasks: task.subtasks.map((s, i) => ({ ...s, id: ids.subtaskId(i), done: false })),
    timeEntries: [],
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  };
}
