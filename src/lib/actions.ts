/** Pure state transitions over AppData. Each takes the current data and returns new data. */
import { nextDueDate, toISODate } from "./dates";
import { newId } from "./id";
import { findMentions } from "./markdown";
import { STATUS_LABEL } from "./labels";
import { LABEL_COLORS } from "./types";
import type { Activity, ActivityType, AppData, Comment, ID, Label, Priority, Project, Recurrence, Role, Settings, Subtask, Task, TaskStatus, User } from "./types";

type Ctx = { now: Date };
const iso = (c: Ctx) => c.now.toISOString();
const actorOf = (d: AppData) => d.users.find((u) => u.id === d.settings.currentUserId) ?? d.users[0]!;
export const code = (d: AppData, t: Task) => `${d.projects.find((p) => p.id === t.projectId)?.key ?? "?"}-${t.number}`;

function log(d: AppData, c: Ctx, type: ActivityType, message: string, projectId: ID | null, taskId: ID | null): AppData {
  const a: Activity = { id: newId("a"), type, actorId: actorOf(d).id, projectId, taskId, message: `${actorOf(d).name} ${message}`, at: iso(c) };
  return { ...d, activity: [a, ...d.activity] };
}
function notify(d: AppData, c: Ctx, userId: ID, message: string, href: string): AppData {
  return { ...d, notifications: [{ id: newId("n"), userId, message, href, read: false, at: iso(c) }, ...d.notifications] };
}

// ---------- tasks ----------
export interface TaskInput {
  projectId: ID; title: string; description?: string; status?: TaskStatus; priority?: Priority; assigneeId?: ID | null;
  labelIds?: ID[]; dueDate?: string | null; estimateHours?: number | null; recurrence?: Recurrence;
}

export function validateTask(d: AppData, i: Partial<TaskInput>): Record<string, string> {
  const e: Record<string, string> = {};
  const title = (i.title ?? "").trim();
  if (!title) e.title = "Title is required.";
  else if (title.length > 120) e.title = "Title must be 120 characters or fewer.";
  const project = d.projects.find((p) => p.id === i.projectId);
  if (!i.projectId || !project) e.projectId = "Project is required.";
  if (i.assigneeId && project && !project.memberIds.includes(i.assigneeId)) e.assigneeId = "Assignee must be a member of the project.";
  const h = i.estimateHours;
  if (h != null && (!Number.isFinite(h) || h < 0.5 || h > 100 || Math.round(h * 2) !== h * 2)) e.estimateHours = "Estimate must be 0.5–100 hours, in steps of 0.5.";
  return e;
}

const columnTasks = (d: AppData, projectId: ID, status: TaskStatus, skip?: ID) =>
  d.tasks.filter((t) => t.projectId === projectId && t.status === status && t.id !== skip).sort((a, b) => a.order - b.order);

function notifyAssign(d: AppData, c: Ctx, t: Task): AppData {
  return t.assigneeId && t.assigneeId !== actorOf(d).id ? notify(d, c, t.assigneeId, `You were assigned ${code(d, t)}`, `/tasks/${t.id}`) : d;
}

export function createTask(d: AppData, i: TaskInput, c: Ctx): { data: AppData; task: Task } {
  const number = Math.max(0, ...d.tasks.filter((t) => t.projectId === i.projectId).map((t) => t.number)) + 1;
  const status = i.status ?? "todo";
  const t: Task = {
    id: newId("t"), projectId: i.projectId, number, title: i.title.trim(), description: i.description ?? "", status,
    priority: i.priority ?? "medium", assigneeId: i.assigneeId ?? null, labelIds: i.labelIds ?? [], dueDate: i.dueDate || null,
    estimateHours: i.estimateHours ?? null, subtasks: [], timeEntries: [], recurrence: i.recurrence ?? "none",
    order: columnTasks(d, i.projectId, status).length, createdAt: iso(c), updatedAt: iso(c), completedAt: status === "done" ? iso(c) : null,
  };
  let data: AppData = { ...d, tasks: [...d.tasks, t] };
  data = log(data, c, "task.created", `created ${code(d, t)} ${t.title}`, t.projectId, t.id);
  return { data: notifyAssign(data, c, t), task: t };
}

