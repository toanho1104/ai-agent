import { completionsPerDay } from "./stats";
import { formatDueDate, isOverdue } from "./tasks";
import { countNoun } from "./text";
import type { ISODate, Task } from "./types";

/** Number of days in a row, ending today, with at least one completed task. */
export function streak(tasks: Task[], today: ISODate): number {
  const days = completionsPerDay(tasks, today, 14);
  let n = 0;
  for (let i = days.length - 1; i >= 0 && days[i]!.count > 0; i--) n++;
  return n;
}

/** Completions in the last 7 days minus the 7 days before that. */
export function weekTrend(tasks: Task[], today: ISODate): number {
  const days = completionsPerDay(tasks, today, 14);
  const sum = (xs: typeof days) => xs.reduce((s, d) => s + d.count, 0);
  return sum(days.slice(7)) - sum(days.slice(0, 7));
}

/** Short summary lines for the weekly e-mail digest. */
export function digestLines(tasks: Task[], today: ISODate): string[] {
  const open = tasks.filter((t) => t.status !== "done");
  const undated = open.filter((t) => formatDueDate(t.dueDate) === "—").length;
  return [
    `${countNoun(open.length, "open task")}, ${undated} without a due date`,
    `Streak: ${countNoun(streak(tasks, today), "day")}`,
  ];
}

/** Number of overdue tasks per project id (projects with none are left out). */
export function overdueByProject(tasks: Task[], today: ISODate): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of tasks) if (isOverdue(t, today)) out[t.projectId] = (out[t.projectId] ?? 0) + 1;
  return out;
}
