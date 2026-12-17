import type { AppData, ISODate, Priority, Task } from "./types";
import { addDays, endOfWeek, localDateOf } from "./dates";

export const isOpen = (t: Task) => t.status !== "done";
export const isOverdue = (t: Task, today: ISODate) => isOpen(t) && t.dueDate !== null && t.dueDate < today;
export const loggedMinutes = (t: Task) => t.timeEntries.reduce((s, e) => s + e.minutes, 0);

export function kpis(data: AppData, today: ISODate) {
  const from = addDays(today, -6);
  return {
    open: data.tasks.filter(isOpen).length,
    overdue: data.tasks.filter((t) => isOverdue(t, today)).length,
    doneLast7: data.tasks.filter((t) => t.completedAt && localDateOf(t.completedAt) >= from && localDateOf(t.completedAt) <= today).length,
    activeProjects: data.projects.filter((p) => p.status === "active").length,
  };
}

export function completionPerDay(tasks: Task[], today: ISODate, days = 14): Array<{ date: ISODate; count: number }> {
  const out = Array.from({ length: days }, (_, i) => ({ date: addDays(today, i - (days - 1)), count: 0 }));
  for (const t of tasks) {
    if (!t.completedAt) continue;
    const d = localDateOf(t.completedAt);
    const slot = out.find((o) => o.date === d);
    if (slot) slot.count += 1;
  }
  return out;
}

export interface ProjectReportRow { projectId: string; name: string; key: string; total: number; done: number; pct: number; overdue: number; estimateHours: number; loggedHours: number }

export function projectReport(data: AppData, today: ISODate, projectId = ""): ProjectReportRow[] {
  return data.projects
    .filter((p) => !projectId || p.id === projectId)
    .map((p) => {
      const ts = data.tasks.filter((t) => t.projectId === p.id);
      const done = ts.filter((t) => t.status === "done").length;
      return {
        projectId: p.id,
        name: p.name,
        key: p.key,
        total: ts.length,
        done,
        pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
        overdue: ts.filter((t) => isOverdue(t, today)).length,
        estimateHours: ts.reduce((s, t) => s + (t.estimateHours ?? 0), 0),
        loggedHours: Math.round((ts.reduce((s, t) => s + loggedMinutes(t), 0) / 60) * 100) / 100,
      };
    });
}

export interface MemberReportRow { userId: string; name: string; open: Record<Priority, number>; hours7: number; hours30: number }

export function memberReport(data: AppData, today: ISODate, projectId = ""): MemberReportRow[] {
  const tasks = data.tasks.filter((t) => !projectId || t.projectId === projectId);
  const from7 = addDays(today, -6);
  const from30 = addDays(today, -29);
  return data.users.map((u) => {
    const open: Record<Priority, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
    let m7 = 0;
    let m30 = 0;
    for (const t of tasks) {
      if (t.assigneeId === u.id && isOpen(t)) open[t.priority] += 1;
      for (const e of t.timeEntries) {
        if (e.userId !== u.id) continue;
        const d = localDateOf(e.startedAt);
        if (d > today) continue;
        if (d >= from7) m7 += e.minutes;
        if (d >= from30) m30 += e.minutes;
      }
    }
    return { userId: u.id, name: u.name, open, hours7: Math.round((m7 / 60) * 100) / 100, hours30: Math.round((m30 / 60) * 100) / 100 };
  });
}

export type MyGroup = "overdue" | "today" | "week" | "later" | "none";
export const MY_GROUPS: Array<{ id: MyGroup; label: string }> = [
  { id: "overdue", label: "Overdue" }, { id: "today", label: "Today" }, { id: "week", label: "This week" }, { id: "later", label: "Later" }, { id: "none", label: "No date" },
];

export function groupMyTasks(tasks: Task[], today: ISODate, weekStartsOn: 0 | 1): Record<MyGroup, Task[]> {
  const wkEnd = endOfWeek(today, weekStartsOn);
  const g: Record<MyGroup, Task[]> = { overdue: [], today: [], week: [], later: [], none: [] };
  for (const t of tasks) {
    if (!isOpen(t)) continue;
    const d = t.dueDate;
    if (!d) g.none.push(t);
    else if (d < today) g.overdue.push(t);
    else if (d === today) g.today.push(t);
    else if (d <= wkEnd) g.week.push(t);
    else g.later.push(t);
  }
  const byDue = (a: Task, b: Task) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "") || a.title.localeCompare(b.title);
  for (const k of Object.keys(g) as MyGroup[]) g[k].sort(byDue);
  return g;
}
