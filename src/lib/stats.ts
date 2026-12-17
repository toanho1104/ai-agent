import type { ISODate, Priority, Project, Task, User } from "./types";
import { addDays, toISODate } from "./dates";

export const isOpen = (t: Task) => t.status !== "done";
export const isOverdue = (t: Task, today: ISODate) => isOpen(t) && t.dueDate !== null && t.dueDate < today;
export const loggedMinutes = (t: Task) => t.timeEntries.reduce((a, e) => a + e.minutes, 0);

export function doneInLastDays(tasks: Task[], now: Date, days: number): number {
  const from = now.getTime() - days * 86400000;
  return tasks.filter((t) => t.completedAt && new Date(t.completedAt).getTime() >= from && new Date(t.completedAt).getTime() <= now.getTime()).length;
}

export function dashboardKpis(tasks: Task[], projects: Project[], today: ISODate, now: Date) {
  return {
    open: tasks.filter(isOpen).length,
    overdue: tasks.filter((t) => isOverdue(t, today)).length,
    doneWeek: doneInLastDays(tasks, now, 7),
    activeProjects: projects.filter((p) => p.status === "active").length,
  };
}

/** Completed per day for the last `days` days ending today (local calendar days). */
export function completionByDay(tasks: Task[], today: ISODate, days = 14): Array<{ date: ISODate; count: number }> {
  const counts = new Map<ISODate, number>();
  for (const t of tasks) {
    if (!t.completedAt) continue;
    const d = toISODate(new Date(t.completedAt));
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, count: counts.get(date) ?? 0 };
  });
}

export interface ProjectReportRow {
  projectId: string; name: string; key: string; total: number; done: number; percent: number; overdue: number; estimateHours: number; loggedHours: number;
}
const round1 = (n: number) => Math.round(n * 10) / 10;

export function projectReport(tasks: Task[], projects: Project[], today: ISODate): ProjectReportRow[] {
  return projects.map((p) => {
    const ts = tasks.filter((t) => t.projectId === p.id);
    const done = ts.filter((t) => t.status === "done").length;
    return {
      projectId: p.id, name: p.name, key: p.key, total: ts.length, done,
      percent: ts.length ? Math.round((done / ts.length) * 100) : 0,
      overdue: ts.filter((t) => isOverdue(t, today)).length,
      estimateHours: round1(ts.reduce((a, t) => a + (t.estimateHours ?? 0), 0)),
      loggedHours: round1(ts.reduce((a, t) => a + loggedMinutes(t), 0) / 60),
    };
  });
}

export interface MemberReportRow {
  userId: string; name: string; open: Record<Priority, number>; hours7: number; hours30: number;
}
export function memberReport(tasks: Task[], users: User[], now: Date): MemberReportRow[] {
  const since = (days: number) => now.getTime() - days * 86400000;
  return users.map((u) => {
    const open: Record<Priority, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
    for (const t of tasks) if (t.assigneeId === u.id && isOpen(t)) open[t.priority] += 1;
    let m7 = 0, m30 = 0;
    for (const t of tasks) for (const e of t.timeEntries) {
      if (e.userId !== u.id) continue;
      const at = new Date(e.startedAt).getTime();
      if (at > now.getTime()) continue;
      if (at >= since(7)) m7 += e.minutes;
      if (at >= since(30)) m30 += e.minutes;
    }
    return { userId: u.id, name: u.name, open, hours7: round1(m7 / 60), hours30: round1(m30 / 60) };
  });
}

export function projectReportCSV(rows: ProjectReportRow[]): Array<Array<string | number>> {
  return [
    ["Project", "Key", "Total", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
    ...rows.map((r) => [r.name, r.key, r.total, r.done, r.percent, r.overdue, r.estimateHours, r.loggedHours]),
  ];
}

export function groupMyTasks(tasks: Task[], today: ISODate, weekEnd: ISODate) {
  const g = { overdue: [] as Task[], today: [] as Task[], week: [] as Task[], later: [] as Task[], none: [] as Task[] };
  for (const t of tasks) {
    if (!t.dueDate) g.none.push(t);
    else if (t.dueDate < today) g.overdue.push(t);
    else if (t.dueDate === today) g.today.push(t);
    else if (t.dueDate <= weekEnd) g.week.push(t);
    else g.later.push(t);
  }
  return g;
}
