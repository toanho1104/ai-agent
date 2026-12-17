import { now } from "./clock";
import type { Activity, ActivityType, AppData, ID, Task, User } from "./types";

export const uid = (prefix: string): ID => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
export const stamp = (): string => now().toISOString();
export const actorOf = (d: AppData): User => d.users.find((u) => u.id === d.settings.currentUserId) ?? d.users[0]!;

export function log(d: AppData, type: ActivityType, message: (actor: string) => string, projectId: ID | null, taskId: ID | null): AppData {
  const a = actorOf(d);
  const entry: Activity = { id: uid("a"), type, actorId: a.id, projectId, taskId, message: message(a.name), at: stamp() };
  return { ...d, activity: [...d.activity, entry] };
}

/** Adds a notification for `userId` unless that is the actor. */
export function notify(d: AppData, userId: ID | null, message: string, href: string): AppData {
  if (!userId || userId === actorOf(d).id || !d.users.some((u) => u.id === userId)) return d;
  return { ...d, notifications: [...d.notifications, { id: uid("n"), userId, message, href, read: false, at: stamp() }] };
}

export const mapTask = (d: AppData, id: ID, fn: (t: Task) => Task): AppData =>
  ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...fn(t), updatedAt: stamp() } : t)) });

/** Tasks in archived projects are read-only. */
export const isLocked = (d: AppData, projectId: ID): boolean => d.projects.find((p) => p.id === projectId)?.status === "archived";