/** Copy of a finished recurring task: todo, next due date, unchecked subtasks, no time. */
function recurringCopy(d: AppData, t: Task, c: Ctx): Task {
  return {
    ...t, id: newId("t"), number: Math.max(...d.tasks.filter((x) => x.projectId === t.projectId).map((x) => x.number)) + 1,
    status: "todo", dueDate: nextDueDate(t.dueDate, t.recurrence, toISODate(c.now)),
    subtasks: t.subtasks.map((s) => ({ ...s, id: newId("s"), done: false })), timeEntries: [],
    order: columnTasks(d, t.projectId, "todo").length, createdAt: iso(c), updatedAt: iso(c), completedAt: null,
  };
}

export function updateTask(d: AppData, id: ID, patch: Partial<Omit<Task, "id">>, c: Ctx): AppData {
  const old = d.tasks.find((t) => t.id === id);
  if (!old) return d;
  const next: Task = { ...old, ...patch, updatedAt: iso(c) };
  const statusChanged = patch.status !== undefined && patch.status !== old.status;
  if (statusChanged) {
    next.completedAt = next.status === "done" ? iso(c) : null;
    next.order = columnTasks(d, old.projectId, next.status, id).length;
  }
  let data: AppData = { ...d, tasks: d.tasks.map((t) => (t.id === id ? next : t)) };
  const k = code(d, old);
  data = statusChanged
    ? log(data, c, "task.status", `moved ${k} to ${STATUS_LABEL[next.status]}`, old.projectId, id)
    : log(data, c, "task.updated", `updated ${k}`, old.projectId, id);
  if (patch.assigneeId !== undefined && patch.assigneeId !== old.assigneeId) data = notifyAssign(data, c, next);
  if (statusChanged && next.status === "done" && old.status !== "done" && next.recurrence !== "none") {
    const copy = recurringCopy(data, next, c);
    data = { ...data, tasks: [...data.tasks, copy] };
    data = log(data, c, "task.created", `created ${code(data, copy)} (recurring copy of ${k})`, copy.projectId, copy.id);
  }
  return data;
}

/** Board move: set status and place at `index` within the target column. */
export function moveTask(d: AppData, id: ID, status: TaskStatus, index: number, c: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return d;
  let data = status !== t.status ? updateTask(d, id, { status }, c) : d;
  const col = columnTasks(data, t.projectId, status, id);
  const moved = data.tasks.find((x) => x.id === id)!;
  col.splice(Math.max(0, Math.min(index, col.length)), 0, moved);
  const order = new Map(col.map((x, i) => [x.id, i]));
  data = { ...data, tasks: data.tasks.map((x) => (order.has(x.id) ? { ...x, order: order.get(x.id)! } : x)) };
  return data;
}

export interface RemovedTask { task: Task; comments: Comment[] }
export function deleteTask(d: AppData, id: ID, c: Ctx): { data: AppData; removed: RemovedTask | null } {
  const task = d.tasks.find((t) => t.id === id);
  if (!task) return { data: d, removed: null };
  const comments = d.comments.filter((x) => x.taskId === id);
  let data: AppData = { ...d, tasks: d.tasks.filter((t) => t.id !== id), comments: d.comments.filter((x) => x.taskId !== id), timers: (d.timers ?? []).filter((x) => x.taskId !== id) };
  data = log(data, c, "task.deleted", `deleted ${code(d, task)} ${task.title}`, task.projectId, null);
  return { data, removed: { task, comments } };
}
export const restoreTask = (d: AppData, r: RemovedTask): AppData => ({ ...d, tasks: [...d.tasks, r.task], comments: [...d.comments, ...r.comments] });

