import { weekRange } from "./dates";
import type { ISODate, Priority, Project, Task, TaskStatus, User } from "./types";

export type DueFilter = "" | "overdue" | "today" | "week" | "none";
export interface TaskFilters {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  /** "" = anyone, "none" = unassigned, otherwise a user id. */
  assignee: string;
  labels: string[];
  project: string;
  due: DueFilter;
}
export const EMPTY_FILTERS: TaskFilters = { q: "", status: [], priority: [], assignee: "", labels: [], project: "", due: "" };

const list = (p: URLSearchParams, k: string) => (p.get(k) ?? "").split(",").filter(Boolean);
const DUES: DueFilter[] = ["overdue", "today", "week", "none"];
const STATUS_SET = ["todo", "in_progress", "review", "done"];
const PRIORITY_SET = ["low", "medium", "high", "urgent"];

export function parseFilters(p: URLSearchParams): TaskFilters {
  const due = p.get("due") as DueFilter;
  return {
    q: p.get("q") ?? "",
    status: list(p, "status").filter((s) => STATUS_SET.includes(s)) as TaskStatus[],
    priority: list(p, "priority").filter((s) => PRIORITY_SET.includes(s)) as Priority[],
    assignee: p.get("assignee") ?? "",
    labels: list(p, "labels"),
    project: p.get("project") ?? "",
    due: DUES.includes(due) ? due : "",
  };
}

/** Writes filters into (a copy of) params, leaving unrelated keys alone. */
export function serializeFilters(f: TaskFilters, base = new URLSearchParams()): URLSearchParams {
  const p = new URLSearchParams(base);
  for (const k of ["q", "status", "priority", "assignee", "labels", "project", "due"]) p.delete(k);
  if (f.q) p.set("q", f.q);
  if (f.status.length) p.set("status", f.status.join(","));
  if (f.priority.length) p.set("priority", f.priority.join(","));
  if (f.assignee) p.set("assignee", f.assignee);
  if (f.labels.length) p.set("labels", f.labels.join(","));
  if (f.project) p.set("project", f.project);
  if (f.due) p.set("due", f.due);
  return p;
}
export const hasFilters = (f: TaskFilters) => JSON.stringify(f) !== JSON.stringify(EMPTY_FILTERS);

export interface FilterCtx { projects: Project[]; today: ISODate; weekStartsOn: 0 | 1 }
export const taskCode = (t: Task, projects: Project[]) => `${projects.find((p) => p.id === t.projectId)?.key ?? "?"}-${t.number}`;
export const isOverdue = (t: Task, today: ISODate) => !!t.dueDate && t.dueDate < today && t.status !== "done";

export function applyFilters(tasks: Task[], f: TaskFilters, ctx: FilterCtx): Task[] {
  const q = f.q.trim().toLowerCase();
  const [ws, we] = weekRange(ctx.today, ctx.weekStartsOn);
  return tasks.filter((t) => {
    if (q && !t.title.toLowerCase().includes(q) && !taskCode(t, ctx.projects).toLowerCase().includes(q)) return false;
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee === "none" ? t.assigneeId !== null : f.assignee && t.assigneeId !== f.assignee) return false;
    if (f.labels.length && !f.labels.some((l) => t.labelIds.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    if (f.due === "overdue" && !isOverdue(t, ctx.today)) return false;
    if (f.due === "today" && t.dueDate !== ctx.today) return false;
    if (f.due === "week" && !(t.dueDate && t.dueDate >= ws && t.dueDate <= we)) return false;
    if (f.due === "none" && t.dueDate !== null) return false;
    return true;
  });
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due" | "labels";
const STATUS_RANK = { todo: 0, in_progress: 1, review: 2, done: 3 };
const PRIO_RANK = { low: 0, medium: 1, high: 2, urgent: 3 };

export function sortTasks(tasks: Task[], key: SortKey, dir: "asc" | "desc", ctx: { projects: Project[]; users: User[] }): Task[] {
  const name = (t: Task) => ctx.users.find((u) => u.id === t.assigneeId)?.name ?? "";
  const val = (t: Task): string | number => {
    switch (key) {
      case "code": return taskCode(t, ctx.projects);
      case "title": return t.title.toLowerCase();
      case "project": return ctx.projects.find((p) => p.id === t.projectId)?.name.toLowerCase() ?? "";
      case "status": return STATUS_RANK[t.status];
      case "priority": return PRIO_RANK[t.priority];
      case "assignee": return name(t).toLowerCase();
      case "due": return t.dueDate ?? "";
      case "labels": return t.labelIds.length;
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  return [...tasks].sort((a, b) => {
    // Empty due dates and unassigned always sort last regardless of direction.
    if (key === "due" && (!a.dueDate || !b.dueDate)) return a.dueDate === b.dueDate ? 0 : a.dueDate ? -1 : 1;
    if (key === "assignee" && (!a.assigneeId || !b.assigneeId)) return a.assigneeId === b.assigneeId ? 0 : a.assigneeId ? -1 : 1;
    const x = val(a), y = val(b);
    const c = x < y ? -1 : x > y ? 1 : 0;
    // code compares by project key then numeric number
    if (key === "code" && c === 0) return 0;
    return c * sign || a.number - b.number;
  });
}

