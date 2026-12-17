import { addDays, addMonths } from "./dates";
import type { ISODate, Recurrence, Task } from "./types";

export function advanceDate(date: ISODate, recurrence: Exclude<Recurrence, "none">): ISODate {
  if (recurrence === "daily") return addDays(date, 1);
  if (recurrence === "weekly") return addDays(date, 7);
  return addMonths(date, 1);
}

/** Builds the next copy of a recurring task (call when the task was just completed). */
export function nextRecurringTask(
  task: Task,
  o: { today: ISODate; nowIso: string; id: string; number: number; order: number },
): Task | null {
  if (task.recurrence === "none") return null;
  return {
    ...task,
    id: o.id,
    number: o.number,
    status: "todo",
    dueDate: advanceDate(task.dueDate ?? o.today, task.recurrence),
    subtasks: task.subtasks.map((s, i) => ({ ...s, id: `${o.id}-s${i + 1}`, done: false })),
    timeEntries: [],
    order: o.order,
    createdAt: o.nowIso,
    updatedAt: o.nowIso,
    completedAt: null,
  };
}
