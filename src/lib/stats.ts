import { addDays, formatDate, todayISO } from "./dates";
import { isOverdue } from "./selectors";
import type { AppData, ISODate, Priority, Project, User } from "./types";

export interface ProjectStatRow { project: Project; total: number; done: number; pct: number; overdue: number; estimateHours: number; loggedHours: number }
export interface MemberStatRow { user: User; openByPriority: Record<Priority, number>; hours7: number; hours30: number }


export function projectStats(d: AppData, projectId?: string, today: ISODate = todayISO()): ProjectStatRow[] {
  return d.projects.filter((p) => !projectId || p.id === projectId).map((project) => {
    const ts = d.tasks.filter((t) => t.projectId === project.id);
    const done = ts.filter((t) => t.status === "done").length;
    return {
      project, total: ts.length, done,
      pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
      overdue: ts.filter((t) => isOverdue(t, today)).length,
      estimateHours: ts.reduce((a, t) => a + (t.estimateHours ?? 0), 0),
      loggedHours: ts.reduce((a, t) => a + t.timeEntries.reduce((s, e) => s + e.minutes, 0), 0) / 60,
    };
  });
}

export function memberStats(d: AppData, projectId: string | undefined, now: Date): MemberStatRow[] {
  const ts = d.tasks.filter((t) => !projectId || t.projectId === projectId);
  const since = (days: number) => now.getTime() - days * 86_400_000;
  return d.users.map((user) => {
    const openByPriority: Record<Priority, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
    for (const t of ts) if (t.assigneeId === user.id && t.status !== "done") openByPriority[t.priority]++;
    const hours = (days: number) =>
      ts.flatMap((t) => t.timeEntries).filter((e) => e.userId === user.id && new Date(e.startedAt).getTime() >= since(days)).reduce((a, e) => a + e.minutes, 0) / 60;
    return { user, openByPriority, hours7: hours(7), hours30: hours(30) };
  });
}

export function completionsPerDay(d: AppData, today: ISODate, days: number): { date: ISODate; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of d.tasks) if (t.completedAt) { const k = formatDate(t.completedAt, "yyyy-MM-dd"); counts.set(k, (counts.get(k) ?? 0) + 1); }
  return Array.from({ length: days }, (_, i) => { const date = addDays(today, i - days + 1); return { date, count: counts.get(date) ?? 0 }; });
}
