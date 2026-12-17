import type { Activity, ActivityType, AppData, Comment, Label, Notification, Project, Recurrence, Role, Settings, Subtask, Task, TaskStatus, TimeEntry, User } from "./types";
import { advanceByRecurrence, toISODate } from "./dates";
import { findMentions } from "./markdown";
import { STATUS_LABEL } from "./filters";

/** Pure data operations. Each takes the current AppData and returns the next one. */
export interface Ctx { actorId: string; at: string }

let counter = 0;
export function uid(prefix = "id"): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const taskCode = (d: AppData, t: Task) => `${d.projects.find((p) => p.id === t.projectId)?.key ?? "?"}-${t.number}`;
const userName = (d: AppData, id: string) => d.users.find((u) => u.id === id)?.name ?? "Someone";

function log(d: AppData, type: ActivityType, ctx: Ctx, projectId: string | null, taskId: string | null, message: string): AppData {
  const a: Activity = { id: uid("a"), type, actorId: ctx.actorId, projectId, taskId, message, at: ctx.at };
  return { ...d, activity: [a, ...d.activity] };
}
function notify(d: AppData, userId: string, message: string, href: string, at: string): AppData {
  if (!d.users.some((u) => u.id === userId)) return d;
  const n: Notification = { id: uid("n"), userId, message, href, read: false, at };
  return { ...d, notifications: [n, ...d.notifications] };
}

// ───────────── tasks

export interface NewTask {
  projectId: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Task["priority"];
  assigneeId?: string | null;
  labelIds?: string[];
  dueDate?: string | null;
  estimateHours?: number | null;
  recurrence?: Recurrence;
  subtasks?: Subtask[];
}

function nextNumber(d: AppData, projectId: string): number {
  return d.tasks.reduce((m, t) => (t.projectId === projectId ? Math.max(m, t.number) : m), 0) + 1;
}
function endOrder(tasks: Task[], projectId: string, status: TaskStatus, exceptId?: string): number {
  return tasks.reduce((m, t) => (t.projectId === projectId && t.status === status && t.id !== exceptId ? Math.max(m, t.order) : m), -1) + 1;
}

export function createTask(d: AppData, input: NewTask, ctx: Ctx): { data: AppData; task: Task } {
  const status = input.status ?? "todo";
  const task: Task = {
    id: uid("t"),
    projectId: input.projectId,
    number: nextNumber(d, input.projectId),
    title: input.title.trim(),
    description: input.description ?? "",
    status,
    priority: input.priority ?? "medium",
    assigneeId: input.assigneeId ?? null,
    labelIds: input.labelIds ?? [],
    dueDate: input.dueDate ?? null,
    estimateHours: input.estimateHours ?? null,
    subtasks: input.subtasks ?? [],
    timeEntries: [],
    recurrence: input.recurrence ?? "none",
    order: endOrder(d.tasks, input.projectId, status),
    createdAt: ctx.at,
    updatedAt: ctx.at,
    completedAt: status === "done" ? ctx.at : null,
  };
  let data: AppData = { ...d, tasks: [...d.tasks, task] };
  const code = taskCode(data, task);
  data = log(data, "task.created", ctx, task.projectId, task.id, `${userName(d, ctx.actorId)} created ${code} ${task.title}`);
  if (task.assigneeId && task.assigneeId !== ctx.actorId) {
    data = notify(data, task.assigneeId, `${userName(d, ctx.actorId)} assigned you ${code}`, `/tasks/${task.id}`, ctx.at);
  }
  return { data, task };
}

export type TaskPatch = Partial<Omit<Task, "id" | "number" | "createdAt">>;

/** Copy of a recurring task, created when the original is completed. */
export function makeRecurrence(t: Task, number: number, ctx: Ctx, order: number): Task {
  const base = t.dueDate ?? toISODate(new Date(ctx.at));
  return {
    ...t,
    id: uid("t"),
    number,
    status: "todo",
    dueDate: advanceByRecurrence(base, t.recurrence as "daily" | "weekly" | "monthly"),
    subtasks: t.subtasks.map((s) => ({ ...s, id: uid("s"), done: false })),
    timeEntries: [],
    order,
    createdAt: ctx.at,
    updatedAt: ctx.at,
    completedAt: null,
  };
}

