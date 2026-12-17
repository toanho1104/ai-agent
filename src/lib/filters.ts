import type { Priority, Project, Task, TaskStatus, User, Label } from "./types";
import { addDays, endOfWeek, startOfWeek } from "./dates";

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
export const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
export type DueFilter = "" | "overdue" | "today" | "week" | "none";
export const DUE_LABEL: Record<Exclude<DueFilter, "">, string> = { overdue: "Overdue", today: "Today", week: "This week", none: "No date" };

export interface TaskFilters {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  /** "" = anyone, "unassigned", or a user id */
  assignee: string;
  label: string[];
  project: string;
  due: DueFilter;
}
export const EMPTY_FILTERS: TaskFilters = { q: "", status: [], priority: [], assignee: "", label: [], project: "", due: "" };

type ParamsLike = { get(k: string): string | null };

function list<T extends string>(raw: string | null, allowed?: readonly T[]): T[] {
  if (!raw) return [];
  const xs = raw.split(",").map((s) => s.trim()).filter(Boolean) as T[];
  return allowed ? xs.filter((x) => allowed.includes(x)) : xs;
}

export function parseFilters(p: ParamsLike): TaskFilters {
  const due = p.get("due");
  return {
    q: p.get("q") ?? "",
    status: list(p.get("status"), STATUSES),
    priority: list(p.get("priority"), PRIORITIES),
    assignee: p.get("assignee") ?? "",
    label: list(p.get("label")),
    project: p.get("project") ?? "",
    due: due === "overdue" || due === "today" || due === "week" || due === "none" ? due : "",
  };
}

/** Serialize only non-empty filters; extra params (like page/sort) can be passed to keep. */
export function serializeFilters(f: TaskFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.status.length) p.set("status", f.status.join(","));
  if (f.priority.length) p.set("priority", f.priority.join(","));
  if (f.assignee) p.set("assignee", f.assignee);
  if (f.label.length) p.set("label", f.label.join(","));
  if (f.project) p.set("project", f.project);
  if (f.due) p.set("due", f.due);
  return p;
}
export function hasActiveFilters(f: TaskFilters): boolean {
  return serializeFilters(f).size > 0;
}

export interface FilterContext {
  today: string;
  weekStartsOn: 0 | 1;
  projects: Project[];
  users: User[];
  labels?: Label[];
}

export function filterTasks(tasks: Task[], f: TaskFilters, ctx: Pick<FilterContext, "today" | "weekStartsOn" | "projects">): Task[] {
  const q = f.q.trim().toLowerCase();
  const keyOf = new Map(ctx.projects.map((p) => [p.id, p.key]));
  const weekStart = startOfWeek(ctx.today, ctx.weekStartsOn);
  const weekEnd = endOfWeek(ctx.today, ctx.weekStartsOn);
  return tasks.filter((t) => {
    if (q) {
      const code = `${keyOf.get(t.projectId) ?? ""}-${t.number}`.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !code.includes(q)) return false;
    }
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee === "unassigned") { if (t.assigneeId) return false; }
    else if (f.assignee && t.assigneeId !== f.assignee) return false;
    if (f.label.length && !f.label.some((l) => t.labelIds.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    if (f.due) {
      const d = t.dueDate;
      if (f.due === "none") return d === null;
      if (!d) return false;
      if (f.due === "overdue") return d < ctx.today && t.status !== "done";
      if (f.due === "today") return d === ctx.today;
      if (f.due === "week") return d >= weekStart && d <= weekEnd;
    }
    return true;
  });
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due";
export type SortDir = "asc" | "desc";
export const SORT_KEYS: SortKey[] = ["code", "title", "project", "status", "priority", "assignee", "due"];

export function sortTasks(tasks: Task[], key: SortKey, dir: SortDir, ctx: { projects: Project[]; users: User[] }): Task[] {
  const proj = new Map(ctx.projects.map((p) => [p.id, p]));
  const user = new Map(ctx.users.map((u) => [u.id, u]));
  const sgn = dir === "asc" ? 1 : -1;
  const cmpStr = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });
  const base = (a: Task, b: Task): number => {
    switch (key) {
      case "code": return cmpStr(proj.get(a.projectId)?.key ?? "", proj.get(b.projectId)?.key ?? "") || a.number - b.number;
      case "title": return cmpStr(a.title, b.title);
      case "project": return cmpStr(proj.get(a.projectId)?.name ?? "", proj.get(b.projectId)?.name ?? "");
      case "status": return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status);
      case "priority": return PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
      case "assignee": return cmpStr(user.get(a.assigneeId ?? "")?.name ?? "", user.get(b.assigneeId ?? "")?.name ?? "");
      case "due": return (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
    }
  };
  return tasks
    .map((t, i) => ({ t, i }))
    .sort((x, y) => {
      // Unassigned and undated always sort last, in both directions.
      if (key === "due" && (!x.t.dueDate || !y.t.dueDate) && x.t.dueDate !== y.t.dueDate) return x.t.dueDate ? -1 : 1;
      if (key === "assignee" && (!x.t.assigneeId || !y.t.assigneeId) && x.t.assigneeId !== y.t.assigneeId) return x.t.assigneeId ? -1 : 1;
      return sgn * base(x.t, y.t) || x.i - y.i;
    })
    .map((x) => x.t);
}

export function paginate<T>(items: T[], page: number, size = 20): { items: T[]; page: number; pageCount: number; total: number } {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return { items: items.slice((p - 1) * size, p * size), page: p, pageCount, total: items.length };
}

export type MyTaskGroup = "overdue" | "today" | "week" | "later" | "none";
export const MY_GROUPS: MyTaskGroup[] = ["overdue", "today", "week", "later", "none"];
export function groupMyTask(t: Task, today: string, weekStartsOn: 0 | 1): MyTaskGroup {
  if (!t.dueDate) return "none";
  if (t.dueDate < today) return "overdue";
  if (t.dueDate === today) return "today";
  if (t.dueDate <= endOfWeek(today, weekStartsOn)) return "week";
  return "later";
}
export function isOverdue(t: Pick<Task, "dueDate" | "status">, today: string): boolean {
  return !!t.dueDate && t.dueDate < today && t.status !== "done";
}
export function nextDays(today: string, n: number): { from: string; to: string } {
  return { from: today, to: addDays(today, n) };
}
