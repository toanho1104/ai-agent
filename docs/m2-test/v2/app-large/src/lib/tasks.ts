import type { AppData, DateFormat, ISODate, Priority, Project, ProjectStatus, Recurrence, Task, TaskStatus } from "./types";

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
export const RECURRENCES: Recurrence[] = ["none", "daily", "weekly", "monthly"];
export const RECURRENCE_LABEL: Record<Recurrence, string> = { none: "Does not repeat", daily: "Daily", weekly: "Weekly", monthly: "Monthly" };
export const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-24" → "Dec 24, 2026"; null → "—". Pure calendar logic, no time zone involved. */
export function formatDueDate(date: ISODate | null): string {
  if (!date) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return "—";
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return "—";
  return `${month} ${Number(m[3])}, ${m[1]}`;
}

export const DATE_FORMATS: readonly DateFormat[] = ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"];

function applyDateFormat(y: string, m: string, d: string, format: DateFormat): string {
  if (format === "MM/dd/yyyy") return `${m}/${d}/${y}`;
  if (format === "yyyy-MM-dd") return `${y}-${m}-${d}`;
  return `${d}/${m}/${y}`;
}

/** Calendar day "2026-12-24" in the chosen format; null/invalid → "—". Unknown format falls back to dd/MM/yyyy. */
export function formatDateWith(date: ISODate | null, format: DateFormat): string {
  const m = date ? /^(\d{4})-(\d{2})-(\d{2})/.exec(date) : null;
  if (!m) return "—";
  return applyDateFormat(m[1], m[2], m[3], format);
}

/** Timestamp → its day in the user's local time zone, in the chosen format. */
export function formatTimestampWith(ts: string, format: DateFormat): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  const p = (n: number) => String(n).padStart(2, "0");
  return applyDateFormat(String(d.getFullYear()), p(d.getMonth() + 1), p(d.getDate()), format);
}

export function taskCode(task: Task, project: Project | undefined): string {
  return `${project?.key ?? "???"}-${task.number}`;
}

export function isOverdue(task: Task, today: ISODate): boolean {
  return task.status !== "done" && task.dueDate !== null && task.dueDate < today;
}

export function openTaskCount(tasks: Task[], projectId: string): number {
  return tasks.filter((t) => t.projectId === projectId && t.status !== "done").length;
}

/** Sort by project (name, then key) then task number. */
export function sortTasks(tasks: Task[], projects: Project[]): Task[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  return [...tasks].sort((a, b) => {
    const pa = byId.get(a.projectId);
    const pb = byId.get(b.projectId);
    const c = (pa?.name ?? "").localeCompare(pb?.name ?? "") || (pa?.key ?? "").localeCompare(pb?.key ?? "");
    return c || a.number - b.number;
  });
}

export function filterTasks(tasks: Task[], projects: Project[], query: string, status: TaskStatus | "all"): Task[] {
  const q = query.trim().toLowerCase();
  const byId = new Map(projects.map((p) => [p.id, p]));
  return tasks.filter((t) => {
    if (status !== "all" && t.status !== status) return false;
    if (!q) return true;
    return t.title.toLowerCase().includes(q) || taskCode(t, byId.get(t.projectId)).toLowerCase().includes(q);
  });
}

export function nextTaskNumber(tasks: Task[], projectId: string): number {
  return tasks.reduce((max, t) => (t.projectId === projectId ? Math.max(max, t.number) : max), 0) + 1;
}

export interface NewTaskInput {
  projectId: string;
  title: string;
  assigneeId: string | null;
  priority: Priority;
  dueDate: ISODate | null;
}

export function validateTitle(title: string): string | null {
  const t = title.trim();
  if (!t) return "Title is required";
  if (t.length > 120) return "Title must be at most 120 characters";
  return null;
}

export function isProjectArchived(data: AppData, projectId: string): boolean {
  return data.projects.find((p) => p.id === projectId)?.status === "archived";
}

/** True when the task's project is archived (the task is then read-only). */
export function isTaskReadOnly(data: AppData, task: Task): boolean {
  return isProjectArchived(data, task.projectId);
}

const pad = (n: number) => String(n).padStart(2, "0");
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m is 1-based

