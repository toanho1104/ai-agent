import { addDays, dateOf } from "./dates";
import { isOverdue } from "./filters";
import type { AppData, ISODate, Priority, Task } from "./types";

export function openTasks(tasks: Task[]): Task[] {
  return tasks.filter((t) => t.status !== "done");
}

export function loggedMinutes(t: Task): number {
  return t.timeEntries.reduce((a, e) => a + e.minutes, 0);
}

export function dashboardKpis(data: AppData, today: ISODate, nowDate: Date) {
  const since = nowDate.getTime() - 7 * 86400000;
  return {
    open: data.tasks.filter((t) => t.status !== "done").length,
    overdue: data.tasks.filter((t) => isOverdue(t, today)).length,
    doneLast7: data.tasks.filter((t) => t.status === "done" && t.completedAt && new Date(t.completedAt).getTime() >= since).length,
    activeProjects: data.projects.filter((p) => p.status === "active").length,
  };
}

export function completionByDay(tasks: Task[], today: ISODate, days = 14): Array<{ date: ISODate; count: number }> {
  const out: Array<{ date: ISODate; count: number }> = [];
  for (let i = days - 1; i >= 0; i--) out.push({ date: addDays(today, -i), count: 0 });
  for (const t of tasks) {
    if (t.status !== "done" || !t.completedAt) continue;
    const d = dateOf(t.completedAt);
    const bucket = out.find((o) => o.date === d);
    if (bucket) bucket.count++;
  }
  return out;
}

export interface ProjectReportRow {
  projectId: string; name: string; key: string; total: number; done: number; pct: number; overdue: number; estimateHours: number; loggedHours: number;
}
const round1 = (n: number) => Math.round(n * 10) / 10;

export function projectReport(data: AppData, today: ISODate, projectId?: string): ProjectReportRow[] {
  return data.projects
    .filter((p) => !projectId || p.id === projectId)
    .map((p) => {
      const ts = data.tasks.filter((t) => t.projectId === p.id);
      const done = ts.filter((t) => t.status === "done").length;
      return {
        projectId: p.id, name: p.name, key: p.key, total: ts.length, done,
        pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
        overdue: ts.filter((t) => isOverdue(t, today)).length,
        estimateHours: round1(ts.reduce((a, t) => a + (t.estimateHours ?? 0), 0)),
        loggedHours: round1(ts.reduce((a, t) => a + loggedMinutes(t), 0) / 60),
      };
    });
}

export interface MemberReportRow {
  userId: string; name: string; open: Record<Priority, number>; hours7: number; hours30: number;
}
export function memberReport(data: AppData, nowDate: Date, projectId?: string): MemberReportRow[] {
  const tasks = data.tasks.filter((t) => !projectId || t.projectId === projectId);
  const t7 = nowDate.getTime() - 7 * 86400000;
  const t30 = nowDate.getTime() - 30 * 86400000;
  return data.users.map((u) => {
    const open: Record<Priority, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
    for (const t of tasks) if (t.assigneeId === u.id && t.status !== "done") open[t.priority]++;
    let m7 = 0, m30 = 0;
    for (const t of tasks) for (const e of t.timeEntries) {
      if (e.userId !== u.id) continue;
      const at = new Date(e.startedAt).getTime();
      if (at >= t7 && at <= nowDate.getTime() + 86400000) m7 += e.minutes;
      if (at >= t30 && at <= nowDate.getTime() + 86400000) m30 += e.minutes;
    }
    return { userId: u.id, name: u.name, open, hours7: round1(m7 / 60), hours30: round1(m30 / 60) };
  });
}

export function projectReportCsv(rows: ProjectReportRow[]): string[][] {
  return [
    ["Project", "Key", "Total", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
    ...rows.map((r) => [r.name, r.key, r.total, r.done, r.pct, r.overdue, r.estimateHours, r.loggedHours].map(String)),
  ];
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  if (h && m) return `${h}h ${m}m`;
  return h ? `${h}h` : `${m}m`;
}

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}
