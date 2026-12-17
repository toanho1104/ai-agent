import { STATUS_LABEL } from "./constants";
import { toISODate } from "./dates";
import { uid } from "./ids";
import { findMentions } from "./markdown";
import { spawnRecurringCopy } from "./recurrence";
import { LABEL_COLORS } from "./types";
import type { Activity, ActivityType, AppData, ID, ISODateTime, Label, Priority, Project, Recurrence, Role, Subtask, Task, TaskStatus, User } from "./types";

/** Every action is a pure function: (data, args, ctx) -> new data (plus any created/removed entities). */
export interface Ctx { actorId: ID; now: ISODateTime }
export interface Result { data: AppData }

export interface TaskInput {
  projectId: ID;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  assigneeId?: ID | null;
  labelIds?: ID[];
  dueDate?: string | null;
  estimateHours?: number | null;
  recurrence?: Recurrence;
}
export type TaskPatch = Partial<Pick<Task, "title" | "description" | "status" | "priority" | "assigneeId" | "labelIds" | "dueDate" | "estimateHours" | "subtasks" | "recurrence" | "projectId">>;

const userName = (d: AppData, id: ID) => d.users.find((u) => u.id === id)?.name ?? "Someone";
export const codeOf = (d: AppData, t: Task) => `${d.projects.find((p) => p.id === t.projectId)?.key ?? "???"}-${t.number}`;

function logActivity(d: AppData, c: Ctx, type: ActivityType, message: string, projectId: ID | null, taskId: ID | null): AppData {
  const a: Activity = { id: uid("a"), type, actorId: c.actorId, projectId, taskId, message: `${userName(d, c.actorId)} ${message}`, at: c.now };
  return { ...d, activity: [a, ...d.activity] };
}
function notify(d: AppData, userId: ID, message: string, href: string, c: Ctx): AppData {
  return { ...d, notifications: [{ id: uid("n"), userId, message, href, read: false, at: c.now }, ...d.notifications] };
}
const nextNumber = (d: AppData, projectId: ID) => d.tasks.reduce((m, t) => (t.projectId === projectId ? Math.max(m, t.number) : m), 0) + 1;
const nextOrder = (d: AppData, projectId: ID, status: TaskStatus) => d.tasks.reduce((m, t) => (t.projectId === projectId && t.status === status ? Math.max(m, t.order) : m), -1) + 1;

export function createTask(d: AppData, input: TaskInput, c: Ctx): Result & { task: Task } {
  const status = input.status ?? "todo";
  const task: Task = {
    id: uid("t"), projectId: input.projectId, number: nextNumber(d, input.projectId), title: input.title.trim(), description: input.description ?? "",
    status, priority: input.priority ?? "medium", assigneeId: input.assigneeId ?? null, labelIds: input.labelIds ?? [], dueDate: input.dueDate ?? null,
    estimateHours: input.estimateHours ?? null, subtasks: [], timeEntries: [], recurrence: input.recurrence ?? "none", order: nextOrder(d, input.projectId, status),
    createdAt: c.now, updatedAt: c.now, completedAt: status === "done" ? c.now : null,
  };
  let next: AppData = { ...d, tasks: [...d.tasks, task] };
  next = logActivity(next, c, "task.created", `created ${codeOf(next, task)} ${task.title}`, task.projectId, task.id);
  if (task.assigneeId && task.assigneeId !== c.actorId) next = notify(next, task.assigneeId, `${userName(d, c.actorId)} assigned you ${codeOf(next, task)}`, `/tasks/${task.id}`, c);
  return { data: next, task };
}

