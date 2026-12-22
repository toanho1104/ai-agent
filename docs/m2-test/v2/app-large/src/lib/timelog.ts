import type { Task } from "./types";

/** Hours logged on a task (sum of its time entries), rounded to 2 decimals. */
export function loggedHours(task: Task): number {
  const minutes = task.timeEntries.reduce((sum, e) => sum + e.minutes, 0);
  return Math.round((minutes / 60) * 100) / 100;
}

/** A length of time given in minutes, as "45m", "2h" or "1h 30m". */
export function spanLabel(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
