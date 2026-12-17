import type { AppData, Priority, Task } from "./types";
import { addDays, toISODate } from "./dates";
import { PRIORITIES } from "./filters";

const completedDay = (t: Task) => (t.completedAt ? toISODate(new Date(t.completedAt)) : null);

export interface Kpis { open: number; overdue: number; doneLast7: number; activeProjects: number }
/** "Last 7 days" = today and the 6 days before it. Tasks in archived projects still count as tasks. */
export function computeKpis(d: AppData, today: string): Kpis {
  const from = addDays(today, -6);
  let open = 0, overdue = 0, doneLast7 = 0;
  for (const t of d.tasks) {
    if (t.status !== "done") {
      open++;
      if (t.dueDate && t.dueDate < today) overdue++;
    } else {
      const c = completedDay(t);
      if (c && c >= from && c <= today) doneLast7++;
    }
  }
  return { open, overdue, doneLast7, activeProjects: d.projects.filter((p) => p.status === "active").length };
}

export function completionPerDay(tasks: Task[], today: string, days = 14): Array<{ date: string; count: number }> {
  const counts = new Map<string, number>();
  for (const t of tasks) {
    const c = completedDay(t);
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, count: counts.get(date) ?? 0 };
  });
}

export const taskMinutes = (t: Task) => t.timeEntries.reduce((s, e) => s + e.minutes, 0);

export interface ProjectReportRow {
  projectId: string; name: string; key: string;
  total: number; done: number; completion: number; overdue: number;
  estimatedHours: number; loggedHours: number;
}
const round1 = (n: number) => Math.round(n * 10) / 10;

export function projectReport(d: AppData, today: string, projectId = ""): ProjectReportRow[] {
  return d.projects
    .filter((p) => !projectId || p.id === projectId)
    .map((p) => {
      const ts = d.tasks.filter((t) => t.projectId === p.id);
      const done = ts.filter((t) => t.status === "done").length;
      return {
        projectId: p.id, name: p.name, key: p.key,
        total: ts.length, done,
        completion: ts.length ? Math.round((done / ts.length) * 100) : 0,
        overdue: ts.filter((t) => t.status !== "done" && !!t.dueDate && t.dueDate < today).length,
        estimatedHours: round1(ts.reduce((s, t) => s + (t.estimateHours ?? 0), 0)),
        loggedHours: round1(ts.reduce((s, t) => s + taskMinutes(t), 0) / 60),
      };
    });
}

export interface MemberReportRow {
  userId: string; name: string;
  open: Record<Priority, number>; openTotal: number;
  hours7: number; hours30: number;
}
export function memberReport(d: AppData, today: string, nowDate: Date, projectId = ""): MemberReportRow[] {
  const t7 = nowDate.getTime() - 7 * 86400000;
  const t30 = nowDate.getTime() - 30 * 86400000;
  const tasks = d.tasks.filter((t) => !projectId || t.projectId === projectId);
  void today;
  return d.users.map((u) => {
    const open = Object.fromEntries(PRIORITIES.map((p) => [p, 0])) as Record<Priority, number>;
    let m7 = 0, m30 = 0;
    for (const t of tasks) {
      if (t.assigneeId === u.id && t.status !== "done") open[t.priority]++;
      for (const e of t.timeEntries) {
        if (e.userId !== u.id) continue;
        const at = new Date(e.startedAt).getTime();
        if (at >= t7) m7 += e.minutes;
        if (at >= t30) m30 += e.minutes;
      }
    }
    return { userId: u.id, name: u.name, open, openTotal: PRIORITIES.reduce((s, p) => s + open[p], 0), hours7: round1(m7 / 60), hours30: round1(m30 / 60) };
  });
}

export function projectReportCsv(rows: ProjectReportRow[]): (string | number)[][] {
  return [
    ["Project", "Key", "Total tasks", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
    ...rows.map((r) => [r.name, r.key, r.total, r.done, r.completion, r.overdue, r.estimatedHours, r.loggedHours]),
  ];
}