export function updateTask(d: AppData, id: ID, patch: TaskPatch, c: Ctx): Result & { spawned?: Task } {
  const old = d.tasks.find((t) => t.id === id);
  if (!old) return { data: d };
  const task: Task = { ...old, ...patch, updatedAt: c.now };
  if (patch.title !== undefined) task.title = patch.title.trim();
  const statusChanged = patch.status !== undefined && patch.status !== old.status;
  if (patch.projectId && patch.projectId !== old.projectId) {
    task.number = nextNumber(d, patch.projectId);
    task.order = nextOrder(d, patch.projectId, task.status);
  }
  if (statusChanged) {
    task.completedAt = task.status === "done" ? c.now : null;
    task.order = nextOrder(d, task.projectId, task.status);
  }
  let next: AppData = { ...d, tasks: d.tasks.map((t) => (t.id === id ? task : t)) };
  const code = codeOf(next, task);
  if (statusChanged) next = logActivity(next, c, "task.status", `moved ${code} to ${STATUS_LABEL[task.status]}`, task.projectId, id);
  else {
    const fields = Object.keys(patch).filter((k) => k !== "subtasks" || JSON.stringify(old.subtasks) !== JSON.stringify(patch.subtasks));
    if (fields.length) next = logActivity(next, c, "task.updated", `updated ${code} (${fields.join(", ")})`, task.projectId, id);
  }
  if (patch.assigneeId && patch.assigneeId !== old.assigneeId && patch.assigneeId !== c.actorId) {
    next = notify(next, patch.assigneeId, `${userName(d, c.actorId)} assigned you ${code}`, `/tasks/${id}`, c);
  }
  let spawned: Task | undefined;
  if (statusChanged && task.status === "done" && task.recurrence !== "none") {
    const today = toISODate(new Date(c.now));
    spawned = spawnRecurringCopy(task, { id: uid("t"), number: nextNumber(next, task.projectId), order: nextOrder(next, task.projectId, "todo"), subtaskId: () => uid("s") }, today, c.now);
    next = { ...next, tasks: [...next.tasks, spawned] };
    next = logActivity(next, c, "task.created", `created recurring copy ${codeOf(next, spawned)}`, spawned.projectId, spawned.id);
  }
  return { data: next, spawned };
}

export function bulkUpdate(d: AppData, ids: ID[], patch: TaskPatch, c: Ctx): Result {
  let data = d;
  for (const id of ids) data = updateTask(data, id, patch, c).data;
  return { data };
}
export function bulkAddLabel(d: AppData, ids: ID[], labelId: ID, c: Ctx): Result {
  let data = d;
  for (const id of ids) {
    const t = data.tasks.find((x) => x.id === id);
    if (t && !t.labelIds.includes(labelId)) data = updateTask(data, id, { labelIds: [...t.labelIds, labelId] }, c).data;
  }
  return { data };
}

export function deleteTask(d: AppData, id: ID, c: Ctx): Result & { task?: Task; comments: AppData["comments"]; timers: NonNullable<AppData["timers"]> } {
  const task = d.tasks.find((t) => t.id === id);
  if (!task) return { data: d, comments: [], timers: [] };
  const comments = d.comments.filter((x) => x.taskId === id);
  const timers = (d.timers ?? []).filter((x) => x.taskId === id);
  let next: AppData = { ...d, tasks: d.tasks.filter((t) => t.id !== id), comments: d.comments.filter((x) => x.taskId !== id), timers: (d.timers ?? []).filter((x) => x.taskId !== id) };
  next = logActivity(next, c, "task.deleted", `deleted ${codeOf(d, task)} ${task.title}`, task.projectId, null);
  return { data: next, task, comments, timers };
}
export function bulkDelete(d: AppData, ids: ID[], c: Ctx): Result & { removed: Array<{ task: Task; comments: AppData["comments"] }> } {
  let data = d;
  const removed: Array<{ task: Task; comments: AppData["comments"] }> = [];
  for (const id of ids) {
    const r = deleteTask(data, id, c);
    data = r.data;
    if (r.task) removed.push({ task: r.task, comments: r.comments });
  }
  return { data, removed };
}
export function restoreTask(d: AppData, task: Task, comments: AppData["comments"]): Result {
  if (d.tasks.some((t) => t.id === task.id)) return { data: d };
  return { data: { ...d, tasks: [...d.tasks, task], comments: [...d.comments, ...comments] } };
}

/** Board move: change status and/or position inside the target column. */
export function moveTask(d: AppData, id: ID, status: TaskStatus, index: number, c: Ctx): Result {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return { data: d };
  let data = status !== t.status ? updateTask(d, id, { status }, c).data : d;
  const moved = data.tasks.find((x) => x.id === id)!;
  const column = data.tasks.filter((x) => x.projectId === moved.projectId && x.status === status && x.id !== id).sort((a, b) => a.order - b.order);
  column.splice(Math.max(0, Math.min(index, column.length)), 0, moved);
  const orders = new Map(column.map((x, i) => [x.id, i]));
  data = { ...data, tasks: data.tasks.map((x) => (orders.has(x.id) ? { ...x, order: orders.get(x.id)! } : x)) };
  return { data };
}

