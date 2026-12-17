import type { ISODate, Recurrence, Task } from "./types";
import { addDays, addMonths } from "./dates";
import { uid } from "./id";

export function nextDueDate(base: ISODate, recurrence: Recurrence): ISODate {
  if (recurrence === "daily") return addDays(base, 1);
  if (recurrence === "weekly") return addDays(base, 7);
  if (recurrence === "monthly") return addMonths(base, 1);
  return base;
}

/** Copy of a recurring task: todo, due date advanced, subtasks unchecked, no time entries. */
export function makeRecurringCopy(task: Task, today: ISODate, number: number, nowIso: string): Task {
  return {
    ...task,
    id: uid("t"),
    number,
    status: "todo",
    dueDate: nextDueDate(task.dueDate ?? today, task.recurrence),
    subtasks: task.subtasks.map((s) => ({ ...s, id: uid("s"), done: false })),
    timeEntries: [],
    createdAt: nowIso,
    updatedAt: nowIso,
    completedAt: null,
  };
}
