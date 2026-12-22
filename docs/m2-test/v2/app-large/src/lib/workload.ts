import { loggedHours } from "./timelog";
import type { Task } from "./types";

/** True when more time is logged on the task than was estimated. Tasks without an estimate are never over. */
export function isOverEstimate(task: Task): boolean {
  return task.estimateHours !== null && loggedHours(task) > task.estimateHours;
}

/** Hours left before the estimate is used up (never negative); null when the task has no estimate. */
export function remainingHours(task: Task): number | null {
  if (task.estimateHours === null) return null;
  return Math.max(0, Math.round((task.estimateHours - loggedHours(task)) * 100) / 100);
}

/** Total hours logged across a project's tasks. */
export function projectLoggedHours(tasks: Task[], projectId: string): number {
  const sum = tasks.filter((t) => t.projectId === projectId).reduce((s, t) => s + loggedHours(t), 0);
  return Math.round(sum * 100) / 100;
}
