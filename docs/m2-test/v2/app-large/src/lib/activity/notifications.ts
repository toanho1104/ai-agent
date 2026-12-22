import { daysUntil } from "../dates/ranges";
import type { Activity, AppData, ISODate, Notification, Task } from "../types";
import { recentActivity } from "./feed";

/** Number of unread notifications of a user. */
export function unreadCount(data: AppData, userId: string): number {
  return data.notifications.filter((n) => n.userId === userId && !n.read).length;
}

/** A user's notifications, newest first. */
export function notificationsFor(data: AppData, userId: string): Notification[] {
  return data.notifications.filter((n) => n.userId === userId).sort((a, b) => b.at.localeCompare(a.at));
}

/** The most recent thing a user did, if anything. */
export function lastActionOf(data: AppData, userId: string): Activity | undefined {
  return recentActivity(data, data.activity.length).find((a) => a.actorId === userId);
}

/** True when an open task is more than two days past its due date and should be escalated. */
export function needsEscalation(task: Task, today: ISODate): boolean {
  return task.status !== "done" && task.dueDate !== null && daysUntil(task.dueDate, today) < -2;
}
