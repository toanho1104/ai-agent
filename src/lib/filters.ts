import type { AppData, ISODate, Priority, Task, TaskStatus } from "./types";
import { addDays, endOfWeek, startOfWeek } from "./dates";

export type DueFilter = "" | "overdue" | "today" | "week" | "none";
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

const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
const DUES: DueFilter[] = ["overdue", "today", "week", "none"];

export function parseFilters(sp: URLSearchParams | { get(k: string): string | null }): TaskFilters {
  const list = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const due = sp.get("due") as DueFilter | null;
  return {
    q: sp.get("q") ?? "",
    status: list("status").filter((s): s is TaskStatus => (STATUSES as string[]).includes(s)),
    priority: list("priority").filter((s): s is Priority => (PRIORITIES as string[]).includes(s)),
    assignee: sp.get("assignee") ?? "",
    labels: list("labels"),
    project: sp.get("project") ?? "",
    due: due && DUES.includes(due) ? due : "",
  };
}

/** Writes filter params into a copy of `base` (other params are preserved). */
export function serializeFilters(f: TaskFilters, base?: URLSearchParams): URLSearchParams {
  const sp = new URLSearchParams(base?.toString() ?? "");
  for (const k of ["q", "status", "priority", "assignee", "labels", "project", "due"]) sp.delete(k);
  if (f.q) sp.set("q", f.q);
  if (f.status.length) sp.set("status", f.status.join(","));
  if (f.priority.length) sp.set("priority", f.priority.join(","));
  if (f.assignee) sp.set("assignee", f.assignee);
  if (f.labels.length) sp.set("labels", f.labels.join(","));
  if (f.project) sp.set("project", f.project);
  if (f.due) sp.set("due", f.due);
  return sp;
}

export function hasActiveFilters(f: TaskFilters): boolean {
  return !!(f.q || f.status.length || f.priority.length || f.assignee || f.labels.length || f.project || f.due);
}

export function taskCode(data: Pick<AppData, "projects">, t: Task): string {
  const p = data.projects.find((x) => x.id === t.projectId);
  return `${p?.key ?? "???"}-${t.number}`;
}

export interface FilterCtx { data: Pick<AppData, "projects">; today: ISODate; weekStartsOn: 0 | 1 }

export function filterTasks(tasks: Task[], f: TaskFilters, ctx: FilterCtx): Task[] {
  const q = f.q.trim().toLowerCase();
  const wkStart = startOfWeek(ctx.today, ctx.weekStartsOn);
  const wkEnd = endOfWeek(ctx.today, ctx.weekStartsOn);
  return tasks.filter((t) => {
    if (q && !t.title.toLowerCase().includes(q) && !taskCode(ctx.data, t).toLowerCase().includes(q)) return false;
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee === "none" ? t.assigneeId !== null : f.assignee && t.assigneeId !== f.assignee) return false;
    if (f.labels.length && !f.labels.some((l) => t.labelIds.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    if (f.due) {
      const d = t.dueDate;
      if (f.due === "none") return d === null;
      if (!d) return false;
      if (f.due === "overdue") return d < ctx.today && t.status !== "done";
      if (f.due === "today") return d === ctx.today;
      if (f.due === "week") return d >= wkStart && d <= wkEnd;
    }
    return true;
  });
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due" | "labels";
export interface Sort { key: SortKey; dir: "asc" | "desc" }

export function sortTasks(tasks: Task[], sort: Sort, data: Pick<AppData, "projects" | "users" | "labels">): Task[] {
  const dir = sort.dir === "asc" ? 1 : -1;
  const proj = (t: Task) => data.projects.find((p) => p.id === t.projectId);
  const val = (t: Task): string | number => {
    switch (sort.key) {
      case "code": return (proj(t)?.key ?? "") + String(t.number).padStart(6, "0");
      case "title": return t.title.toLowerCase();
      case "project": return (proj(t)?.name ?? "").toLowerCase();
      case "status": return STATUSES.indexOf(t.status);
      case "priority": return PRIORITIES.indexOf(t.priority);
      case "assignee": return (data.users.find((u) => u.id === t.assigneeId)?.name ?? "").toLowerCase();
      case "due": return t.dueDate ?? "";
      case "labels": return t.labelIds.map((id) => data.labels.find((l) => l.id === id)?.name ?? "").sort().join(",").toLowerCase();
    }
  };
  return [...tasks].sort((a, b) => {
    const va = val(a);
    const vb = val(b);
    // empty values always last for due/assignee
    if (sort.key === "due" || sort.key === "assignee") {
      if (va === "" && vb !== "") return 1;
      if (vb === "" && va !== "") return -1;
    }
    const c = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
    return c * dir || a.id.localeCompare(b.id);
  });
}

export function paginate<T>(items: T[], page: number, size = 20): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { items: items.slice((p - 1) * size, p * size), page: p, pages };
}

export { addDays };
