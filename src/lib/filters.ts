import { endOfWeek } from "./dates";
import { PRIORITIES, PRIORITY_RANK, STATUSES, taskCode } from "./selectors";
import type { ID, ISODate, Priority, Project, Task, TaskStatus } from "./types";

export type DueFilter = "" | "overdue" | "today" | "week" | "none";
export interface TaskFilters {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  /** "" = anyone, "unassigned", or a user id */
  assignee: string;
  labels: ID[];
  project: string;
  due: DueFilter;
}
export const EMPTY_FILTERS: TaskFilters = { q: "", status: [], priority: [], assignee: "", labels: [], project: "", due: "" };
export const FILTER_KEYS = ["q", "status", "priority", "assignee", "labels", "project", "due"] as const;
const DUES: DueFilter[] = ["overdue", "today", "week", "none"];

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

export function parseFilters(params: URLSearchParams): TaskFilters {
  const due = params.get("due") as DueFilter | null;
  return {
    q: params.get("q") ?? "",
    status: list(params.get("status")).filter((s): s is TaskStatus => (STATUSES as string[]).includes(s)),
    priority: list(params.get("priority")).filter((s): s is Priority => (PRIORITIES as string[]).includes(s)),
    assignee: params.get("assignee") ?? "",
    labels: list(params.get("labels")),
    project: params.get("project") ?? "",
    due: due && DUES.includes(due) ? due : "",
  };
}

/** Writes the filter keys into `params` (removing empty ones) and returns it. */
export function writeFilters(params: URLSearchParams, f: TaskFilters): URLSearchParams {
  for (const k of FILTER_KEYS) params.delete(k);
  if (f.q) params.set("q", f.q);
  if (f.status.length) params.set("status", f.status.join(","));
  if (f.priority.length) params.set("priority", f.priority.join(","));
  if (f.assignee) params.set("assignee", f.assignee);
  if (f.labels.length) params.set("labels", f.labels.join(","));
  if (f.project) params.set("project", f.project);
  if (f.due) params.set("due", f.due);
  return params;
}

export function hasFilters(f: TaskFilters): boolean {
  return !!(f.q || f.status.length || f.priority.length || f.assignee || f.labels.length || f.project || f.due);
}

export interface FilterContext { projects: Pick<Project, "id" | "key">[]; today: ISODate; weekStartsOn: 0 | 1 }

export function applyFilters(tasks: Task[], f: TaskFilters, ctx: FilterContext): Task[] {
  const q = f.q.trim().toLowerCase();
  const weekEnd = endOfWeek(ctx.today, ctx.weekStartsOn);
  return tasks.filter((t) => {
    if (q && !t.title.toLowerCase().includes(q) && !taskCode(t, ctx.projects).toLowerCase().includes(q)) return false;
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee === "unassigned" ? t.assigneeId !== null : f.assignee && t.assigneeId !== f.assignee) return false;
    if (f.labels.length && !f.labels.some((l) => t.labelIds.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    switch (f.due) {
      case "overdue": if (!(t.dueDate && t.dueDate < ctx.today && t.status !== "done")) return false; break;
      case "today": if (t.dueDate !== ctx.today) return false; break;
      case "week": if (!(t.dueDate && t.dueDate >= ctx.today && t.dueDate <= weekEnd)) return false; break;
      case "none": if (t.dueDate !== null) return false; break;
    }
    return true;
  });
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due" | "labels";
export const SORT_KEYS: SortKey[] = ["code", "title", "project", "status", "priority", "assignee", "due", "labels"];

export interface SortContext {
  projects: Pick<Project, "id" | "key" | "name">[];
  userName: (id: ID | null) => string;
  labelName: (id: ID) => string;
}

export function sortTasks(tasks: Task[], key: SortKey, dir: "asc" | "desc", ctx: SortContext): Task[] {
  const val = (t: Task): string | number => {
    switch (key) {
      case "code": return t.number;
      case "title": return t.title.toLowerCase();
      case "project": return ctx.projects.find((p) => p.id === t.projectId)?.name.toLowerCase() ?? "";
      case "status": return STATUSES.indexOf(t.status);
      case "priority": return PRIORITY_RANK[t.priority];
      case "assignee": return t.assigneeId ? ctx.userName(t.assigneeId).toLowerCase() : "\uffff";
      case "due": return t.dueDate ?? "\uffff";
      case "labels": return t.labelIds.map(ctx.labelName).sort().join(",").toLowerCase() || "\uffff";
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  return tasks
    .map((t, i) => ({ t, i }))
    .sort((a, b) => {
      const x = val(a.t), y = val(b.t);
      let c = x < y ? -1 : x > y ? 1 : 0;
      if (c === 0 && key === "code") c = (ctx.projects.find((p) => p.id === a.t.projectId)?.key ?? "").localeCompare(ctx.projects.find((p) => p.id === b.t.projectId)?.key ?? "");
      return c * sign || a.i - b.i;
    })
    .map((x) => x.t);
}

export function paginate<T>(items: T[], page: number, size: number): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { items: items.slice((p - 1) * size, p * size), page: p, pages };
}

export type MyGroup = "overdue" | "today" | "week" | "later" | "none";
export const MY_GROUPS: Array<{ id: MyGroup; label: string }> = [
  { id: "overdue", label: "Overdue" }, { id: "today", label: "Today" }, { id: "week", label: "This week" }, { id: "later", label: "Later" }, { id: "none", label: "No date" },
];
export function groupMyTask(t: Task, today: ISODate, weekStartsOn: 0 | 1): MyGroup {
  if (!t.dueDate) return "none";
  if (t.dueDate < today) return "overdue";
  if (t.dueDate === today) return "today";
  return t.dueDate <= endOfWeek(today, weekStartsOn) ? "week" : "later";
}
