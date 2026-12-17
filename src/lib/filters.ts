import { addDays, endOfWeek, startOfWeek, toISODate } from "./dates";
import type { ID, ISODate, Priority, Project, Task, TaskStatus, User } from "./types";

export type TaskFilters = {
  q: string;
  status: TaskStatus[];
  priority: Priority[];
  /** "" | userId | "unassigned" */
  assignee: string;
  label: ID[];
  project: ID | "";
  due: "" | "overdue" | "today" | "week" | "none";
  /** "7d": done tasks whose completedAt local date is within today-6..today. */
  completed: "" | "7d";
};

export const emptyFilters: TaskFilters = { q: "", status: [], priority: [], assignee: "", label: [], project: "", due: "", completed: "" };

const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const PRIORITY_ORDER: Priority[] = ["low", "medium", "high", "urgent"];
const DUES = ["overdue", "today", "week", "none"] as const;

const list = (v: string | null): string[] => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

export function parseFilters(params: URLSearchParams | string): TaskFilters {
  const sp = typeof params === "string" ? new URLSearchParams(params) : params;
  const due = sp.get("due") ?? "";
  return {
    q: sp.get("q") ?? "",
    status: list(sp.get("status")).filter((s): s is TaskStatus => (STATUS_ORDER as string[]).includes(s)),
    priority: list(sp.get("priority")).filter((s): s is Priority => (PRIORITY_ORDER as string[]).includes(s)),
    assignee: sp.get("assignee") ?? "",
    label: list(sp.get("label")),
    project: sp.get("project") ?? "",
    completed: sp.get("completed") === "7d" ? "7d" : "",
    due: (DUES as readonly string[]).includes(due) ? (due as TaskFilters["due"]) : "",
  };
}

/** No leading "?"; empty fields omitted; lists comma-joined (commas/values left readable). */
export function serializeFilters(f: TaskFilters): string {
  const enc = (s: string) => encodeURIComponent(s);
  const parts: string[] = [];
  if (f.status.length) parts.push(`status=${f.status.map(enc).join(",")}`);
  if (f.priority.length) parts.push(`priority=${f.priority.map(enc).join(",")}`);
  if (f.assignee) parts.push(`assignee=${enc(f.assignee)}`);
  if (f.label.length) parts.push(`label=${f.label.map(enc).join(",")}`);
  if (f.project) parts.push(`project=${enc(f.project)}`);
  if (f.due) parts.push(`due=${f.due}`);
  if (f.completed) parts.push(`completed=${f.completed}`);
  if (f.q) parts.push(`q=${enc(f.q)}`);
  return parts.join("&");
}

export function hasActiveFilters(f: TaskFilters): boolean {
  return !!(f.q || f.status.length || f.priority.length || f.assignee || f.label.length || f.project || f.due || f.completed);
}

export function taskCode(task: Task, projects: Project[]): string {
  const p = projects.find((x) => x.id === task.projectId);
  return `${p?.key ?? "???"}-${task.number}`;
}

export function filterTasks(
  tasks: Task[],
  f: TaskFilters,
  env: { projects: Project[]; today: ISODate; weekStartsOn: 0 | 1 },
): Task[] {
  const q = f.q.trim().toLowerCase();
  const wk: [ISODate, ISODate] = [startOfWeek(env.today, env.weekStartsOn), endOfWeek(env.today, env.weekStartsOn)];
  const done7From = addDays(env.today, -6);
  return tasks.filter((t) => {
    if (q && !t.title.toLowerCase().includes(q) && !taskCode(t, env.projects).toLowerCase().includes(q)) return false;
    if (f.status.length && !f.status.includes(t.status)) return false;
    if (f.priority.length && !f.priority.includes(t.priority)) return false;
    if (f.assignee === "unassigned") {
      if (t.assigneeId) return false;
    } else if (f.assignee && t.assigneeId !== f.assignee) return false;
    if (f.label.length && !t.labelIds.some((l) => f.label.includes(l))) return false;
    if (f.project && t.projectId !== f.project) return false;
    if (f.completed === "7d") {
      if (t.status !== "done" || !t.completedAt) return false;
      const c = toISODate(new Date(t.completedAt));
      if (c < done7From || c > env.today) return false;
    }
    switch (f.due) {
      case "overdue":
        if (!t.dueDate || t.status === "done" || t.dueDate >= env.today) return false;
        break;
      case "today":
        if (t.dueDate !== env.today) return false;
        break;
      case "week":
        if (!t.dueDate || t.dueDate < wk[0] || t.dueDate > wk[1]) return false;
        break;
      case "none":
        if (t.dueDate !== null) return false;
        break;
    }
    return true;
  });
}

export type SortKey = "code" | "title" | "project" | "status" | "priority" | "assignee" | "due";

const cmpStr = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });

export function sortTasks(
  tasks: Task[],
  key: SortKey,
  dir: "asc" | "desc",
  env: { projects: Project[]; users: User[] },
): Task[] {
  const sign = dir === "asc" ? 1 : -1;
  const proj = (t: Task) => env.projects.find((p) => p.id === t.projectId);
  const assignee = (t: Task) => (t.assigneeId ? env.users.find((u) => u.id === t.assigneeId)?.name ?? null : null);
  /** Ascending comparison for the non-nullable keys (due/assignee use `nullable` below). */
  const cmp = (a: Task, b: Task): number => {
    switch (key) {
      case "code":
        return cmpStr(proj(a)?.key ?? "", proj(b)?.key ?? "") || a.number - b.number;
      case "title":
        return cmpStr(a.title, b.title);
      case "project":
        return cmpStr(proj(a)?.name ?? "", proj(b)?.name ?? "");
      case "status":
        return STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
      case "priority":
        return PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority);
      default:
        return 0;
    }
  };
  const nullable = (a: string | null, b: string | null): number => {
    // null sorts last in asc, first in desc (i.e. a plain reversal of asc).
    if (a === b) return 0;
    if (a === null) return 1 * sign;
    if (b === null) return -1 * sign;
    return cmpStr(a, b) * sign;
  };
  return tasks
    .map((t, i) => ({ t, i }))
    .sort((x, y) => {
      let r: number;
      if (key === "due") r = nullable(x.t.dueDate, y.t.dueDate);
      else if (key === "assignee") r = nullable(assignee(x.t), assignee(y.t));
      else r = cmp(x.t, y.t) * sign;
      return r || x.i - y.i;
    })
    .map((x) => x.t);
}

export function paginate<T>(items: T[], page: number, size: number): { items: T[]; page: number; pageCount: number } {
  size = Math.max(1, Math.floor(size) || 1);
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return { items: items.slice((p - 1) * size, p * size), page: p, pageCount };
}