export function updateTask(d: AppData, id: string, patch: TaskPatch, ctx: Ctx): AppData {
  const old = d.tasks.find((t) => t.id === id);
  if (!old) return d;
  const changedKeys = (Object.keys(patch) as (keyof TaskPatch)[]).filter((k) => JSON.stringify(patch[k]) !== JSON.stringify(old[k]));
  if (changedKeys.length === 0) return d;
  const statusChanged = patch.status !== undefined && patch.status !== old.status;
  const next: Task = { ...old, ...patch, updatedAt: ctx.at };
  if (statusChanged) {
    next.completedAt = next.status === "done" ? ctx.at : null;
    next.order = endOrder(d.tasks, old.projectId, next.status, id);
  }
  let data: AppData = { ...d, tasks: d.tasks.map((t) => (t.id === id ? next : t)) };
  const code = taskCode(data, next);
  const actor = userName(d, ctx.actorId);
  const otherChange = changedKeys.some((k) => !["status", "order", "completedAt", "updatedAt"].includes(k));
  if (statusChanged) data = log(data, "task.status", ctx, next.projectId, id, `${actor} moved ${code} to ${STATUS_LABEL[next.status]}`);
  if (otherChange) data = log(data, "task.updated", ctx, next.projectId, id, `${actor} updated ${code}`);
  if (changedKeys.includes("assigneeId") && next.assigneeId && next.assigneeId !== ctx.actorId) {
    data = notify(data, next.assigneeId, `${actor} assigned you ${code}`, `/tasks/${id}`, ctx.at);
  }
  if (statusChanged && next.status === "done" && next.recurrence !== "none") {
    const copy = makeRecurrence(next, nextNumber(data, next.projectId), ctx, endOrder(data.tasks, next.projectId, "todo"));
    data = { ...data, tasks: [...data.tasks, copy] };
    data = log(data, "task.created", ctx, copy.projectId, copy.id, `${actor} created ${taskCode(data, copy)} (recurring copy of ${code})`);
  }
  return data;
}

/** Move a task to a column, placing it before `beforeId` (or at the end when null). */
export function moveTask(d: AppData, id: string, status: TaskStatus, beforeId: string | null, ctx: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return d;
  let data = t.status !== status ? updateTask(d, id, { status }, ctx) : d;
  const col = data.tasks.filter((x) => x.projectId === t.projectId && x.status === status && x.id !== id).sort((a, b) => a.order - b.order);
  const moved = data.tasks.find((x) => x.id === id)!;
  const at = beforeId ? col.findIndex((x) => x.id === beforeId) : -1;
  col.splice(at >= 0 ? at : col.length, 0, moved);
  const orderOf = new Map(col.map((x, i) => [x.id, i]));
  data = { ...data, tasks: data.tasks.map((x) => (orderOf.has(x.id) && x.order !== orderOf.get(x.id) ? { ...x, order: orderOf.get(x.id)! } : x)) };
  return data;
}

export function deleteTask(d: AppData, id: string, ctx: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return d;
  const code = taskCode(d, t);
  const data: AppData = {
    ...d,
    tasks: d.tasks.filter((x) => x.id !== id),
    comments: d.comments.filter((c) => c.taskId !== id),
    timers: (d.timers ?? []).filter((x) => x.taskId !== id),
  };
  return log(data, "task.deleted", ctx, t.projectId, null, `${userName(d, ctx.actorId)} deleted ${code} ${t.title}`);
}
export function restoreTask(d: AppData, task: Task, comments: Comment[]): AppData {
  if (d.tasks.some((t) => t.id === task.id)) return d;
  return { ...d, tasks: [...d.tasks, task], comments: [...d.comments, ...comments] };
}

