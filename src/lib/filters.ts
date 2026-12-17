import { addDays, endOfWeek, startOfWeek } from "./dates";
import type { ISODate, Priority, Task, TaskStatus } from "./types";

export type DueRange = "" | "overdue" | "today" | "week" | "none";
export interface TaskFilters {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  assignee: string; // "" any, "none" unassigned, or user id
  labels: string[];
  project: string;
  due: DueRange;
}
export const EMPTY_FILTERS: TaskFilters = { q: "", status: [], priority: [], assignee: "", labels: [], project: "", due: "" };

const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
const DUES: DueRange[] = ["overdue", "today", "week", "none"];

export function parseFilters(params: URLSearchParams | { get(k: string): string | null }): TaskFilters {
  const list = (k: string) => (params.get(k) ?? "").split(",").filter(Boolean);
  const due = params.get("due") ?? "";
  return {
    q: params.get("q") ?? "",
    status: list("status").filter((s): s is TaskStatus => STATUSES.includes(s as TaskStatus)),
    priority: list("priority").filter((s): s is Priority => PRIORITIES.includes(s as Priority)),
    assignee: params.get("assignee") ?? "",
    labels: list("labels"),
    project: params.get("project") ?? "",
    due: DUES.includes(due as DueRange) ? (due as DueRange) : "",
  };
}

export function serializeFilters(f: TaskFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.status.length) p.set("status", f.status.join(","));
  if (f.priority.length) p.set("priority", f.priority.join(","));
  if (f.assignee) p.set("assignee", f.assignee);
  if (f.labels.length) p.set("labels", f.labels.join(","));
  if (f.project) p.set("project", f.project);
  if (f.due) p.set("due", f.due);
  return p;
}

export function hasFilters(f: TaskFilters): boolean {
  return serializeFilters(f).toString() !== "";
}

export interface FilterContext {
  today: ISODate;
  weekStartsOn: 0 | 1;
  /** Resolves a task to its display code, used for text search. */
  codeOf?: (t: Task) => string;
}

export function isOverdue(t: Pick<Task, "dueDate" | "status">, today: ISODate): boolean {
  return !!t.dueDate && t.dueDate < today && t.status !== "done";
}

export function matchesFilters(t: Task, f: TaskFilters, ctx: FilterContext): boolean {
  if (f.q) {
    const q = f.q.trim().toLowerCase();
    const hay = `${t.title} ${ctx.codeOf ? ctx.codeOf(t) : ""}`.toLowerCase();
    if (q && !hay.includes(q)) return false;
  }
  if (f.status.length && !f.status.includes(t.status)) return false;
  if (f.priority.length && !f.priority.includes(t.priority)) return false;
  if (f.assignee === "none") { if (t.assigneeId) return false; }
  else if (f.assignee && t.assigneeId !== f.assignee) return false;
  if (f.labels.length && !f.labels.some((l) => t.labelIds.includes(l))) return false;
  if (f.project && t.projectId !== f.project) return false;
  if (f.due) {
    if (f.due === "none") return t.dueDate === null;
    if (!t.dueDate) return false;
    if (f.due === "overdue") return isOverdue(t, ctx.today);
    if (f.due === "today") return t.dueDate === ctx.today;
    if (f.due === "week") return t.dueDate >= startOfWeek(ctx.today, ctx.weekStartsOn) && t.dueDate <= endOfWeek(ctx.today, ctx.weekStartsOn);
  }
  return true;
}

export function filterTasks(tasks: Task[], f: TaskFilters, ctx: FilterContext): Task[] {
  return tasks.filter((t) => matchesFilters(t, f, ctx));
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due" | "labels";
export interface SortState { key: SortKey; dir: "asc" | "desc" }

const STATUS_RANK: Record<TaskStatus, number> = { todo: 0, in_progress: 1, review: 2, done: 3 };
const PRIORITY_RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };

export interface SortLookups {
  codeOf: (t: Task) => string;
  projectName: (t: Task) => string;
  assigneeName: (t: Task) => string;
  labelNames: (t: Task) => string;
}

export function sortTasks(tasks: Task[], sort: SortState, lk: SortLookups): Task[] {
  const mul = sort.dir === "asc" ? 1 : -1;
  const str = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });
  const cmp = (a: Task, b: Task): number => {
    switch (sort.key) {
      case "code": {
        const pa = lk.projectName(a), pb = lk.projectName(b);
        return str(pa, pb) || a.number - b.number;
      }
      case "title": return str(a.title, b.title);
      case "project": return str(lk.projectName(a), lk.projectName(b));
      case "status": return STATUS_RANK[a.status] - STATUS_RANK[b.status];
      case "priority": return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      case "assignee": return str(lk.assigneeName(a), lk.assigneeName(b));
      case "labels": return str(lk.labelNames(a), lk.labelNames(b));
      case "due": return a.dueDate && b.dueDate ? (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0) : 0;
    }
  };
  return tasks
    .map((t, i) => ({ t, i }))
    .sort((x, y) => {
      const c = cmp(x.t, y.t);
      if (sort.key === "due" && (!x.t.dueDate || !y.t.dueDate)) {
        if (!x.t.dueDate && !y.t.dueDate) return x.i - y.i;
        return !x.t.dueDate ? 1 : -1;
      }
      return c * mul || x.i - y.i;
    })
    .map((x) => x.t);
}

export function paginate<T>(items: T[], page: number, size: number): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { items: items.slice((p - 1) * size, p * size), page: p, pages };
}

export type MyGroup = "overdue" | "today" | "week" | "later" | "none";
export function groupMyTasks(tasks: Task[], ctx: FilterContext): Record<MyGroup, Task[]> {
  const out: Record<MyGroup, Task[]> = { overdue: [], today: [], week: [], later: [], none: [] };
  const wkEnd = endOfWeek(ctx.today, ctx.weekStartsOn);
  for (const t of tasks) {
    if (t.status === "done") continue;
    if (!t.dueDate) out.none.push(t);
    else if (t.dueDate < ctx.today) out.overdue.push(t);
    else if (t.dueDate === ctx.today) out.today.push(t);
    else if (t.dueDate <= wkEnd) out.week.push(t);
    else out.later.push(t);
  }
  for (const g of Object.values(out)) g.sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  return out;
}

export function dueSoon(tasks: Task[], today: ISODate, days: number): Task[] {
  const end = addDays(today, days);
  return tasks.filter((t) => t.status !== "done" && t.dueDate && t.dueDate >= today && t.dueDate <= end).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
}