// ---- subtasks (all go through updateTask so they are persisted + logged together)
export function setSubtasks(d: AppData, taskId: ID, fn: (s: Subtask[]) => Subtask[], c: Ctx): Result {
  const t = d.tasks.find((x) => x.id === taskId);
  return t ? updateTask(d, taskId, { subtasks: fn(t.subtasks) }, c) : { data: d };
}
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items;
  const copy = items.slice();
  const [x] = copy.splice(from, 1);
  copy.splice(to, 0, x!);
  return copy;
}
export function restoreSubtask(d: AppData, taskId: ID, sub: Subtask, index: number): Result {
  return { data: { ...d, tasks: d.tasks.map((t) => (t.id === taskId && !t.subtasks.some((s) => s.id === sub.id) ? { ...t, subtasks: [...t.subtasks.slice(0, index), sub, ...t.subtasks.slice(index)] } : t)) } };
}

// ---- comments
export function addComment(d: AppData, taskId: ID, body: string, c: Ctx): Result {
  const task = d.tasks.find((t) => t.id === taskId);
  if (!task || !body.trim()) return { data: d };
  let next: AppData = { ...d, comments: [...d.comments, { id: uid("c"), taskId, authorId: c.actorId, body: body.trim(), createdAt: c.now }] };
  const code = codeOf(d, task);
  next = logActivity(next, c, "comment.created", `commented on ${code}`, task.projectId, taskId);
  for (const u of findMentions(body, d.users)) {
    if (u.id !== c.actorId) next = notify(next, u.id, `${userName(d, c.actorId)} mentioned you on ${code}`, `/tasks/${taskId}`, c);
  }
  return { data: next };
}
export function deleteComment(d: AppData, id: ID): Result & { comment?: AppData["comments"][number]; index: number } {
  const index = d.comments.findIndex((x) => x.id === id);
  if (index < 0) return { data: d, index };
  return { data: { ...d, comments: d.comments.filter((x) => x.id !== id) }, comment: d.comments[index], index };
}
export function restoreComment(d: AppData, comment: AppData["comments"][number], index: number): Result {
  if (d.comments.some((x) => x.id === comment.id)) return { data: d };
  const comments = d.comments.slice();
  comments.splice(index, 0, comment);
  return { data: { ...d, comments } };
}

// ---- time tracking
export function stopTimer(d: AppData, userId: ID, c: Ctx): Result {
  const timer = (d.timers ?? []).find((t) => t.userId === userId);
  if (!timer) return { data: d };
  const minutes = Math.max(1, Math.round((new Date(c.now).getTime() - new Date(timer.startedAt).getTime()) / 60000));
  const rest = (d.timers ?? []).filter((t) => t.userId !== userId);
  return {
    data: { ...d, timers: rest, tasks: d.tasks.map((t) => (t.id === timer.taskId ? { ...t, updatedAt: c.now, timeEntries: [...t.timeEntries, { id: uid("e"), userId, startedAt: timer.startedAt, minutes }] } : t)) },
  };
}
/** Starts a timer; a user's previous timer is stopped (and logged) first so there is only ever one. */
export function startTimer(d: AppData, taskId: ID, c: Ctx): Result {
  if (!d.tasks.some((t) => t.id === taskId)) return { data: d };
  const stopped = stopTimer(d, c.actorId, c).data;
  return { data: { ...stopped, timers: [...(stopped.timers ?? []), { userId: c.actorId, taskId, startedAt: c.now }] } };
}
export function addTimeEntry(d: AppData, taskId: ID, e: { minutes: number; date: string; note?: string }, c: Ctx): Result {
  const startedAt = new Date(`${e.date}T09:00:00`).toISOString();
  return { data: { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, updatedAt: c.now, timeEntries: [...t.timeEntries, { id: uid("e"), userId: c.actorId, startedAt, minutes: e.minutes, note: e.note?.trim() || undefined }] } : t)) } };
}
export function deleteTimeEntry(d: AppData, taskId: ID, entryId: ID): Result {
  return { data: { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, timeEntries: t.timeEntries.filter((e) => e.id !== entryId) } : t)) } };
}

