import { addDays, hours, toISODate } from "./dates";
import { isOverdue } from "./filters";
import { toCsv } from "./csv";
import type { ISODate, Priority, Project, Task, User } from "./types";

export function kpis(tasks: Task[], projects: Project[], today: ISODate) {
  const since = addDays(today, -6);
  return {
    open: tasks.filter((t) => t.status !== "done").length,
    overdue: tasks.filter((t) => isOverdue(t, today)).length,
    doneLast7: tasks.filter((t) => t.completedAt && toISODate(new Date(t.completedAt)) >= since && toISODate(new Date(t.completedAt)) <= today).length,
    activeProjects: projects.filter((p) => p.status === "active").length,
  };
}

/** Completions per day for the last `days` days ending today (oldest first). */
export function completionsPerDay(tasks: Task[], today: ISODate, days = 14): Array<{ date: ISODate; count: number }> {
  const counts = new Map<string, number>();
  for (const t of tasks) if (t.completedAt) counts.set(toISODate(new Date(t.completedAt)), (counts.get(toISODate(new Date(t.completedAt))) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, count: counts.get(date) ?? 0 };
  });
}

export const loggedMinutes = (t: Task, userId?: string, since?: string) =>
  t.timeEntries.filter((e) => (!userId || e.userId === userId) && (!since || e.startedAt >= since)).reduce((s, e) => s + e.minutes, 0);

export interface ProjectStat { project: Project; total: number; done: number; pct: number; overdue: number; estimateH: number; loggedH: number }
export function projectStats(projects: Project[], tasks: Task[], today: ISODate): ProjectStat[] {
  return projects.map((project) => {
    const ts = tasks.filter((t) => t.projectId === project.id);
    const done = ts.filter((t) => t.status === "done").length;
    return {
      project,
      total: ts.length,
      done,
      pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
      overdue: ts.filter((t) => isOverdue(t, today)).length,
      estimateH: ts.reduce((s, t) => s + (t.estimateHours ?? 0), 0),
      loggedH: hours(ts.reduce((s, t) => s + loggedMinutes(t), 0)),
    };
  });
}

export interface MemberStat { user: User; open: Record<Priority, number>; logged7: number; logged30: number }
export function memberStats(users: User[], tasks: Task[], now: Date): MemberStat[] {
  const since = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  return users.map((user) => {
    const open: Record<Priority, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
    for (const t of tasks) if (t.assigneeId === user.id && t.status !== "done") open[t.priority]++;
    const sum = (s: string) => hours(tasks.reduce((a, t) => a + loggedMinutes(t, user.id, s), 0));
    return { user, open, logged7: sum(since(7)), logged30: sum(since(30)) };
  });
}

export const projectStatsCsv = (stats: ProjectStat[]) =>
  toCsv([
    ["Project", "Key", "Total", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
    ...stats.map((s) => [s.project.name, s.project.key, s.total, s.done, s.pct, s.overdue, s.estimateH, s.loggedH]),
  ]);
