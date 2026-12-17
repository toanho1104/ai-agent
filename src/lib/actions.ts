import { now, todayISO } from "./clock";
import { newId } from "./ids";
import { findMentions } from "./markdown";
import { nextRecurringTask } from "./recurrence";
import { STATUS_LABEL, sortByOrder, taskCode } from "./selectors";
import {
  LABEL_COLORS,
  type Activity, type ActivityType, type AppData, type Comment, type ID, type ISODate, type Priority, type Project,
  type Recurrence, type Role, type Settings, type Task, type TaskStatus, type User,
} from "./types";

const nowIso = () => now().toISOString();
const userName = (d: AppData, id: ID) => d.users.find((u) => u.id === id)?.name ?? "Someone";

export function logActivity(d: AppData, type: ActivityType, actorId: ID, message: string, projectId: ID | null = null, taskId: ID | null = null): AppData {
  const entry: Activity = { id: newId("a"), type, actorId, projectId, taskId, message, at: nowIso() };
  return { ...d, activity: [entry, ...d.activity] };
}
function notify(d: AppData, userId: ID, message: string, href: string): AppData {
  return { ...d, notifications: [{ id: newId("n"), userId, message, href, read: false, at: nowIso() }, ...d.notifications] };
}
const code = (d: AppData, t: Task) => taskCode(t, d.projects);

/* ---------------------------------- tasks --------------------------------- */

export interface TaskInput {
  projectId: ID;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  assigneeId?: ID | null;
  labelIds?: ID[];
  dueDate?: ISODate | null;
  estimateHours?: number | null;
  recurrence?: Recurrence;
}

function nextOrder(tasks: Task[], projectId: ID, status: TaskStatus): number {
  return tasks.filter((t) => t.projectId === projectId && t.status === status).reduce((m, t) => Math.max(m, t.order + 1), 0);
}
function nextNumber(tasks: Task[], projectId: ID): number {
  return tasks.filter((t) => t.projectId === projectId).reduce((m, t) => Math.max(m, t.number), 0) + 1;
}

export function createTask(d: AppData, input: TaskInput, actorId: ID, id: ID = newId("t")): AppData {
  const project = d.projects.find((p) => p.id === input.projectId);
  if (!project || project.status === "archived") return d;
  const status = input.status ?? "todo";
  const ts = nowIso();
  const task: Task = {
    id, projectId: input.projectId, number: nextNumber(d.tasks, input.projectId), title: input.title.trim(),
    description: input.description ?? "", status, priority: input.priority ?? "medium", assigneeId: input.assigneeId ?? null,
    labelIds: input.labelIds ?? [], dueDate: input.dueDate ?? null, estimateHours: input.estimateHours ?? null,
    subtasks: [], timeEntries: [], recurrence: input.recurrence ?? "none", order: nextOrder(d.tasks, input.projectId, status),
    createdAt: ts, updatedAt: ts, completedAt: status === "done" ? ts : null,
  };
  let next: AppData = { ...d, tasks: [...d.tasks, task] };
  next = logActivity(next, "task.created", actorId, `${userName(d, actorId)} created ${code(next, task)} ${task.title}`, task.projectId, task.id);
  if (task.assigneeId && task.assigneeId !== actorId) next = notify(next, task.assigneeId, `${userName(d, actorId)} assigned you ${code(next, task)}`, `/tasks/${task.id}`);
  return next;
}

export type TaskPatch = Partial<Omit<Task, "id" | "projectId" | "number" | "createdAt">>;
const SILENT_KEYS = new Set(["subtasks", "timeEntries", "order", "updatedAt", "completedAt"]);

