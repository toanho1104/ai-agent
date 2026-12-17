import { addPeriod } from "./dates";
import type { ISODate, Task } from "./types";

/** Fields of the next occurrence; the caller assigns id, number, order and timestamps. */
export function nextRecurrence(task: Task, today: ISODate): Omit<Task, "id" | "number" | "order" | "createdAt" | "updatedAt"> {
  if (task.recurrence === "none") throw new Error("task does not recur");
  const rest: Partial<Task> = { ...task };
  for (const k of ["id", "number", "order", "createdAt", "updatedAt"] as const) delete rest[k];
  delete rest.recurredAt;
  return {
    ...(rest as Omit<Task, "id" | "number" | "order" | "createdAt" | "updatedAt">),
    status: "todo",
    completedAt: null,
    timeEntries: [],
    subtasks: task.subtasks.map((s) => ({ ...s, done: false })),
    dueDate: addPeriod(task.dueDate ?? today, task.recurrence),
  };
}
