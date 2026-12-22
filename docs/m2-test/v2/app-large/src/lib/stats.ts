import { todayISO } from "./clock";
import type { AppData, ISODate, Task } from "./types";

/** Add `n` calendar days to a YYYY-MM-DD string (local calendar, DST-safe). */
export function addDays(date: ISODate, n: number): ISODate {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return todayISO(new Date(y, m - 1, d + n));
}

/** Local calendar day of an ISO timestamp; null if missing/invalid. */
export function localDay(ts: string | null): ISODate | null {
  if (!ts) return null;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : todayISO(d);
}

export interface Kpis { open: number; overdue: number; done7d: number; activeProjects: number }

export function computeKpis(data: AppData, today: ISODate): Kpis {
  const active = new Set(data.projects.filter((p) => p.status === "active").map((p) => p.id));
  const start = addDays(today, -6);
  let open = 0, overdue = 0, done7d = 0;
  for (const t of data.tasks) {
    if (active.has(t.projectId) && t.status !== "done") {
      open++;
      if (t.dueDate !== null && t.dueDate < today) overdue++;
    }
    const day = t.status === "done" ? localDay(t.completedAt) : null;
    if (day && day >= start && day <= today) done7d++;
  }
  return { open, overdue, done7d, activeProjects: active.size };
}

/** Current user's open tasks in active projects due today..today+6, by due date (then code order). */
export function upcomingTasks(data: AppData, today: ISODate): Task[] {
  const active = new Set(data.projects.filter((p) => p.status === "active").map((p) => p.id));
  const end = addDays(today, 6);
  return data.tasks
    .filter((t) => t.assigneeId === data.settings.currentUserId && active.has(t.projectId) && t.status !== "done"
      && t.dueDate !== null && t.dueDate >= today && t.dueDate <= end)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!) || a.projectId.localeCompare(b.projectId) || a.number - b.number);
}

export interface DayCount { date: ISODate; count: number }

/** Completions per local day for the last `days` days, today included, oldest first. */
export function completionsPerDay(tasks: Task[], today: ISODate, days = 14): DayCount[] {
  const out: DayCount[] = Array.from({ length: days }, (_, i) => ({ date: addDays(today, i - days + 1), count: 0 }));
  const idx = new Map(out.map((d, i) => [d.date, i]));
  for (const t of tasks) {
    const day = t.status === "done" ? localDay(t.completedAt) : null;
    const i = day ? idx.get(day) : undefined;
    if (i !== undefined) out[i]!.count++;
  }
  return out;
}