export function bulkDeleteTasks(d: AppData, ids: string[], ctx: Ctx): AppData {
  return ids.reduce((acc, id) => deleteTask(acc, id, ctx), d);
}
export function bulkUpdateTasks(d: AppData, ids: string[], patch: TaskPatch, ctx: Ctx): AppData {
  return ids.reduce((acc, id) => updateTask(acc, id, patch, ctx), d);
}
export function bulkAddLabel(d: AppData, ids: string[], labelId: string, ctx: Ctx): AppData {
  return ids.reduce((acc, id) => {
    const t = acc.tasks.find((x) => x.id === id);
    return t && !t.labelIds.includes(labelId) ? updateTask(acc, id, { labelIds: [...t.labelIds, labelId] }, ctx) : acc;
  }, d);
}

// ───────────── subtasks

export function moveItem<T>(xs: T[], index: number, dir: -1 | 1): T[] {
  const j = index + dir;
  if (index < 0 || index >= xs.length || j < 0 || j >= xs.length) return xs;
  const out = [...xs];
  [out[index], out[j]] = [out[j]!, out[index]!];
  return out;
}

// ───────────── comments

export function addComment(d: AppData, taskId: string, body: string, ctx: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === taskId);
  const text = body.trim();
  if (!t || !text) return d;
  const c: Comment = { id: uid("c"), taskId, authorId: ctx.actorId, body: text, createdAt: ctx.at };
  let data: AppData = { ...d, comments: [...d.comments, c] };
  const code = taskCode(d, t);
  const actor = userName(d, ctx.actorId);
  data = log(data, "comment.created", ctx, t.projectId, taskId, `${actor} commented on ${code}`);
  for (const uidm of findMentions(text, d.users)) {
    if (uidm !== ctx.actorId) data = notify(data, uidm, `${actor} mentioned you on ${code}`, `/tasks/${taskId}`, ctx.at);
  }
  return data;
}
export function deleteComment(d: AppData, id: string): AppData {
  return { ...d, comments: d.comments.filter((c) => c.id !== id) };
}
export function restoreComment(d: AppData, c: Comment): AppData {
  return d.comments.some((x) => x.id === c.id) ? d : { ...d, comments: [...d.comments, c] };
}

// ───────────── time tracking

export function addTimeEntry(d: AppData, taskId: string, entry: Omit<TimeEntry, "id">): AppData {
  return { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, timeEntries: [...t.timeEntries, { ...entry, id: uid("e") }] } : t)) };
}
export function removeTimeEntry(d: AppData, taskId: string, entryId: string): AppData {
  return { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, timeEntries: t.timeEntries.filter((e) => e.id !== entryId) } : t)) };
}
export function stopTimer(d: AppData, userId: string, at: string): AppData {
  const timer = (d.timers ?? []).find((x) => x.userId === userId);
  if (!timer) return d;
  const minutes = Math.max(1, Math.round((new Date(at).getTime() - new Date(timer.startedAt).getTime()) / 60000));
  const data = addTimeEntry(d, timer.taskId, { userId, startedAt: timer.startedAt, minutes, note: "Timer" });
  return { ...data, timers: (d.timers ?? []).filter((x) => x.userId !== userId) };
}
/** Starts a timer; any timer already running for this user is stopped (and logged) first. */
export function startTimer(d: AppData, userId: string, taskId: string, at: string): AppData {
  if (!d.tasks.some((t) => t.id === taskId)) return d;
  const data = stopTimer(d, userId, at);
  return { ...data, timers: [...(data.timers ?? []), { userId, taskId, startedAt: at }] };
}

// ───────────── projects

