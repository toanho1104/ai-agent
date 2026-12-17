import { addDays, localDateOf } from "./dates";
import { isOverdue } from "./selectors";
import type { AppData, ID, ISODate, Priority, Task } from "./types";

export function kpis(d: AppData, today: ISODate, nowDate: Date) {
  const weekAgo = nowDate.getTime() - 7 * 86400000;
  return {
    open: d.tasks.filter((t) => t.status !== "done").length,
    overdue: d.tasks.filter((t) => isOverdue(t, today)).length,
    doneLast7: d.tasks.filter((t) => t.completedAt && new Date(t.completedAt).getTime() > weekAgo && new Date(t.completedAt).getTime() <= nowDate.getTime()).length,
    activeProjects: d.projects.filter((p) => p.status === "active").length,
  };
}

/** Completed tasks per local day for the last `days` days ending today (oldest first). */
export function completionByDay(tasks: Task[], today: ISODate, days = 14): Array<{ date: ISODate; count: number }> {
  const counts = new Map<ISODate, number>();
  for (const t of tasks) if (t.completedAt) counts.set(localDateOf(t.completedAt), (counts.get(localDateOf(t.completedAt)) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, count: counts.get(date) ?? 0 };
  });
}

export interface ProjectReportRow { projectId: ID; name: string; key: string; total: number; done: number; pct: number; overdue: number; estimateHours: number; loggedHours: number }

export function projectReport(d: AppData, projectFilter: ID | "", today: ISODate): ProjectReportRow[] {
  return d.projects
    .filter((p) => !projectFilter || p.id === projectFilter)
    .map((p) => {
      const ts = d.tasks.filter((t) => t.projectId === p.id);
      const done = ts.filter((t) => t.status === "done").length;
      const logged = ts.reduce((a, t) => a + t.timeEntries.reduce((x, e) => x + e.minutes, 0), 0) / 60;
      return {
        projectId: p.id, name: p.name, key: p.key, total: ts.length, done,
        pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
        overdue: ts.filter((t) => isOverdue(t, today)).length,
        estimateHours: ts.reduce((a, t) => a + (t.estimateHours ?? 0), 0),
        loggedHours: Math.round(logged * 100) / 100,
      };
    });
}

export interface MemberReportRow { userId: ID; name: string; open: Record<Priority, number>; openTotal: number; hours7: number; hours30: number }

export function memberReport(d: AppData, projectFilter: ID | "", nowDate: Date): MemberReportRow[] {
  const tasks = d.tasks.filter((t) => !projectFilter || t.projectId === projectFilter);
  const t7 = nowDate.getTime() - 7 * 86400000;
  const t30 = nowDate.getTime() - 30 * 86400000;
  return d.users.map((u) => {
    const open: Record<Priority, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
    let m7 = 0, m30 = 0;
    for (const t of tasks) {
      if (t.assigneeId === u.id && t.status !== "done") open[t.priority] += 1;
      for (const e of t.timeEntries) {
        if (e.userId !== u.id) continue;
        const at = new Date(e.startedAt).getTime();
        if (at > t30 && at <= nowDate.getTime()) m30 += e.minutes;
        if (at > t7 && at <= nowDate.getTime()) m7 += e.minutes;
      }
    }
    return { userId: u.id, name: u.name, open, openTotal: open.low + open.medium + open.high + open.urgent, hours7: Math.round((m7 / 60) * 100) / 100, hours30: Math.round((m30 / 60) * 100) / 100 };
  });
}

export function projectReportCSVRows(rows: ProjectReportRow[]): Array<Array<string | number>> {
  return [
    ["Project", "Key", "Total tasks", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
    ...rows.map((r) => [r.name, r.key, r.total, r.done, r.pct, r.overdue, r.estimateHours, r.loggedHours]),
  ];
}