export function updateTask(d: AppData, id: ID, patch: TaskPatch, actorId: ID): AppData {
  const task = d.tasks.find((t) => t.id === id);
  if (!task) return d;
  const ts = nowIso();
  const next: Task = { ...task, ...patch, updatedAt: ts };
  const statusChanged = patch.status !== undefined && patch.status !== task.status;
  if (statusChanged) {
    next.completedAt = next.status === "done" ? ts : null;
    if (patch.order === undefined) next.order = nextOrder(d.tasks.filter((t) => t.id !== id), task.projectId, next.status);
  }
  const changed = (Object.keys(patch) as Array<keyof TaskPatch>).filter((k) => !SILENT_KEYS.has(k) && k !== "status" && JSON.stringify(patch[k]) !== JSON.stringify(task[k]));
  let out: AppData = { ...d, tasks: d.tasks.map((t) => (t.id === id ? next : t)) };
  const actor = userName(d, actorId);
  if (statusChanged) out = logActivity(out, "task.status", actorId, `${actor} moved ${code(out, next)} to ${STATUS_LABEL[next.status]}`, next.projectId, id);
  if (changed.length) out = logActivity(out, "task.updated", actorId, `${actor} updated ${code(out, next)} (${changed.join(", ")})`, next.projectId, id);
  if (patch.assigneeId !== undefined && patch.assigneeId !== task.assigneeId && patch.assigneeId && patch.assigneeId !== actorId) {
    out = notify(out, patch.assigneeId, `${actor} assigned you ${code(out, next)}`, `/tasks/${id}`);
  }
  if (statusChanged && next.status === "done" && next.recurrence !== "none") {
    const copyId = newId("t");
    const copy = nextRecurringTask(next, {
      today: todayISO(), nowIso: ts, id: copyId, number: nextNumber(out.tasks, next.projectId), order: nextOrder(out.tasks, next.projectId, "todo"),
    });
    if (copy) {
      out = { ...out, tasks: [...out.tasks, copy] };
      out = logActivity(out, "task.created", actorId, `${actor} created ${code(out, copy)} ${copy.title} (recurring)`, copy.projectId, copy.id);
    }
  }
  return out;
}

export function bulkUpdate(d: AppData, ids: ID[], patch: TaskPatch, actorId: ID): AppData {
  return ids.reduce((acc, id) => updateTask(acc, id, patch, actorId), d);
}
export function bulkAddLabel(d: AppData, ids: ID[], labelId: ID, actorId: ID): AppData {
  return ids.reduce((acc, id) => {
    const t = acc.tasks.find((x) => x.id === id);
    return t && !t.labelIds.includes(labelId) ? updateTask(acc, id, { labelIds: [...t.labelIds, labelId] }, actorId) : acc;
  }, d);
}

/** Moves a task to `status`, placing it before `beforeId` (or last when null). */
export function moveTask(d: AppData, id: ID, status: TaskStatus, beforeId: ID | null, actorId: ID): AppData {
  let out = d;
  const task = d.tasks.find((t) => t.id === id);
  if (!task || id === beforeId) return d;
  if (task.status !== status) out = updateTask(out, id, { status }, actorId);
  const moved = out.tasks.find((t) => t.id === id)!;
  const column = sortByOrder(out.tasks.filter((t) => t.projectId === moved.projectId && t.status === status && t.id !== id));
  const at = beforeId ? column.findIndex((t) => t.id === beforeId) : -1;
  column.splice(at < 0 ? column.length : at, 0, moved);
  const orders = new Map(column.map((t, i) => [t.id, i]));
  return { ...out, tasks: out.tasks.map((t) => (orders.has(t.id) ? { ...t, order: orders.get(t.id)! } : t)) };
}

export function deleteTask(d: AppData, id: ID, actorId: ID): AppData {
  const task = d.tasks.find((t) => t.id === id);
  if (!task) return d;
  let out: AppData = { ...d, tasks: d.tasks.filter((t) => t.id !== id), comments: d.comments.filter((c) => c.taskId !== id) };
  if (d.timers) out = { ...out, timers: Object.fromEntries(Object.entries(d.timers).filter(([, t]) => t.taskId !== id)) };
  return logActivity(out, "task.deleted", actorId, `${userName(d, actorId)} deleted ${code(d, task)} ${task.title}`, task.projectId, null);
}
export function restoreTask(d: AppData, task: Task, comments: Comment[]): AppData {
  if (d.tasks.some((t) => t.id === task.id)) return d;
  const clash = d.tasks.some((t) => t.projectId === task.projectId && t.number === task.number);
  const restored = clash ? { ...task, number: nextNumber(d.tasks, task.projectId) } : task;
  return { ...d, tasks: [...d.tasks, restored], comments: [...d.comments, ...comments.filter((c) => !d.comments.some((x) => x.id === c.id))] };
}

/* -------------------------------- subtasks -------------------------------- */

const withSubtasks = (d: AppData, taskId: ID, fn: (s: Task["subtasks"]) => Task["subtasks"]): AppData => {
  const t = d.tasks.find((x) => x.id === taskId);
  if (!t) return d;
  return { ...d, tasks: d.tasks.map((x) => (x.id === taskId ? { ...x, subtasks: fn(x.subtasks), updatedAt: nowIso() } : x)) };
};
export const addSubtask = (d: AppData, taskId: ID, title: string, id: ID = newId("s")) =>
  title.trim() ? withSubtasks(d, taskId, (s) => [...s, { id, title: title.trim(), done: false }]) : d;