export function createProject(d: AppData, input: Pick<Project, "name" | "key" | "description" | "color" | "memberIds">, ctx: Ctx): { data: AppData; project: Project } {
  const project: Project = { id: uid("p"), ...input, name: input.name.trim(), status: "active", createdAt: ctx.at };
  const data = log({ ...d, projects: [...d.projects, project] }, "project.created", ctx, project.id, null, `${userName(d, ctx.actorId)} created project ${project.name}`);
  return { data, project };
}
export function updateProject(d: AppData, id: string, patch: Partial<Pick<Project, "name" | "key" | "description" | "color" | "memberIds">>, ctx: Ctx): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const data = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, ...patch, name: (patch.name ?? x.name).trim() } : x)) };
  return log(data, "project.updated", ctx, id, null, `${userName(d, ctx.actorId)} updated project ${p.name}`);
}
export function setProjectArchived(d: AppData, id: string, archived: boolean, ctx: Ctx): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const data = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, status: archived ? ("archived" as const) : ("active" as const) } : x)) };
  return log(data, "project.archived", ctx, id, null, `${userName(d, ctx.actorId)} ${archived ? "archived" : "unarchived"} project ${p.name}`);
}

// ───────────── labels

export function countLabelUse(d: AppData, labelId: string): number {
  return d.tasks.filter((t) => t.labelIds.includes(labelId)).length;
}
export function createLabel(d: AppData, name: string, color: string, ctx: Ctx): AppData {
  const l: Label = { id: uid("l"), name: name.trim(), color };
  return log({ ...d, labels: [...d.labels, l] }, "label.changed", ctx, null, null, `${userName(d, ctx.actorId)} created label ${l.name}`);
}
export function updateLabel(d: AppData, id: string, name: string, color: string, ctx: Ctx): AppData {
  return log({ ...d, labels: d.labels.map((l) => (l.id === id ? { ...l, name: name.trim(), color } : l)) }, "label.changed", ctx, null, null, `${userName(d, ctx.actorId)} updated label ${name.trim()}`);
}
export function deleteLabel(d: AppData, id: string, ctx: Ctx): AppData {
  const l = d.labels.find((x) => x.id === id);
  if (!l) return d;
  const data = { ...d, labels: d.labels.filter((x) => x.id !== id), tasks: d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id) } : t)) };
  return log(data, "label.changed", ctx, null, null, `${userName(d, ctx.actorId)} deleted label ${l.name}`);
}

// ───────────── team

export function addUser(d: AppData, input: { name: string; email: string; role: Role; color: string }, ctx: Ctx): AppData {
  const u: User = { id: uid("u"), name: input.name.trim(), email: input.email.trim(), role: input.role, color: input.color };
  return log({ ...d, users: [...d.users, u] }, "member.added", ctx, null, null, `${userName(d, ctx.actorId)} added ${u.name} to the team`);
}
export function changeRole(d: AppData, userId: string, role: Role, ctx: Ctx): AppData {
  const u = d.users.find((x) => x.id === userId);
  if (!u || u.role === role) return d;
  return log({ ...d, users: d.users.map((x) => (x.id === userId ? { ...x, role } : x)) }, "member.added", ctx, null, null, `${userName(d, ctx.actorId)} changed ${u.name}'s role to ${role}`);
}
export function removeUser(d: AppData, userId: string, ctx: Ctx): AppData {
  const u = d.users.find((x) => x.id === userId);
  if (!u || userId === ctx.actorId) return d;
  if (u.role === "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return d;
  const data: AppData = {
    ...d,
    users: d.users.filter((x) => x.id !== userId),
    tasks: d.tasks.map((t) => (t.assigneeId === userId ? { ...t, assigneeId: null } : t)),
    projects: d.projects.map((p) => (p.memberIds.includes(userId) ? { ...p, memberIds: p.memberIds.filter((m) => m !== userId) } : p)),
    notifications: d.notifications.filter((n) => n.userId !== userId),
    timers: (d.timers ?? []).filter((t) => t.userId !== userId),
  };
  return log(data, "member.removed", ctx, null, null, `${userName(d, ctx.actorId)} removed ${u.name} from the team`);
}
export function updateUser(d: AppData, id: string, patch: Partial<Pick<User, "name" | "color">>): AppData {
  return { ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) };
}

// ───────────── notifications, settings

export function markNotificationRead(d: AppData, id: string): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) };
}
export function markAllRead(d: AppData, userId: string): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) };
}
export function updateSettings(d: AppData, patch: Partial<Settings>): AppData {
  return { ...d, settings: { ...d.settings, ...patch } };
}
