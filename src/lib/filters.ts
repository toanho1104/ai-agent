import { PRIORITY_RANK, STATUSES } from "./constants";
import { addDays, weekRange } from "./dates";
import type { ISODate, Label, Priority, Project, Task, TaskStatus, User } from "./types";

export type DueFilter = "" | "overdue" | "today" | "week" | "none";
export const DUE_OPTIONS: Array<{ id: DueFilter; label: string }> = [
  { id: "", label: "Any date" },
  { id: "overdue", label: "Overdue" },
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "none", label: "No date" },
];

export interface TaskFilters {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  /** "" = anyone, "none" = unassigned, otherwise a user id */
  assignee: string;
  labels: string[];
  project: string;
  due: DueFilter;
}
export const EMPTY_FILTERS: TaskFilters = { q: "", status: [], priority: [], assignee: "", labels: [], project: "", due: "" };

export interface FilterContext { today: ISODate; weekStartsOn: 0 | 1; projects: Project[] }

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

export function parseFilters(sp: URLSearchParams): TaskFilters {
  const due = sp.get("due") ?? "";
  return {
    q: sp.get("q") ?? "",
    status: list(sp.get("status")).filter((s): s is TaskStatus => (STATUSES as string[]).includes(s)),
    priority: list(sp.get("priority")).filter((p): p is Priority => p in PRIORITY_RANK),
    assignee: sp.get("assignee") ?? "",
    labels: list(sp.get("label")),
    project: sp.get("project") ?? "",
    due: (["overdue", "today", "week", "none"] as string[]).includes(due) ? (due as DueFilter) : "",
  };
}

/** Writes the filters into a copy of `base`, leaving unrelated params (sort, page) untouched. */
export function serializeFilters(f: TaskFilters, base: URLSearchParams = new URLSearchParams()): URLSearchParams {
  const sp = new URLSearchParams(base);
  const set = (k: string, v: string) => (v ? sp.set(k, v) : sp.delete(k));
  set("q", f.q);
  set("status", f.status.join(","));
  set("priority", f.priority.join(","));
  set("assignee", f.assignee);
  set("label", f.labels.join(","));
  set("project", f.project);
  set("due", f.due);
  return sp;
}

export function countActiveFilters(f: TaskFilters): number {
  return (f.q ? 1 : 0) + (f.status.length ? 1 : 0) + (f.priority.length ? 1 : 0) + (f.assignee ? 1 : 0) + (f.labels.length ? 1 : 0) + (f.project ? 1 : 0) + (f.due ? 1 : 0);
}

export function taskCode(task: Task, projects: Project[]): string {
  const p = projects.find((x) => x.id === task.projectId);
  return `${p?.key ?? "???"}-${task.number}`;
}

export function matchesDue(task: Task, due: DueFilter, ctx: FilterContext): boolean {
  if (!due) return true;
  if (due === "none") return task.dueDate === null;
  if (task.dueDate === null) return false;
  if (due === "overdue") return task.dueDate < ctx.today && task.status !== "done";
  if (due === "today") return task.dueDate === ctx.today;
  const [start, end] = weekRange(ctx.today, ctx.weekStartsOn);
  return task.dueDate >= start && task.dueDate <= end;
}

export function applyFilters(tasks: Task[], f: TaskFilters, ctx: FilterContext): Task[] {
  const q = f.q.trim().toLowerCase();
  const keys = new Map(ctx.projects.map((p) => [p.id, p.key]));
  return tasks.filter((t) => {
    if (q) {
      const code = `${keys.get(t.projectId) ?? ""}-${t.number}`.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !code.includes(q)) return false;
    }
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee === "none" ? t.assigneeId !== null : f.assignee && t.assigneeId !== f.assignee) return false;
    if (f.labels.length && !f.labels.some((l) => t.labelIds.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    return matchesDue(t, f.due, ctx);
  });
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due";
export type SortDir = "asc" | "desc";
export const SORT_KEYS: SortKey[] = ["code", "title", "project", "status", "priority", "assignee", "due"];

export function sortTasks(tasks: Task[], key: SortKey, dir: SortDir, ctx: { projects: Project[]; users: User[] }): Task[] {
  const proj = new Map(ctx.projects.map((p) => [p.id, p]));
  const usr = new Map(ctx.users.map((u) => [u.id, u.name]));
  const cmpStr = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });
  const cmp = (a: Task, b: Task): number => {
    switch (key) {
      case "code": return cmpStr(proj.get(a.projectId)?.key ?? "", proj.get(b.projectId)?.key ?? "") || a.number - b.number;
      case "title": return cmpStr(a.title, b.title);
      case "project": return cmpStr(proj.get(a.projectId)?.name ?? "", proj.get(b.projectId)?.name ?? "");
      case "status": return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status);
      case "priority": return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      case "assignee": return cmpStr(usr.get(a.assigneeId ?? "") ?? "\uffff", usr.get(b.assigneeId ?? "") ?? "\uffff");
      case "due": return (a.dueDate ?? "9999-99-99").localeCompare(b.dueDate ?? "9999-99-99");
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  return tasks
    .map((t, i) => [t, i] as const)
    .sort((x, y) => sign * cmp(x[0], y[0]) || x[1] - y[1])
    .map(([t]) => t);
}

export function paginate<T>(items: T[], page: number, size: number): { items: T[]; page: number; pageCount: number; total: number } {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return { items: items.slice((p - 1) * size, p * size), page: p, pageCount, total: items.length };
}

export function isOverdue(task: Pick<Task, "dueDate" | "status">, today: ISODate): boolean {
  return task.dueDate !== null && task.dueDate < today && task.status !== "done";
}

export type MyTaskGroup = "overdue" | "today" | "week" | "later" | "none";
export const MY_TASK_GROUPS: Array<{ id: MyTaskGroup; label: string }> = [
  { id: "overdue", label: "Overdue" }, { id: "today", label: "Today" }, { id: "week", label: "This week" }, { id: "later", label: "Later" }, { id: "none", label: "No date" },
];
/** Groups open tasks; "This week" is the rest of the week after today. */
export function groupMyTasks(tasks: Task[], today: ISODate, weekStartsOn: 0 | 1): Record<MyTaskGroup, Task[]> {
  const [, end] = weekRange(today, weekStartsOn);
  const g: Record<MyTaskGroup, Task[]> = { overdue: [], today: [], week: [], later: [], none: [] };
  for (const t of tasks) {
    if (t.status === "done") continue;
    if (!t.dueDate) g.none.push(t);
    else if (t.dueDate < today) g.overdue.push(t);
    else if (t.dueDate === today) g.today.push(t);
    else if (t.dueDate <= end) g.week.push(t);
    else g.later.push(t);
  }
  for (const k of Object.keys(g) as MyTaskGroup[]) g[k].sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  return g;
}

export function nextSevenDays(tasks: Task[], userId: string, today: ISODate): Task[] {
  const end = addDays(today, 7);
  return tasks.filter((t) => t.assigneeId === userId && t.status !== "done" && t.dueDate !== null && t.dueDate >= today && t.dueDate <= end).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
}

export type { Label };
