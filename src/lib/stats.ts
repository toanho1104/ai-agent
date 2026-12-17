import { PRIORITIES } from "./constants";
import { addDays, toISODate } from "./dates";
import type { AppData, ISODate, Priority, Task } from "./types";

export interface Kpis { open: number; overdue: number; doneLast7: number; activeProjects: number }

export function completedDate(t: Task): ISODate | null {
  return t.completedAt ? toISODate(new Date(t.completedAt)) : null;
}

export function computeKpis(data: AppData, today: ISODate): Kpis {
  const from = addDays(today, -6);
  let open = 0, overdue = 0, doneLast7 = 0;
  for (const t of data.tasks) {
    if (t.status !== "done") {
      open++;
      if (t.dueDate !== null && t.dueDate < today) overdue++;
    } else {
      const c = completedDate(t);
      if (c && c >= from && c <= today) doneLast7++;
    }
  }
  return { open, overdue, doneLast7, activeProjects: data.projects.filter((p) => p.status === "active").length };
}

export function completionPerDay(tasks: Task[], today: ISODate, days = 14): Array<{ date: ISODate; count: number }> {
  const counts = new Map<ISODate, number>();
  for (const t of tasks) {
    const c = t.status === "done" ? completedDate(t) : null;
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, count: counts.get(date) ?? 0 };
  });
}

export const loggedMinutes = (t: Task): number => t.timeEntries.reduce((s, e) => s + e.minutes, 0);

export interface ProjectReportRow { projectId: string; name: string; key: string; total: number; done: number; pct: number; overdue: number; estimatedHours: number; loggedHours: number }
const round1 = (n: number) => Math.round(n * 10) / 10;

export function projectReport(data: AppData, today: ISODate, projectId = ""): ProjectReportRow[] {
  return data.projects
    .filter((p) => !projectId || p.id === projectId)
    .map((p) => {
      const ts = data.tasks.filter((t) => t.projectId === p.id);
      const done = ts.filter((t) => t.status === "done").length;
      return {
        projectId: p.id, name: p.name, key: p.key, total: ts.length, done,
        pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
        overdue: ts.filter((t) => t.status !== "done" && t.dueDate !== null && t.dueDate < today).length,
        estimatedHours: round1(ts.reduce((s, t) => s + (t.estimateHours ?? 0), 0)),
        loggedHours: round1(ts.reduce((s, t) => s + loggedMinutes(t), 0) / 60),
      };
    });
}

export interface MemberReportRow { userId: string; name: string; open: Record<Priority, number>; hours7: number; hours30: number }

export function memberReport(data: AppData, now: Date, projectId = ""): MemberReportRow[] {
  const tasks = data.tasks.filter((t) => !projectId || t.projectId === projectId);
  const cut7 = now.getTime() - 7 * 86400000;
  const cut30 = now.getTime() - 30 * 86400000;
  return data.users.map((u) => {
    const open = Object.fromEntries(PRIORITIES.map((p) => [p, 0])) as Record<Priority, number>;
    let m7 = 0, m30 = 0;
    for (const t of tasks) {
      if (t.assigneeId === u.id && t.status !== "done") open[t.priority]++;
      for (const e of t.timeEntries) {
        if (e.userId !== u.id) continue;
        const at = new Date(e.startedAt).getTime();
        if (at >= cut30 && at <= now.getTime()) m30 += e.minutes;
        if (at >= cut7 && at <= now.getTime()) m7 += e.minutes;
      }
    }
    return { userId: u.id, name: u.name, open, hours7: round1(m7 / 60), hours30: round1(m30 / 60) };
  });
}

export function projectReportRows(rows: ProjectReportRow[]): Array<Array<string | number>> {
  return [
    ["Project", "Key", "Total", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
    ...rows.map((r) => [r.name, r.key, r.total, r.done, r.pct, r.overdue, r.estimatedHours, r.loggedHours]),
  ];
}
