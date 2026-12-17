import { addDays, weekRange } from "./dates";
import { completionsPerDay } from "./stats";
import type { AppData, ID, ISODate, Task } from "./types";

export type DueBucket = "overdue" | "today" | "week" | "later" | "none";
export const BUCKET_LABELS: Record<DueBucket, string> = { overdue: "Overdue", today: "Today", week: "This week", later: "Later", none: "No date" };
export const BUCKETS: DueBucket[] = ["overdue", "today", "week", "later", "none"];

export function dueBucket(t: Task, today: ISODate, ws: 0 | 1): DueBucket {
  if (!t.dueDate) return "none";
  if (t.dueDate < today) return "overdue";
  if (t.dueDate === today) return "today";
  return t.dueDate <= weekRange(today, ws)[1] ? "week" : "later";
}

/** Groups tasks by due bucket, each sorted by due date. */
export function groupByDue(tasks: Task[], today: ISODate, ws: 0 | 1): Record<DueBucket, Task[]> {
  const out: Record<DueBucket, Task[]> = { overdue: [], today: [], week: [], later: [], none: [] };
  for (const t of tasks) out[dueBucket(t, today, ws)].push(t);
  for (const b of BUCKETS) out[b].sort((x, y) => (x.dueDate ?? "").localeCompare(y.dueDate ?? ""));
  return out;
}

export function kpis(d: AppData, today: ISODate) {
  const open = d.tasks.filter((t) => t.status !== "done");
  return {
    open: open.length,
    overdue: open.filter((t) => t.dueDate !== null && t.dueDate < today).length,
    doneLast7: completionsPerDay(d, today, 7).reduce((a, x) => a + x.count, 0),
    activeProjects: d.projects.filter((p) => p.status === "active").length,
  };
}

/** Open tasks assigned to `userId` due from today through today + days. */
export function upcomingFor(d: AppData, userId: ID, today: ISODate, days: number): Task[] {
  const end = addDays(today, days);
  return d.tasks
    .filter((t) => t.assigneeId === userId && t.status !== "done" && t.dueDate !== null && t.dueDate >= today && t.dueDate <= end)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
}
