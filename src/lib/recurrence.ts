import { addDays, addMonthsClamped } from "./dates";
import { newId } from "./ids";
import type { ID, ISODate, ISODateTime, Recurrence, Task } from "./types";

export function nextDueDate(due: ISODate | null, rec: Recurrence, today: ISODate): ISODate {
  const base = due ?? today;
  if (rec === "daily") return addDays(base, 1);
  if (rec === "weekly") return addDays(base, 7);
  if (rec === "monthly") return addMonthsClamped(base, 1);
  return base;
}

export function buildRecurringCopy(
  task: Task,
  p: { id: ID; number: number; today: ISODate; nowIso: ISODateTime },
): Task {
  return {
    ...task,
    id: p.id,
    number: p.number,
    status: "todo",
    completedAt: null,
    dueDate: nextDueDate(task.dueDate, task.recurrence, p.today),
    subtasks: task.subtasks.map((s) => ({ ...s, id: newId("s"), done: false })),
    timeEntries: [],
    labelIds: [...task.labelIds],
    createdAt: p.nowIso,
    updatedAt: p.nowIso,
  };
}
