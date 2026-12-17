import type { AppData, ISODate, Project, Task, User } from "./types";

export const taskCode = (d: AppData, t: Task): string =>
  `${d.projects.find((p) => p.id === t.projectId)?.key ?? "???"}-${t.number}`;

export const isOverdue = (t: Task, today: ISODate): boolean =>
  t.status !== "done" && t.dueDate !== null && t.dueDate < today;

export const userById = (d: AppData, id: string | null | undefined): User | undefined =>
  d.users.find((u) => u.id === id);

export function projectProgress(d: AppData, p: Project) {
  const ts = d.tasks.filter((t) => t.projectId === p.id);
  const done = ts.filter((t) => t.status === "done").length;
  return { total: ts.length, done, percent: ts.length ? Math.round((done / ts.length) * 100) : 0 };
}

export const subtaskProgress = (t: Task) => ({ done: t.subtasks.filter((s) => s.done).length, total: t.subtasks.length });

export const totalMinutes = (t: Task): number => t.timeEntries.reduce((a, e) => a + e.minutes, 0);
