import type { ISODate, Priority, Project, Task, TaskStatus, User } from "./types";
import { weekRange } from "./dates";

export type DueRange = "overdue" | "today" | "week" | "none";
export interface TaskFilters {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  /** user id or "unassigned"; empty = any */
  assignee: string;
  label: string[];
  project: string;
  due: DueRange | "";
}

export const emptyFilters: TaskFilters = { q: "", status: [], priority: [], assignee: "", label: [], project: "", due: "" };

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
export const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
const DUES: DueRange[] = ["overdue", "today", "week", "none"];

type Params = { get(name: string): string | null };

export function parseFilters(params: Params): TaskFilters {
  const list = <T extends string>(k: string, allowed?: readonly T[]): T[] =>
    (params.get(k) ?? "").split(",").filter((x): x is T => !!x && (!allowed || (allowed as readonly string[]).includes(x)));
  const due = params.get("due") ?? "";
  return {
    q: params.get("q") ?? "",
    status: list("status", STATUSES),
    priority: list("priority", PRIORITIES),
    assignee: params.get("assignee") ?? "",
    label: list<string>("label"),
    project: params.get("project") ?? "",
    due: (DUES as string[]).includes(due) ? (due as DueRange) : "",
  };
}

export function filtersToParams(f: TaskFilters): URLSearchParams {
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

export function hasFilters(f: TaskFilters): boolean {
  return !!(f.q || f.status.length || f.priority.length || f.assignee || f.label.length || f.project || f.due);
}

export function taskCode(task: Pick<Task, "number" | "projectId">, projects: Pick<Project, "id" | "key">[]): string {
  const p = projects.find((x) => x.id === task.projectId);
  return `${p?.key ?? "?"}-${task.number}`;
}

export function applyFilters(
  tasks: Task[],
  f: TaskFilters,
  ctx: { today: ISODate; weekStartsOn: 0 | 1; projects: Project[] },
): Task[] {
  const q = f.q.trim().toLowerCase();
  const wk = weekRange(ctx.today, ctx.weekStartsOn);
  return tasks.filter((t) => {
    if (q && !t.title.toLowerCase().includes(q) && !taskCode(t, ctx.projects).toLowerCase().includes(q)) return false;
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee === "unassigned" ? t.assigneeId !== null : f.assignee && t.assigneeId !== f.assignee) return false;
    if (f.label.length && !f.label.some((l) => t.labelIds.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    if (f.due) {
      const d = t.dueDate;
      if (f.due === "none") return d === null;
      if (!d) return false;
      if (f.due === "overdue") return d < ctx.today && t.status !== "done";
      if (f.due === "today") return d === ctx.today;
      if (f.due === "week") return d >= wk.start && d <= wk.end;
    }
    return true;
  });
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due";
export interface Sort { key: SortKey; dir: "asc" | "desc" }

export function sortTasks(tasks: Task[], sort: Sort, ctx: { projects: Project[]; users: User[] }): Task[] {
  const dir = sort.dir === "asc" ? 1 : -1;
  const proj = (t: Task) => ctx.projects.find((p) => p.id === t.projectId);
  const val = (t: Task): string | number => {
    switch (sort.key) {
      case "code": return (proj(t)?.key ?? "") + String(t.number).padStart(6, "0");
      case "title": return t.title.toLowerCase();
      case "project": return (proj(t)?.name ?? "").toLowerCase();
      case "status": return STATUSES.indexOf(t.status);
      case "priority": return PRIORITIES.indexOf(t.priority);
      case "assignee": return (ctx.users.find((u) => u.id === t.assigneeId)?.name ?? "").toLowerCase();
      case "due": return t.dueDate ?? "";
    }
  };
  return [...tasks].sort((a, b) => {
    const va = val(a), vb = val(b);
    // empty values always last
    if (sort.key === "due" || sort.key === "assignee") {
      if (va === "" && vb !== "") return 1;
      if (vb === "" && va !== "") return -1;
    }
    if (va < vb) return -1 * dir;
    if (va > vb) return 1 * dir;
    return a.id < b.id ? -1 : 1;
  });
}

export function paginate<T>(items: T[], page: number, size = 20): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { items: items.slice((p - 1) * size, p * size), page: p, pages };
}