export const renameSubtask = (d: AppData, taskId: ID, id: ID, title: string) =>
  title.trim() ? withSubtasks(d, taskId, (s) => s.map((x) => (x.id === id ? { ...x, title: title.trim() } : x))) : d;
export const toggleSubtask = (d: AppData, taskId: ID, id: ID) => withSubtasks(d, taskId, (s) => s.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
export const deleteSubtask = (d: AppData, taskId: ID, id: ID) => withSubtasks(d, taskId, (s) => s.filter((x) => x.id !== id));
export const insertSubtask = (d: AppData, taskId: ID, sub: Task["subtasks"][number], index: number) =>
  withSubtasks(d, taskId, (s) => (s.some((x) => x.id === sub.id) ? s : [...s.slice(0, index), sub, ...s.slice(index)]));
export const moveSubtask = (d: AppData, taskId: ID, id: ID, delta: -1 | 1) =>
  withSubtasks(d, taskId, (s) => {
    const i = s.findIndex((x) => x.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= s.length) return s;
    const copy = [...s];
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    return copy;
  });

/* -------------------------------- comments -------------------------------- */

export function addComment(d: AppData, taskId: ID, authorId: ID, body: string, id: ID = newId("c")): AppData {
  const task = d.tasks.find((t) => t.id === taskId);
  const text = body.trim();
  if (!task || !text) return d;
  let out: AppData = { ...d, comments: [...d.comments, { id, taskId, authorId, body: text, createdAt: nowIso() }] };
  out = logActivity(out, "comment.created", authorId, `${userName(d, authorId)} commented on ${code(d, task)}`, task.projectId, taskId);
  for (const uid of findMentions(text, d.users)) {
    if (uid !== authorId) out = notify(out, uid, `${userName(d, authorId)} mentioned you on ${code(d, task)}`, `/tasks/${taskId}`);
  }
  return out;
}
export const deleteComment = (d: AppData, id: ID): AppData => ({ ...d, comments: d.comments.filter((c) => c.id !== id) });
export const restoreComment = (d: AppData, c: Comment): AppData =>
  d.comments.some((x) => x.id === c.id) || !d.tasks.some((t) => t.id === c.taskId) ? d : { ...d, comments: [...d.comments, c] };

/* -------------------------------- projects -------------------------------- */

export interface ProjectInput { name: string; key: string; description: string; color: string; memberIds: ID[] }

export function createProject(d: AppData, input: ProjectInput, actorId: ID, id: ID = newId("p")): AppData {
  const p: Project = { id, name: input.name.trim(), key: input.key, description: input.description.trim(), color: input.color, status: "active", memberIds: input.memberIds, createdAt: nowIso() };
  return logActivity({ ...d, projects: [...d.projects, p] }, "project.created", actorId, `${userName(d, actorId)} created project ${p.name}`, id);
}
export function updateProject(d: AppData, id: ID, input: ProjectInput, actorId: ID): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const removed = p.memberIds.filter((m) => !input.memberIds.includes(m));
  const out: AppData = {
    ...d,
    projects: d.projects.map((x) => (x.id === id ? { ...x, name: input.name.trim(), key: input.key, description: input.description.trim(), color: input.color, memberIds: input.memberIds } : x)),
    tasks: d.tasks.map((t) => (t.projectId === id && t.assigneeId && removed.includes(t.assigneeId) ? { ...t, assigneeId: null } : t)),
  };
  return logActivity(out, "project.updated", actorId, `${userName(d, actorId)} updated project ${input.name.trim()}`, id);
}
export function setProjectArchived(d: AppData, id: ID, archived: boolean, actorId: ID): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const out = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, status: archived ? ("archived" as const) : ("active" as const) } : x)) };
  return logActivity(out, "project.archived", actorId, `${userName(d, actorId)} ${archived ? "archived" : "unarchived"} project ${p.name}`, id);
}

/* --------------------------------- members -------------------------------- */

