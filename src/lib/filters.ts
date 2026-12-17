import { addDays, formatDate, weekRange } from "./dates";
import { taskCode } from "./selectors";
import type { AppData, ID, ISODate, Priority, Task, TaskStatus } from "./types";

export interface TaskFilters {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  assignee: string | null; // user id or "none"
  labels: ID[];
  project: ID | null;
  due: "" | "overdue" | "today" | "week" | "none";
  /** Completed within the last N days (inclusive of today), independent of due date. */
  completed?: "7d";
}
export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due" | "labels";

const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
const DUES = ["overdue", "today", "week", "none"] as const;
const list = (s: string | null) => (s ? s.split(",").filter(Boolean) : []);

export function parseFilters(sp: URLSearchParams): TaskFilters {
  const due = sp.get("due");
  return {
    q: sp.get("q") ?? "",
    status: list(sp.get("status")).filter((x): x is TaskStatus => (STATUSES as string[]).includes(x)),
    priority: list(sp.get("priority")).filter((x): x is Priority => (PRIORITIES as string[]).includes(x)),
    assignee: sp.get("assignee") || null,
    labels: list(sp.get("labels")),
    project: sp.get("project") || null,
    completed: sp.get("completed") === "7d" ? "7d" : undefined,
    due: (DUES as readonly string[]).includes(due ?? "") ? (due as TaskFilters["due"]) : "",
  };
}

export function serializeFilters(f: TaskFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.status.length) sp.set("status", f.status.join(","));
  if (f.priority.length) sp.set("priority", f.priority.join(","));
  if (f.assignee) sp.set("assignee", f.assignee);
  if (f.labels.length) sp.set("labels", f.labels.join(","));
  if (f.project) sp.set("project", f.project);
  if (f.due) sp.set("due", f.due);
  if (f.completed) sp.set("completed", f.completed);
  return sp;
}

export function filterTasks(d: AppData, tasks: Task[], f: TaskFilters, today: ISODate, ws: 0 | 1): Task[] {
  const q = f.q.trim().toLowerCase();
  const [w0, w1] = weekRange(today, ws);
  return tasks.filter((t) => {
    if (q && !`${taskCode(d, t)} ${t.title}`.toLowerCase().includes(q)) return false;
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee && (f.assignee === "none" ? t.assigneeId !== null : t.assigneeId !== f.assignee)) return false;
    if (f.labels.length && !f.labels.some((l) => t.labelIds.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    if (f.completed && !(t.completedAt && formatDate(t.completedAt, "yyyy-MM-dd") >= addDays(today, -6) && formatDate(t.completedAt, "yyyy-MM-dd") <= today)) return false;
    const due = t.dueDate;
    if (f.due === "none") return due === null;
    if (f.due === "overdue") return t.status !== "done" && due !== null && due < today;
    if (f.due === "today") return due === today;
    if (f.due === "week") return due !== null && due >= w0 && due <= w1;
    return true;
  });
}

export function sortTasks(d: AppData, tasks: Task[], key: SortKey, dir: "asc" | "desc"): Task[] {
  const val = (t: Task): string | number => {
    switch (key) {
      case "code": return taskCode(d, t);
      case "title": return t.title.toLowerCase();
      case "project": return d.projects.find((p) => p.id === t.projectId)?.name.toLowerCase() ?? "";
      case "status": return STATUSES.indexOf(t.status);
      case "priority": return PRIORITIES.indexOf(t.priority);
      case "assignee": return d.users.find((u) => u.id === t.assigneeId)?.name.toLowerCase() ?? "\uffff";
      case "due": return t.dueDate ?? "\uffff";
      case "labels": return t.labelIds.length;
    }
  };
  const s = dir === "asc" ? 1 : -1;
  return [...tasks].sort((a, b) => {
    const x = val(a), y = val(b);
    const c = typeof x === "number" ? x - (y as number) : key === "code" ? (x as string).localeCompare(y as string, undefined, { numeric: true }) : (x as string).localeCompare(y as string);
    return c * s;
  });
}

export function paginate<T>(items: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { items: items.slice((p - 1) * size, p * size), page: p, pages, total: items.length };
}