// ---- projects
export interface ProjectInput { name: string; key: string; description: string; color: string; memberIds: ID[] }
export function createProject(d: AppData, input: ProjectInput, c: Ctx): Result & { project: Project } {
  const project: Project = { id: uid("p"), ...input, name: input.name.trim(), status: "active", createdAt: c.now };
  return { data: logActivity({ ...d, projects: [...d.projects, project] }, c, "project.created", `created project ${project.name}`, project.id, null), project };
}
export function updateProject(d: AppData, id: ID, input: ProjectInput, c: Ctx): Result {
  const old = d.projects.find((p) => p.id === id);
  if (!old) return { data: d };
  const removed = old.memberIds.filter((m) => !input.memberIds.includes(m));
  const next: AppData = {
    ...d,
    projects: d.projects.map((p) => (p.id === id ? { ...p, ...input, name: input.name.trim() } : p)),
    tasks: d.tasks.map((t) => (t.projectId === id && t.assigneeId && removed.includes(t.assigneeId) ? { ...t, assigneeId: null } : t)),
  };
  return { data: logActivity(next, c, "project.updated", `updated project ${input.name.trim()}`, id, null) };
}
export function setProjectArchived(d: AppData, id: ID, archived: boolean, c: Ctx): Result {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return { data: d };
  const next = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, status: archived ? ("archived" as const) : ("active" as const) } : x)) };
  return { data: logActivity(next, c, "project.archived", `${archived ? "archived" : "unarchived"} project ${p.name}`, id, null) };
}

// ---- team
export function canManageTeam(d: AppData, userId: ID): boolean {
  const role = d.users.find((u) => u.id === userId)?.role;
  return role === "owner" || role === "admin";
}
export function addMember(d: AppData, input: { name: string; email: string; role: Role }, c: Ctx): Result & { user: User } {
  const user: User = { id: uid("u"), name: input.name.trim(), email: input.email.trim().toLowerCase(), role: input.role, color: LABEL_COLORS[d.users.length % LABEL_COLORS.length]! };
  return { data: logActivity({ ...d, users: [...d.users, user] }, c, "member.added", `added ${user.name} to the team`, null, null), user };
}
export function changeRole(d: AppData, userId: ID, role: Role): { data: AppData; error?: string } {
  const u = d.users.find((x) => x.id === userId);
  if (!u) return { data: d };
  if (u.role === "owner" && role !== "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return { data: d, error: "There must always be one owner." };
  return { data: { ...d, users: d.users.map((x) => (x.id === userId ? { ...x, role } : x)) } };
}
export function removeError(d: AppData, userId: ID, actorId: ID): string | null {
  const u = d.users.find((x) => x.id === userId);
  if (!u) return "Member not found.";
  if (userId === actorId) return "You can't remove yourself.";
  if (u.role === "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return "There must always be one owner.";
  return null;
}
export function assignedCount(d: AppData, userId: ID): number {
  return d.tasks.filter((t) => t.assigneeId === userId).length;
}
export function removeMember(d: AppData, userId: ID, c: Ctx): { data: AppData; error?: string } {
  const error = removeError(d, userId, c.actorId);
  if (error) return { data: d, error };
  const u = d.users.find((x) => x.id === userId)!;
  const next: AppData = {
    ...d,
    users: d.users.filter((x) => x.id !== userId),
    projects: d.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== userId) })),
    tasks: d.tasks.map((t) => (t.assigneeId === userId ? { ...t, assigneeId: null } : t)),
    notifications: d.notifications.filter((n) => n.userId !== userId),
    timers: (d.timers ?? []).filter((t) => t.userId !== userId),
  };
  return { data: logActivity(next, c, "member.removed", `removed ${u.name} from the team`, null, null) };
}

// ---- labels
export function createLabel(d: AppData, name: string, color: string, c: Ctx): Result {
  return { data: logActivity({ ...d, labels: [...d.labels, { id: uid("l"), name: name.trim(), color }] }, c, "label.changed", `created label ${name.trim()}`, null, null) };
}
export function updateLabel(d: AppData, id: ID, patch: Partial<Pick<Label, "name" | "color">>, c: Ctx): Result {
  const next = { ...d, labels: d.labels.map((l) => (l.id === id ? { ...l, ...patch, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) } : l)) };
  return { data: logActivity(next, c, "label.changed", `updated label ${patch.name?.trim() ?? d.labels.find((l) => l.id === id)?.name ?? ""}`, null, null) };
}
export function labelUsage(d: AppData, id: ID): number {
  return d.tasks.filter((t) => t.labelIds.includes(id)).length;
}
export function deleteLabel(d: AppData, id: ID, c: Ctx): Result {
  const l = d.labels.find((x) => x.id === id);
  if (!l) return { data: d };
  const next = { ...d, labels: d.labels.filter((x) => x.id !== id), tasks: d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id) } : t)) };
  return { data: logActivity(next, c, "label.changed", `deleted label ${l.name}`, null, null) };
}

// ---- notifications
export function markNotificationRead(d: AppData, id: ID): Result {
  return { data: { ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) } };
}
export function markAllRead(d: AppData, userId: ID): Result {
  return { data: { ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) } };
}