// ---------- subtasks ----------
export const withSubtasks = (d: AppData, id: ID, fn: (s: Subtask[]) => Subtask[], c: Ctx) => {
  const t = d.tasks.find((x) => x.id === id);
  return t ? updateTask(d, id, { subtasks: fn(t.subtasks) }, c) : d;
};
export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length || from === to) return arr;
  const a = [...arr];
  a.splice(to, 0, a.splice(from, 1)[0]!);
  return a;
}

// ---------- comments ----------
export function addComment(d: AppData, taskId: ID, body: string, c: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === taskId);
  if (!t || !body.trim()) return d;
  const author = actorOf(d);
  const cm: Comment = { id: newId("c"), taskId, authorId: author.id, body: body.trim(), createdAt: iso(c) };
  let data: AppData = { ...d, comments: [...d.comments, cm] };
  data = log(data, c, "comment.created", `commented on ${code(d, t)}`, t.projectId, taskId);
  for (const u of findMentions(cm.body, d.users)) if (u.id !== author.id) data = notify(data, c, u.id, `${author.name} mentioned you on ${code(d, t)}`, `/tasks/${taskId}`);
  return data;
}
export const deleteComment = (d: AppData, id: ID): AppData => ({ ...d, comments: d.comments.filter((x) => x.id !== id) });
export const restoreComment = (d: AppData, cm: Comment): AppData => ({ ...d, comments: [...d.comments, cm] });

// ---------- time ----------
export function startTimer(d: AppData, taskId: ID, c: Ctx): AppData {
  const me = actorOf(d).id;
  const data = stopTimer(d, c);
  return { ...data, timers: [...(data.timers ?? []), { userId: me, taskId, startedAt: iso(c) }] };
}
export function stopTimer(d: AppData, c: Ctx): AppData {
  const me = actorOf(d).id;
  const tm = (d.timers ?? []).find((x) => x.userId === me);
  if (!tm) return d;
  const minutes = Math.max(1, Math.round((c.now.getTime() - new Date(tm.startedAt).getTime()) / 60000));
  const rest = { ...d, timers: (d.timers ?? []).filter((x) => x !== tm) };
  return addTimeEntry(rest, tm.taskId, { minutes, startedAt: tm.startedAt }, c);
}
export function addTimeEntry(d: AppData, taskId: ID, e: { minutes: number; startedAt: string; note?: string }, c: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === taskId);
  if (!t) return d;
  return updateTask(d, taskId, { timeEntries: [...t.timeEntries, { id: newId("e"), userId: actorOf(d).id, startedAt: e.startedAt, minutes: e.minutes, note: e.note || undefined }] }, c);
}

// ---------- projects ----------
export interface ProjectInput { name: string; key: string; description: string; color: string; memberIds: ID[] }
export function validateProject(d: AppData, i: ProjectInput, editingId?: ID): Record<string, string> {
  const e: Record<string, string> = {};
  const name = i.name.trim();
  if (!name) e.name = "Name is required.";
  else if (name.length > 60) e.name = "Name must be 60 characters or fewer.";
  if (!/^[A-Z]{2,5}$/.test(i.key)) e.key = "Key must be 2–5 uppercase letters.";
  else if (d.projects.some((p) => p.key === i.key && p.id !== editingId)) e.key = "This key is already used.";
  return e;
}
export function saveProject(d: AppData, i: ProjectInput, editingId: ID | undefined, c: Ctx): { data: AppData; id: ID } {
  if (editingId) {
    const data = { ...d, projects: d.projects.map((p) => (p.id === editingId ? { ...p, ...i, name: i.name.trim() } : p)) };
    return { data: log(data, c, "project.updated", `updated project ${i.name.trim()}`, editingId, null), id: editingId };
  }
  const p: Project = { id: newId("p"), ...i, name: i.name.trim(), status: "active", createdAt: iso(c) };
  return { data: log({ ...d, projects: [...d.projects, p] }, c, "project.created", `created project ${p.name}`, p.id, null), id: p.id };
}
export function setProjectArchived(d: AppData, id: ID, archived: boolean, c: Ctx): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const data = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, status: archived ? ("archived" as const) : ("active" as const) } : x)) };
  return log(data, c, "project.archived", `${archived ? "archived" : "unarchived"} project ${p.name}`, id, null);
}

