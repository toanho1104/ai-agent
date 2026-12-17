import type { Activity, ActivityType, AppData, Comment, ID, Label, Notification, Project, Role, Settings, Subtask, Task, TaskStatus, TimeEntry, User } from "./types";
import { buildRecurringCopy } from "./recurrence";
import { findMentions } from "./markdown";
import { taskCode } from "./filters";

export interface Ctx {
  /** ISO timestamp for "now" */
  now: string;
  /** local calendar day */
  today: string;
  actorId: ID;
  id: (prefix: string) => ID;
}

let counter = 0;
export function makeId(prefix: string): ID {
  counter += 1;
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}${counter}`;
}

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };

const actorName = (d: AppData, c: Ctx) => d.users.find((u) => u.id === c.actorId)?.name ?? "Someone";

function log(d: AppData, c: Ctx, type: ActivityType, message: string, projectId: ID | null, taskId: ID | null): AppData {
  const a: Activity = { id: c.id("a"), type, actorId: c.actorId, projectId, taskId, message: `${actorName(d, c)} ${message}`, at: c.now };
  return { ...d, activity: [...d.activity, a] };
}
function notify(d: AppData, c: Ctx, userId: ID, message: string, href: string): AppData {
  const n: Notification = { id: c.id("n"), userId, message, href, read: false, at: c.now };
  return { ...d, notifications: [...d.notifications, n] };
}

// ---------- tasks ----------
export interface TaskInput {
  projectId: ID;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Task["priority"];
  assigneeId?: ID | null;
  labelIds?: ID[];
  dueDate?: string | null;
  estimateHours?: number | null;
  recurrence?: Task["recurrence"];
}

function nextOrder(tasks: Task[], projectId: ID, status: TaskStatus, exclude?: ID): number {
  const orders = tasks.filter((t) => t.projectId === projectId && t.status === status && t.id !== exclude).map((t) => t.order);
  return orders.length ? Math.max(...orders) + 1 : 0;
}

export function createTask(d: AppData, input: TaskInput, c: Ctx): { data: AppData; task: Task } {
  const project = d.projects.find((p) => p.id === input.projectId);
  const maxNum = Math.max(0, ...d.tasks.filter((t) => t.projectId === input.projectId).map((t) => t.number));
  const number = Math.max(project?.nextTaskNumber ?? 0, maxNum + 1);
  const status = input.status ?? "todo";
  const task: Task = {
    id: c.id("t"),
    projectId: input.projectId,
    number,
    title: input.title.trim(),
    description: input.description ?? "",
    status,
    priority: input.priority ?? "medium",
    assigneeId: input.assigneeId ?? null,
    labelIds: input.labelIds ?? [],
    dueDate: input.dueDate ?? null,
    estimateHours: input.estimateHours ?? null,
    subtasks: [],
    timeEntries: [],
    recurrence: input.recurrence ?? "none",
    order: nextOrder(d.tasks, input.projectId, status),
    createdAt: c.now,
    updatedAt: c.now,
    completedAt: status === "done" ? c.now : null,
  };
  let data: AppData = {
    ...d,
    projects: d.projects.map((p) => (p.id === input.projectId ? { ...p, nextTaskNumber: number + 1 } : p)),
    tasks: [...d.tasks, task],
  };
  const code = taskCode(data, task);
  data = log(data, c, "task.created", `created ${code} ${task.title}`, task.projectId, task.id);
  if (task.assigneeId && task.assigneeId !== c.actorId) data = notify(data, c, task.assigneeId, `${actorName(d, c)} assigned you ${code}`, `/tasks/${task.id}`);
  return { data, task };
}

export type TaskPatch = Partial<Omit<Task, "id" | "number" | "createdAt">>;

export function updateTask(d: AppData, id: ID, patch: TaskPatch, c: Ctx): AppData {
  const old = d.tasks.find((t) => t.id === id);
  if (!old) return d;
  const next: Task = { ...old, ...patch, updatedAt: c.now };
  const statusChanged = patch.status !== undefined && patch.status !== old.status;
  if (statusChanged) {
    next.completedAt = next.status === "done" ? c.now : null;
    next.order = patch.order ?? nextOrder(d.tasks, old.projectId, next.status, id);
  }
  let data: AppData = { ...d, tasks: d.tasks.map((t) => (t.id === id ? next : t)) };
  const code = taskCode(data, next);
  if (statusChanged) {
    data = log(data, c, "task.status", `moved ${code} to ${STATUS_LABEL[next.status]}`, next.projectId, id);
    if (next.status === "done" && old.status !== "done") {
      const copy = buildRecurringCopy(next, c.today);
      if (copy) data = createTask(data, { ...copy }, c).data;
    }
  }
  const otherKeys = Object.keys(patch).filter((k) => !["status", "order", "subtasks", "timeEntries", "completedAt"].includes(k));
  if (otherKeys.length) data = log(data, c, "task.updated", `updated ${code} (${otherKeys.join(", ")})`, next.projectId, id);
  if (patch.assigneeId && patch.assigneeId !== old.assigneeId && patch.assigneeId !== c.actorId) {
    data = notify(data, c, patch.assigneeId, `${actorName(d, c)} assigned you ${code}`, `/tasks/${id}`);
  }
  return data;
}

export interface DeletedTask { task: Task; comments: Comment[] }

export function deleteTask(d: AppData, id: ID, c: Ctx): { data: AppData; removed: DeletedTask | null } {
  const task = d.tasks.find((t) => t.id === id);
  if (!task) return { data: d, removed: null };
  const code = taskCode(d, task);
  let data: AppData = {
    ...d,
    tasks: d.tasks.filter((t) => t.id !== id),
    comments: d.comments.filter((x) => x.taskId !== id),
    timers: (d.timers ?? []).filter((t) => t.taskId !== id),
  };
  data = log(data, c, "task.deleted", `deleted ${code} ${task.title}`, task.projectId, null);
  return { data, removed: { task, comments: d.comments.filter((x) => x.taskId === id) } };
}
export function restoreTask(d: AppData, r: DeletedTask): AppData {
  if (d.tasks.some((t) => t.id === r.task.id)) return d;
  return { ...d, tasks: [...d.tasks, r.task], comments: [...d.comments, ...r.comments] };
}
export function deleteTasks(d: AppData, ids: ID[], c: Ctx): { data: AppData; removed: DeletedTask[] } {
  let data = d;
  const removed: DeletedTask[] = [];
  for (const id of ids) {
    const r = deleteTask(data, id, c);
    data = r.data;
    if (r.removed) removed.push(r.removed);
  }
  return { data, removed };
}

/** Move to a status column at a given index (drag and drop / keyboard). Reassigns `order` of the column. */
export function moveTask(d: AppData, id: ID, status: TaskStatus, index: number, c: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return d;
  let data = t.status !== status ? updateTask(d, id, { status, order: 1e9 }, c) : d;
  const column = data.tasks.filter((x) => x.projectId === t.projectId && x.status === status && x.id !== id).sort((a, b) => a.order - b.order);
  const moving = data.tasks.find((x) => x.id === id)!;
  column.splice(Math.max(0, Math.min(index, column.length)), 0, moving);
  const orders = new Map(column.map((x, i) => [x.id, i]));
  data = { ...data, tasks: data.tasks.map((x) => (orders.has(x.id) ? { ...x, order: orders.get(x.id)! } : x)) };
  return data;
}

// ---------- subtasks ----------
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [it] = copy.splice(from, 1);
  copy.splice(to, 0, it!);
  return copy;
}
export const newSubtask = (title: string, c: Ctx): Subtask => ({ id: c.id("s"), title: title.trim(), done: false });

// ---------- comments ----------
export function addComment(d: AppData, taskId: ID, body: string, c: Ctx): { data: AppData; comment: Comment | null } {
  const task = d.tasks.find((t) => t.id === taskId);
  const text = body.trim();
  if (!task || !text) return { data: d, comment: null };
  const comment: Comment = { id: c.id("c"), taskId, authorId: c.actorId, body: text, createdAt: c.now };
  let data: AppData = { ...d, comments: [...d.comments, comment] };
  const code = taskCode(d, task);
  data = log(data, c, "comment.created", `commented on ${code}`, task.projectId, taskId);
  for (const u of findMentions(text, d.users)) {
    if (u.id !== c.actorId) data = notify(data, c, u.id, `${actorName(d, c)} mentioned you on ${code}`, `/tasks/${taskId}`);
  }
  return { data, comment };
}
export function deleteComment(d: AppData, id: ID): { data: AppData; removed: Comment | null } {
  const removed = d.comments.find((x) => x.id === id) ?? null;
  return { data: { ...d, comments: d.comments.filter((x) => x.id !== id) }, removed };
}
export function restoreComment(d: AppData, cm: Comment): AppData {
  return d.comments.some((x) => x.id === cm.id) ? d : { ...d, comments: [...d.comments, cm] };
}

// ---------- projects ----------
export interface ProjectInput { name: string; key: string; description: string; color: string; memberIds: ID[] }
export function createProject(d: AppData, input: ProjectInput, c: Ctx): { data: AppData; project: Project } {
  const project: Project = { id: c.id("p"), ...input, name: input.name.trim(), status: "active", createdAt: c.now, nextTaskNumber: 1 };
  const data = log({ ...d, projects: [...d.projects, project] }, c, "project.created", `created project ${project.name}`, project.id, null);
  return { data, project };
}
export function updateProject(d: AppData, id: ID, patch: Partial<ProjectInput>, c: Ctx): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const data = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
  return log(data, c, "project.updated", `updated project ${p.name}`, id, null);
}
export function setProjectArchived(d: AppData, id: ID, archived: boolean, c: Ctx): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const data = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, status: archived ? ("archived" as const) : ("active" as const) } : x)) };
  return log(data, c, "project.archived", `${archived ? "archived" : "unarchived"} project ${p.name}`, id, null);
}

// ---------- team ----------
export function addMember(d: AppData, input: { name: string; email: string; role: Role }, c: Ctx): { data: AppData; user: User } {
  const used = d.users.length;
  const colors = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#8b5cf6", "#64748b"];
  const user: User = { id: c.id("u"), name: input.name.trim(), email: input.email.trim(), role: input.role, color: colors[used % colors.length]! };
  return { data: log({ ...d, users: [...d.users, user] }, c, "member.added", `added ${user.name} to the team`, null, null), user };
}
export function setRole(d: AppData, userId: ID, role: Role): { data: AppData; error?: string } {
  const u = d.users.find((x) => x.id === userId);
  if (!u) return { data: d };
  if (u.role === "owner" && role !== "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return { data: d, error: "There must always be one owner." };
  return { data: { ...d, users: d.users.map((x) => (x.id === userId ? { ...x, role } : x)) } };
}
export function removeMember(d: AppData, userId: ID, c: Ctx): { data: AppData; error?: string } {
  const u = d.users.find((x) => x.id === userId);
  if (!u) return { data: d };
  if (userId === c.actorId) return { data: d, error: "You can't remove yourself." };
  if (u.role === "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return { data: d, error: "There must always be one owner." };
  const data: AppData = {
    ...d,
    users: d.users.filter((x) => x.id !== userId),
    projects: d.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== userId) })),
    tasks: d.tasks.map((t) => (t.assigneeId === userId ? { ...t, assigneeId: null } : t)),
    notifications: d.notifications.filter((n) => n.userId !== userId),
    timers: (d.timers ?? []).filter((t) => t.userId !== userId),
  };
  return { data: log(data, c, "member.removed", `removed ${u.name} from the team`, null, null) };
}

// ---------- labels ----------
export const labelUsage = (d: AppData, id: ID) => d.tasks.filter((t) => t.labelIds.includes(id)).length;
export function createLabel(d: AppData, name: string, color: string, c: Ctx): AppData {
  const l: Label = { id: c.id("l"), name: name.trim(), color };
  return log({ ...d, labels: [...d.labels, l] }, c, "label.changed", `created label ${l.name}`, null, null);
}
export function updateLabel(d: AppData, id: ID, patch: Partial<Pick<Label, "name" | "color">>, c: Ctx): AppData {
  return log({ ...d, labels: d.labels.map((l) => (l.id === id ? { ...l, ...patch, name: patch.name?.trim() ?? l.name } : l)) }, c, "label.changed", `updated a label`, null, null);
}
export function deleteLabel(d: AppData, id: ID, c: Ctx): AppData {
  const l = d.labels.find((x) => x.id === id);
  const data = { ...d, labels: d.labels.filter((x) => x.id !== id), tasks: d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id) } : t)) };
  return log(data, c, "label.changed", `deleted label ${l?.name ?? ""}`, null, null);
}

// ---------- time ----------
export function runningTimer(d: AppData, userId: ID) {
  return (d.timers ?? []).find((t) => t.userId === userId) ?? null;
}
export function addTimeEntry(d: AppData, taskId: ID, entry: Omit<TimeEntry, "id">, c: Ctx): AppData {
  return { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, timeEntries: [...t.timeEntries, { ...entry, id: c.id("e") }], updatedAt: c.now } : t)) };
}
export function stopTimer(d: AppData, userId: ID, c: Ctx): AppData {
  const tm = runningTimer(d, userId);
  if (!tm) return d;
  const minutes = Math.max(1, Math.round((new Date(c.now).getTime() - new Date(tm.startedAt).getTime()) / 60000));
  const data = addTimeEntry(d, tm.taskId, { userId, startedAt: tm.startedAt, minutes }, c);
  return { ...data, timers: (d.timers ?? []).filter((t) => t.userId !== userId) };
}
export function startTimer(d: AppData, userId: ID, taskId: ID, c: Ctx): AppData {
  const data = stopTimer(d, userId, c);
  return { ...data, timers: [...(data.timers ?? []), { userId, taskId, startedAt: c.now }] };
}

// ---------- notifications / settings ----------
export function markRead(d: AppData, id: ID): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) };
}
export function markAllRead(d: AppData, userId: ID): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) };
}
export function updateSettings(d: AppData, patch: Partial<Settings>): AppData {
  return { ...d, settings: { ...d.settings, ...patch } };
}
export function updateUser(d: AppData, id: ID, patch: Partial<Pick<User, "name" | "color">>): AppData {
  return { ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) };
}
