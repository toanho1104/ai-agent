import { daysUntil } from "../dates/ranges";
import { workdaysBetween } from "../dates/workdays";
import { addDays, localDay } from "../stats";
import type { ISODate, Task } from "../types";
import { total } from "../util/num";

/** Open tasks whose due date has passed. */
export function lateTasks(tasks: Task[], today: ISODate): Task[] {
  return tasks.filter((t) => t.status !== "done" && t.dueDate !== null && daysUntil(t.dueDate, today) < 0);
}

/** Estimated hours still open across the given tasks. */
export function remainingEstimate(tasks: Task[]): number {
  return total(tasks.filter((t) => t.status !== "done").map((t) => t.estimateHours ?? 0));
}

export interface BurndownPoint { date: ISODate; open: number }

/** Number of tasks still open at the end of each of the last `days` days, oldest first. */
export function burndownSeries(tasks: Task[], today: ISODate, days = 14): BurndownPoint[] {
  const out: BurndownPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const open = tasks.filter((t) => localDay(t.createdAt)! <= date && (!t.completedAt || localDay(t.completedAt)! > date)).length;
    out.push({ date, open });
  }
  return out;
}

/** How many days the most overdue open task is late; 0 when nothing is late. */
export function worstDelay(tasks: Task[], today: ISODate): number {
  return lateTasks(tasks, today).reduce((m, t) => Math.max(m, -daysUntil(t.dueDate!, today)), 0);
}

/** Working days a task still has, counting today and the due date itself; 0 when it has no due date or is already late. */
export function workdaysLeft(task: Task, today: ISODate): number {
  if (!task.dueDate || task.dueDate < today) return 0;
  return workdaysBetween(today, task.dueDate);
}
