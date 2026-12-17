import type { AppData, ID, Priority, Project, Task, TaskStatus, User } from "./types";

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
export const PRIORITY_RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };
export const RECURRENCE_LABEL = { none: "Does not repeat", daily: "Daily", weekly: "Weekly", monthly: "Monthly" } as const;

export function taskCode(task: Pick<Task, "projectId" | "number">, projects: Pick<Project, "id" | "key">[]): string {
  const p = projects.find((x) => x.id === task.projectId);
  return `${p?.key ?? "???"}-${task.number}`;
}
export const isOpen = (t: Task) => t.status !== "done";
export const isOverdue = (t: Task, today: string) => t.status !== "done" && t.dueDate !== null && t.dueDate < today;

export function currentUser(d: AppData): User {
  return d.users.find((u) => u.id === d.settings.currentUserId) ?? d.users[0]!;
}
export function userName(d: AppData, id: ID | null): string {
  if (!id) return "Unassigned";
  return d.users.find((u) => u.id === id)?.name ?? "Unknown user";
}
export function subtaskProgress(t: Task): { done: number; total: number } {
  return { done: t.subtasks.filter((s) => s.done).length, total: t.subtasks.length };
}
export function loggedMinutes(t: Task): number {
  return t.timeEntries.reduce((a, e) => a + e.minutes, 0);
}
export function sortByOrder(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.order - b.order || a.number - b.number);
}
export function canManageTeam(user: User): boolean {
  return user.role === "owner" || user.role === "admin";
}
