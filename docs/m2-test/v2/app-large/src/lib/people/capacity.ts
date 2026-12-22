import { roundTo, total } from "../util/num";
import type { AppData, Task, User } from "../types";

/** Hours one person can take on at a time. */
export const CAPACITY_HOURS = 7;

/** Estimated hours of the open tasks assigned to a user. */
export function assignedHours(user: User, tasks: Task[]): number {
  return total(tasks.filter((t) => t.assigneeId === user.id && t.status !== "done").map((t) => t.estimateHours ?? 0));
}

/** Hours a user has logged across all tasks. */
export function loggedHoursBy(userId: string, tasks: Task[]): number {
  return roundTo(total(tasks.flatMap((t) => t.timeEntries).filter((e) => e.userId === userId).map((e) => e.minutes)) / 60);
}

/** How full a person's plate is: assigned hours as a fraction of capacity (0.8 = 80%, above 1 = overbooked). */
export function utilization(user: User, tasks: Task[]): number {
  return roundTo(assignedHours(user, tasks) / CAPACITY_HOURS);
}

export interface CapacityRow { user: User; assigned: number; load: number }

/** One row per user for the capacity view, fullest plate first. */
export function capacityRows(data: AppData): CapacityRow[] {
  return data.users
    .map((user) => ({ user, assigned: assignedHours(user, data.tasks), load: utilization(user, data.tasks) }))
    .sort((a, b) => b.load - a.load);
}

/** Hours a user can still take on (never negative). */
export function freeHours(user: User, tasks: Task[]): number {
  return Math.max(0, CAPACITY_HOURS - assignedHours(user, tasks));
}