/** Advance a calendar day by one recurrence period. Monthly clamps to the month's last day. "none" returns the input. */
export function advanceDate(date: ISODate, recurrence: Recurrence): ISODate {
  if (recurrence === "none") return date;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return date;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (recurrence === "monthly") {
    const ny = mo === 12 ? y + 1 : y;
    const nm = mo === 12 ? 1 : mo + 1;
    return `${String(ny).padStart(4, "0")}-${pad(nm)}-${pad(Math.min(d, daysInMonth(ny, nm)))}`;
  }
  const t = new Date(Date.UTC(y, mo - 1, d + (recurrence === "daily" ? 1 : 7)));
  return `${String(t.getUTCFullYear()).padStart(4, "0")}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Next occurrence of a recurring task (not yet in any list). Base date is the old due date, or today if none. */
export function nextOccurrence(data: AppData, task: Task, now: Date, id: string): Task {
  const ts = now.toISOString();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const order = data.tasks.reduce((m, t) => (t.projectId === task.projectId && t.status === "todo" ? Math.max(m, t.order + 1) : m), 0);
  return {
    ...task,
    id,
    number: nextTaskNumber(data.tasks, task.projectId),
    status: "todo",
    dueDate: advanceDate(task.dueDate ?? today, task.recurrence),
    labelIds: [...task.labelIds],
    subtasks: task.subtasks.map((s, i) => ({ ...s, id: `${id}-s${i}`, done: false })),
    timeEntries: [],
    order,
    createdAt: ts,
    updatedAt: ts,
    completedAt: null,
  };
}

export function createTask(data: AppData, input: NewTaskInput, now: Date, id: string): AppData {
  if (isProjectArchived(data, input.projectId)) return data;
  const ts = now.toISOString();
  const project = data.projects.find((p) => p.id === input.projectId);
  const number = nextTaskNumber(data.tasks, input.projectId);
  const order = data.tasks.reduce((m, t) => (t.projectId === input.projectId && t.status === "todo" ? Math.max(m, t.order + 1) : m), 0);
  const task: Task = {
    id,
    projectId: input.projectId,
    number,
    title: input.title.trim(),
    description: "",
    status: "todo",
    priority: input.priority,
    assigneeId: input.assigneeId,
    labelIds: [],
    dueDate: input.dueDate,
    estimateHours: null,
    subtasks: [],
    timeEntries: [],
    recurrence: "none",
    order,
    createdAt: ts,
    updatedAt: ts,
    completedAt: null,
  };
  const actor = data.users.find((u) => u.id === data.settings.currentUserId);
  return {
    ...data,
    tasks: [...data.tasks, task],
    activity: [
      ...data.activity,
      { id: `a-${id}`, type: "task.created", actorId: data.settings.currentUserId, projectId: input.projectId, taskId: id, message: `${actor?.name ?? "Someone"} created ${project?.key ?? ""}-${number}`, at: ts },
    ],
  };
}

/**
 * Change a task's status: entering done stamps completedAt, leaving done clears it.
 * Entering done on a recurring task also creates its next occurrence. No-op for archived projects.
 */
export function setTaskStatus(data: AppData, taskId: string, status: TaskStatus, now: Date, newId: string = `t-${crypto.randomUUID()}`): AppData {
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task || task.status === status || isTaskReadOnly(data, task)) return data;
  const ts = now.toISOString();
  const tasks = data.tasks.map((t) => (t.id !== taskId ? t : { ...t, status, updatedAt: ts, completedAt: status === "done" ? ts : null }));
  if (status !== "done" || task.recurrence === "none") return { ...data, tasks };
  const next = nextOccurrence(data, task, now, newId);
  const project = data.projects.find((p) => p.id === task.projectId);
  const actor = data.users.find((u) => u.id === data.settings.currentUserId);
  return {
    ...data,
    tasks: [...tasks, next],
    activity: [
      ...data.activity,
      { id: `a-${newId}`, type: "task.created", actorId: data.settings.currentUserId, projectId: task.projectId, taskId: newId, message: `${actor?.name ?? "Someone"} created ${project?.key ?? ""}-${next.number} (recurring)`, at: ts },
    ],
  };
}

export function setTaskRecurrence(data: AppData, taskId: string, recurrence: Recurrence, now: Date): AppData {
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task || task.recurrence === recurrence || isTaskReadOnly(data, task)) return data;
  return { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? { ...t, recurrence, updatedAt: now.toISOString() } : t)) };
}

export function setProjectStatus(data: AppData, projectId: string, status: ProjectStatus, now: Date): AppData {
  const project = data.projects.find((p) => p.id === projectId);
  if (!project || project.status === status) return data;
  const actor = data.users.find((u) => u.id === data.settings.currentUserId);
  return {
    ...data,
    projects: data.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
    activity: [
      ...data.activity,
      { id: `a-p-${projectId}-${data.activity.length}`, type: "project.archived", actorId: data.settings.currentUserId, projectId, taskId: null, message: `${actor?.name ?? "Someone"} ${status === "archived" ? "archived" : "unarchived"} ${project.name}`, at: now.toISOString() },
    ],
  };
}
