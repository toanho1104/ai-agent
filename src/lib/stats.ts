import { toCsv } from "./csv";
import { today as clockToday } from "./clock";
import { addDays, toISODate } from "./dates";
import type { AppData, ID, ISODate, Priority, Project, Task, User } from "./types";

const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export function projectCounts(d: AppData, projectId: ID): { total: number; open: number; done: number; pct: number } {
  const ts = d.tasks.filter((t) => t.projectId === projectId);
  const done = ts.filter((t) => t.status === "done").length;
  return { total: ts.length, open: ts.length - done, done, pct: ts.length ? Math.round((done / ts.length) * 100) : 0 };
}

const localDate = (iso: string): ISODate => toISODate(new Date(iso));

/** Open/overdue/doneLast7 cover tasks of ALL projects, matching the filtered /tasks views the cards link to. */
export function dashboardKpis(d: AppData, today: ISODate): { open: number; overdue: number; doneLast7: number; activeProjects: number } {
  const ts = d.tasks;
  const from = addDays(today, -6);
  return {
    open: ts.filter((t) => t.status !== "done").length,
    overdue: ts.filter((t) => t.status !== "done" && t.dueDate !== null && t.dueDate < today).length,
    doneLast7: ts.filter((t) => {
      if (t.status !== "done" || !t.completedAt) return false;
      const c = localDate(t.completedAt);
      return c >= from && c <= today;
    }).length,
    activeProjects: d.projects.filter((p) => p.status === "active").length,
  };
}

export function completionSeries(d: AppData, today: ISODate, days = 14): Array<{ date: ISODate; count: number }> {
  const series = Array.from({ length: days }, (_, i) => ({ date: addDays(today, i - (days - 1)), count: 0 }));
  const idx = new Map(series.map((s, i) => [s.date, i]));
  for (const t of d.tasks) {
    if (!t.completedAt) continue;
    const i = idx.get(localDate(t.completedAt));
    if (i !== undefined) series[i]!.count += 1;
  }
  return series;
}

export function upcomingForUser(d: AppData, userId: ID, today: ISODate, days = 7): Task[] {
  const end = addDays(today, days);
  return d.tasks
    .filter((t) => t.assigneeId === userId && t.status !== "done" && t.dueDate !== null && t.dueDate >= today && t.dueDate <= end)
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : a.dueDate! > b.dueDate! ? 1 : 0));
}

export function projectReport(
  d: AppData,
  projectId: ID | "",
): Array<{ project: Project; total: number; done: number; pct: number; overdue: number; estimateHours: number; loggedHours: number }> {
  const today = clockToday();
  return d.projects
    .filter((p) => !projectId || p.id === projectId)
    .map((project) => {
      const ts = d.tasks.filter((t) => t.projectId === project.id);
      const c = projectCounts(d, project.id);
      const minutes = ts.reduce((a, t) => a + t.timeEntries.reduce((x, e) => x + e.minutes, 0), 0);
      return {
        project,
        total: c.total,
        done: c.done,
        pct: c.pct,
        overdue: ts.filter((t) => t.status !== "done" && t.dueDate !== null && t.dueDate < today).length,
        estimateHours: ts.reduce((a, t) => a + (t.estimateHours ?? 0), 0),
        loggedHours: Math.round((minutes / 60) * 100) / 100,
      };
    });
}

export function memberReport(
  d: AppData,
  projectId: ID | "",
  now: Date,
): Array<{ user: User; open: Record<Priority, number>; hours7: number; hours30: number }> {
  const ts = d.tasks.filter((t) => !projectId || t.projectId === projectId);
  // Compare by local calendar date: manual entries are stored at noon UTC of their day, which may be "later than now".
  const today = toISODate(now);
  const from7 = addDays(today, -6);
  const from30 = addDays(today, -29);
  return d.users.map((user) => {
    const open = Object.fromEntries(PRIORITIES.map((p) => [p, 0])) as Record<Priority, number>;
    let m7 = 0;
    let m30 = 0;
    for (const t of ts) {
      if (t.assigneeId === user.id && t.status !== "done") open[t.priority] += 1;
      for (const e of t.timeEntries) {
        if (e.userId !== user.id) continue;
        const day = toISODate(new Date(e.startedAt));
        if (day > today) continue;
        if (day >= from7) m7 += e.minutes;
        if (day >= from30) m30 += e.minutes;
      }
    }
    return { user, open, hours7: Math.round((m7 / 60) * 100) / 100, hours30: Math.round((m30 / 60) * 100) / 100 };
  });
}

export function reportCsv(rows: ReturnType<typeof projectReport>): string {
  return toCsv([
    ["Project", "Key", "Total", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
    ...rows.map((r) => [r.project.name, r.project.key, r.total, r.done, r.pct, r.overdue, r.estimateHours, r.loggedHours]),
  ]);
}