// ---------- team ----------
export function validateMember(d: AppData, i: { name: string; email: string }): Record<string, string> {
  const e: Record<string, string> = {};
  if (!i.name.trim()) e.name = "Name is required.";
  const em = i.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) e.email = "Enter a valid email.";
  else if (d.users.some((u) => u.email.toLowerCase() === em)) e.email = "This email is already used.";
  return e;
}
export function addMember(d: AppData, i: { name: string; email: string; role: Role }, c: Ctx): AppData {
  const u: User = { id: newId("u"), name: i.name.trim(), email: i.email.trim(), role: i.role, color: LABEL_COLORS[d.users.length % LABEL_COLORS.length]! };
  return log({ ...d, users: [...d.users, u] }, c, "member.added", `added ${u.name} to the team`, null, null);
}
export const ownerCount = (d: AppData) => d.users.filter((u) => u.role === "owner").length;
export function setRole(d: AppData, id: ID, role: Role, c: Ctx): AppData {
  const u = d.users.find((x) => x.id === id);
  if (!u || u.role === role || (u.role === "owner" && ownerCount(d) <= 1)) return d;
  return log({ ...d, users: d.users.map((x) => (x.id === id ? { ...x, role } : x)) }, c, "member.updated", `changed ${u.name}'s role to ${role}`, null, null);
}
export function removeMember(d: AppData, id: ID, c: Ctx): AppData {
  const u = d.users.find((x) => x.id === id);
  if (!u || id === d.settings.currentUserId || (u.role === "owner" && ownerCount(d) <= 1)) return d;
  const data: AppData = {
    ...d,
    users: d.users.filter((x) => x.id !== id),
    projects: d.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id) })),
    tasks: d.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t)),
    timers: (d.timers ?? []).filter((x) => x.userId !== id),
    notifications: d.notifications.filter((n) => n.userId !== id),
  };
  return log(data, c, "member.removed", `removed ${u.name} from the team`, null, null);
}

// ---------- labels ----------
export function validateLabel(d: AppData, name: string, editingId?: ID): string | null {
  const n = name.trim();
  if (!n) return "Name is required.";
  if (n.length > 24) return "Name must be 24 characters or fewer.";
  if (d.labels.some((l) => l.name.toLowerCase() === n.toLowerCase() && l.id !== editingId)) return "A label with this name exists.";
  return null;
}
export function saveLabel(d: AppData, l: Omit<Label, "id">, editingId: ID | undefined, c: Ctx): AppData {
  const name = l.name.trim();
  const labels = editingId ? d.labels.map((x) => (x.id === editingId ? { ...x, ...l, name } : x)) : [...d.labels, { id: newId("l"), ...l, name }];
  return log({ ...d, labels }, c, "label.changed", `${editingId ? "updated" : "created"} label ${name}`, null, null);
}
export const labelUsage = (d: AppData, id: ID) => d.tasks.filter((t) => t.labelIds.includes(id)).length;
export function deleteLabel(d: AppData, id: ID, c: Ctx): AppData {
  const l = d.labels.find((x) => x.id === id);
  if (!l) return d;
  const data = { ...d, labels: d.labels.filter((x) => x.id !== id), tasks: d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id) } : t)) };
  return log(data, c, "label.changed", `deleted label ${l.name}`, null, null);
}

// ---------- notifications / settings ----------
export const markRead = (d: AppData, id: ID): AppData => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
export const markAllRead = (d: AppData, userId: ID): AppData => ({ ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) });
export const updateSettings = (d: AppData, s: Partial<Settings>): AppData => ({ ...d, settings: { ...d.settings, ...s } });
export const updateUser = (d: AppData, id: ID, p: Partial<Pick<User, "name" | "color">>): AppData => ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...p } : u)) });