export function addMember(d: AppData, input: { name: string; email: string; role: Role }, actorId: ID, id: ID = newId("u")): AppData {
  const user: User = { id, name: input.name.trim(), email: input.email.trim(), role: input.role, color: LABEL_COLORS[d.users.length % LABEL_COLORS.length]! };
  return logActivity({ ...d, users: [...d.users, user] }, "member.added", actorId, `${userName(d, actorId)} added ${user.name} to the team`);
}
export function changeRole(d: AppData, id: ID, role: Role, actorId: ID): AppData {
  const u = d.users.find((x) => x.id === id);
  if (!u || u.role === role) return d;
  return logActivity({ ...d, users: d.users.map((x) => (x.id === id ? { ...x, role } : x)) }, "member.added", actorId, `${userName(d, actorId)} changed ${u.name}'s role to ${role}`);
}
export function countAssigned(d: AppData, userId: ID): number {
  return d.tasks.filter((t) => t.assigneeId === userId).length;
}
export function removeMember(d: AppData, id: ID, actorId: ID): AppData {
  const u = d.users.find((x) => x.id === id);
  if (!u) return d;
  const timers = d.timers ? Object.fromEntries(Object.entries(d.timers).filter(([uid]) => uid !== id)) : undefined;
  const out: AppData = {
    ...d,
    users: d.users.filter((x) => x.id !== id),
    projects: d.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id) })),
    tasks: d.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t)),
    notifications: d.notifications.filter((n) => n.userId !== id),
    ...(timers ? { timers } : {}),
  };
  return logActivity(out, "member.removed", actorId, `${userName(d, actorId)} removed ${u.name} from the team`);
}

/* --------------------------------- labels --------------------------------- */

export function createLabel(d: AppData, name: string, color: string, actorId: ID, id: ID = newId("l")): AppData {
  return logActivity({ ...d, labels: [...d.labels, { id, name: name.trim(), color }] }, "label.changed", actorId, `${userName(d, actorId)} created label ${name.trim()}`);
}
export function updateLabel(d: AppData, id: ID, name: string, color: string, actorId: ID): AppData {
  return logActivity({ ...d, labels: d.labels.map((l) => (l.id === id ? { ...l, name: name.trim(), color } : l)) }, "label.changed", actorId, `${userName(d, actorId)} updated label ${name.trim()}`);
}
export const labelUsage = (d: AppData, id: ID): number => d.tasks.filter((t) => t.labelIds.includes(id)).length;
export function deleteLabel(d: AppData, id: ID, actorId: ID): AppData {
  const l = d.labels.find((x) => x.id === id);
  if (!l) return d;
  const out = { ...d, labels: d.labels.filter((x) => x.id !== id), tasks: d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id) } : t)) };
  return logActivity(out, "label.changed", actorId, `${userName(d, actorId)} deleted label ${l.name}`);
}

/* ---------------------------------- time ---------------------------------- */

export function stopTimer(d: AppData, userId: ID): AppData {
  const timer = d.timers?.[userId];
  if (!timer) return d;
  const { [userId]: _removed, ...rest } = d.timers!;
  void _removed;
  const minutes = Math.max(1, Math.round((now().getTime() - new Date(timer.startedAt).getTime()) / 60000));
  const exists = d.tasks.some((t) => t.id === timer.taskId);
  return {
    ...d,
    timers: rest,
    tasks: exists ? d.tasks.map((t) => (t.id === timer.taskId ? { ...t, timeEntries: [...t.timeEntries, { id: newId("e"), userId, startedAt: timer.startedAt, minutes }] } : t)) : d.tasks,
  };
}
export function startTimer(d: AppData, userId: ID, taskId: ID): AppData {
  if (!d.tasks.some((t) => t.id === taskId)) return d;
  const stopped = stopTimer(d, userId);
  return { ...stopped, timers: { ...(stopped.timers ?? {}), [userId]: { taskId, startedAt: nowIso() } } };
}
export function addTimeEntry(d: AppData, taskId: ID, userId: ID, e: { minutes: number; date: ISODate; note?: string }): AppData {
  const [y, m, day] = e.date.split("-").map(Number);
  const startedAt = new Date(y!, m! - 1, day!, 12).toISOString();
  const note = e.note?.trim() || undefined;
  return { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, timeEntries: [...t.timeEntries, { id: newId("e"), userId, startedAt, minutes: e.minutes, ...(note ? { note } : {}) }] } : t)) };
}
export function deleteTimeEntry(d: AppData, taskId: ID, entryId: ID): AppData {
  return { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, timeEntries: t.timeEntries.filter((e) => e.id !== entryId) } : t)) };
}

/* ----------------------------- notifications etc ---------------------------- */

export const markRead = (d: AppData, id: ID): AppData => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
export const markAllRead = (d: AppData, userId: ID): AppData => ({ ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) });
export const updateSettings = (d: AppData, patch: Partial<Settings>): AppData => ({ ...d, settings: { ...d.settings, ...patch } });
export const updateUserProfile = (d: AppData, id: ID, patch: { name?: string; color?: string }): AppData => ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) });
