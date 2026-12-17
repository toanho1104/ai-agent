/** Pure state transitions on AppData. Every function returns a new AppData and never mutates its input. */
import { now, today } from "./clock";
import { uid } from "./id";
import { buildRecurringCopy } from "./recurrence";
import { findMentions } from "./markdown";
import type {
  Activity, ActivityType, AppData, Comment, ID, Label, Notification, Priority, Project, Recurrence, Role, Settings, Subtask, Task, TaskStatus, TimeEntry, User,
} from "./types";

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "review", "done"];
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };

export const taskCode = (data: AppData, t: Task): string => {
  const p = data.projects.find((x) => x.id === t.projectId);
  return `${p?.key ?? "???"}-${t.number}`;
};
const userName = (data: AppData, id: ID | null | undefined) => data.users.find((u) => u.id === id)?.name ?? "Someone";

function log(data: AppData, a: { type: ActivityType; actorId: ID; projectId?: ID | null; taskId?: ID | null; message: string }): AppData {
  const entry: Activity = { id: uid("a"), type: a.type, actorId: a.actorId, projectId: a.projectId ?? null, taskId: a.taskId ?? null, message: a.message, at: now().toISOString() };
  return { ...data, activity: [entry, ...data.activity] };
}

function notify(data: AppData, userId: ID, message: string, href: string): AppData {
  const n: Notification = { id: uid("n"), userId, message, href, read: false, at: now().toISOString() };
  return { ...data, notifications: [n, ...data.notifications] };
}

function mapTask(data: AppData, id: ID, fn: (t: Task) => Task): AppData {
  return { ...data, tasks: data.tasks.map((t) => (t.id === id ? fn(t) : t)) };
}
const touch = (t: Task): Task => ({ ...t, updatedAt: now().toISOString() });

/* ---------------------------------- tasks --------------------------------- */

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

function nextOrder(data: AppData, projectId: ID, status: TaskStatus): number {
  const orders = data.tasks.filter((t) => t.projectId === projectId && t.status === status).map((t) => t.order);
  return orders.length ? Math.max(...orders) + 1 : 0;
}

export function createTask(data: AppData, input: TaskInput, actorId: ID): { data: AppData; task: Task | null } {
  const project = data.projects.find((p) => p.id === input.projectId);
  if (!project || project.status === "archived") return { data, task: null };
  const status = input.status ?? "todo";
  const nowISO = now().toISOString();
  const number = Math.max(0, ...data.tasks.filter((t) => t.projectId === project.id).map((t) => t.number)) + 1;
  const task: Task = {
    id: uid("t"), projectId: project.id, number, title: input.title.trim(), description: input.description ?? "",
    status, priority: input.priority ?? "medium", assigneeId: input.assigneeId ?? null, labelIds: input.labelIds ?? [],
    dueDate: input.dueDate || null, estimateHours: input.estimateHours ?? null, subtasks: [], timeEntries: [],
    recurrence: input.recurrence ?? "none", order: nextOrder(data, project.id, status), createdAt: nowISO, updatedAt: nowISO,
    completedAt: status === "done" ? nowISO : null,
  };
  let next: AppData = { ...data, tasks: [...data.tasks, task] };
  const code = `${project.key}-${number}`;
  next = log(next, { type: "task.created", actorId, projectId: project.id, taskId: task.id, message: `${userName(data, actorId)} created ${code} ${task.title}` });
  if (task.assigneeId && task.assigneeId !== actorId) {
    next = notify(next, task.assigneeId, `${userName(data, actorId)} assigned you ${code}`, `/tasks/${task.id}`);
  }
  return { data: next, task };
}

export type TaskPatch = Partial<Pick<Task, "title" | "description" | "status" | "priority" | "assigneeId" | "labelIds" | "dueDate" | "estimateHours" | "recurrence">>;

export function updateTask(data: AppData, id: ID, patch: TaskPatch, actorId: ID): AppData {
  const old = data.tasks.find((t) => t.id === id);
  if (!old) return data;
  const project = data.projects.find((p) => p.id === old.projectId);
  if (project?.status === "archived") return data;
  const code = taskCode(data, old);
  const nowISO = now().toISOString();
  const statusChanged = patch.status !== undefined && patch.status !== old.status;
  const changed = (Object.keys(patch) as Array<keyof TaskPatch>).filter((k) => JSON.stringify(patch[k]) !== JSON.stringify(old[k]));
  if (!changed.length) return data;
  const updated: Task = touch({ ...old, ...patch });
  if (patch.title !== undefined) updated.title = patch.title.trim();
  if (statusChanged) {
    updated.completedAt = updated.status === "done" ? nowISO : null;
    updated.order = nextOrder(data, old.projectId, updated.status);
  }
  let next = mapTask(data, id, () => updated);
  if (statusChanged) {
    next = log(next, { type: "task.status", actorId, projectId: old.projectId, taskId: id, message: `${userName(data, actorId)} moved ${code} to ${STATUS_LABEL[updated.status]}` });
  }
  const others = changed.filter((k) => k !== "status");
  if (others.length) {
    next = log(next, { type: "task.updated", actorId, projectId: old.projectId, taskId: id, message: `${userName(data, actorId)} updated ${code} (${others.join(", ")})` });
  }
  if (changed.includes("assigneeId") && updated.assigneeId && updated.assigneeId !== actorId) {
    next = notify(next, updated.assigneeId, `${userName(data, actorId)} assigned you ${code}`, `/tasks/${id}`);
  }
  if (statusChanged && updated.status === "done" && updated.recurrence !== "none") {
    next = spawnRecurring(next, updated, actorId);
  }
  return next;
}

function spawnRecurring(data: AppData, done: Task, actorId: ID): AppData {
  const nowISO = now().toISOString();
  const base = buildRecurringCopy(done, today(), nowISO);
  const number = Math.max(0, ...data.tasks.filter((t) => t.projectId === done.projectId).map((t) => t.number)) + 1;
  const copy: Task = { ...base, id: uid("t"), number, order: nextOrder(data, done.projectId, "todo") };
  const code = taskCode(data, copy);
  const next = { ...data, tasks: [...data.tasks, copy] };
  return log(next, { type: "task.created", actorId, projectId: copy.projectId, taskId: copy.id, message: `Recurring task ${code} created for ${copy.dueDate}` });
}

/** Moves a task to `status` at `index` within that column (board drag and drop / keyboard). */
export function moveTask(data: AppData, id: ID, status: TaskStatus, index: number, actorId: ID): AppData {
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return data;
  if (data.projects.find((p) => p.id === task.projectId)?.status === "archived") return data;
  let next = status !== task.status ? updateTask(data, id, { status }, actorId) : data;
  const col = next.tasks.filter((t) => t.projectId === task.projectId && t.status === status && t.id !== id).sort((a, b) => a.order - b.order);
  const moved = next.tasks.find((t) => t.id === id)!;
  col.splice(Math.max(0, Math.min(index, col.length)), 0, moved);
  const orderOf = new Map(col.map((t, i) => [t.id, i]));
  next = { ...next, tasks: next.tasks.map((t) => (orderOf.has(t.id) && t.order !== orderOf.get(t.id) ? { ...t, order: orderOf.get(t.id)! } : t)) };
  return next;
}

export interface RemovedTask { task: Task; comments: Comment[] }

export function deleteTask(data: AppData, id: ID, actorId: ID): { data: AppData; removed: RemovedTask | null } {
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return { data, removed: null };
  const code = taskCode(data, task);
  const comments = data.comments.filter((c) => c.taskId === id);
  let next: AppData = {
    ...data,
    tasks: data.tasks.filter((t) => t.id !== id),
    comments: data.comments.filter((c) => c.taskId !== id),
    timers: data.timers?.filter((t) => t.taskId !== id),
  };
  next = log(next, { type: "task.deleted", actorId, projectId: task.projectId, message: `${userName(data, actorId)} deleted ${code} ${task.title}` });
  return { data: next, removed: { task, comments } };
}

export function restoreTask(data: AppData, removed: RemovedTask): AppData {
  if (data.tasks.some((t) => t.id === removed.task.id)) return data;
  return { ...data, tasks: [...data.tasks, removed.task], comments: [...data.comments, ...removed.comments] };
}

export function bulkUpdate(data: AppData, ids: ID[], patch: TaskPatch, actorId: ID): AppData {
  return ids.reduce((d, id) => updateTask(d, id, patch, actorId), data);
}
export function bulkAddLabel(data: AppData, ids: ID[], labelId: ID, actorId: ID): AppData {
  return ids.reduce((d, id) => {
    const t = d.tasks.find((x) => x.id === id);
    return t && !t.labelIds.includes(labelId) ? updateTask(d, id, { labelIds: [...t.labelIds, labelId] }, actorId) : d;
  }, data);
}
export function bulkDelete(data: AppData, ids: ID[], actorId: ID): { data: AppData; removed: RemovedTask[] } {
  const removed: RemovedTask[] = [];
  let d = data;
  for (const id of ids) {
    const r = deleteTask(d, id, actorId);
    d = r.data;
    if (r.removed) removed.push(r.removed);
  }
  return { data: d, removed };
}

/* -------------------------------- subtasks -------------------------------- */

const mapSubs = (data: AppData, taskId: ID, fn: (s: Subtask[]) => Subtask[]) => mapTask(data, taskId, (t) => touch({ ...t, subtasks: fn(t.subtasks) }));
export const addSubtask = (data: AppData, taskId: ID, title: string): AppData =>
  title.trim() ? mapSubs(data, taskId, (s) => [...s, { id: uid("s"), title: title.trim(), done: false }]) : data;
export const renameSubtask = (data: AppData, taskId: ID, id: ID, title: string): AppData =>
  title.trim() ? mapSubs(data, taskId, (s) => s.map((x) => (x.id === id ? { ...x, title: title.trim() } : x))) : data;
export const toggleSubtask = (data: AppData, taskId: ID, id: ID): AppData => mapSubs(data, taskId, (s) => s.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
export const deleteSubtask = (data: AppData, taskId: ID, id: ID): AppData => mapSubs(data, taskId, (s) => s.filter((x) => x.id !== id));
export const insertSubtask = (data: AppData, taskId: ID, sub: Subtask, index: number): AppData =>
  mapSubs(data, taskId, (s) => (s.some((x) => x.id === sub.id) ? s : [...s.slice(0, index), sub, ...s.slice(index)]));
export function moveSubtask(data: AppData, taskId: ID, id: ID, dir: -1 | 1): AppData {
  return mapSubs(data, taskId, (s) => {
    const i = s.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= s.length) return s;
    const c = [...s];
    [c[i], c[j]] = [c[j]!, c[i]!];
    return c;
  });
}

/* -------------------------------- comments -------------------------------- */

export function addComment(data: AppData, taskId: ID, authorId: ID, body: string): AppData {
  const task = data.tasks.find((t) => t.id === taskId);
  const text = body.trim();
  if (!task || !text) return data;
  const code = taskCode(data, task);
  const c: Comment = { id: uid("c"), taskId, authorId, body: text, createdAt: now().toISOString() };
  let next: AppData = { ...data, comments: [...data.comments, c] };
  next = log(next, { type: "comment.created", actorId: authorId, projectId: task.projectId, taskId, message: `${userName(data, authorId)} commented on ${code}` });
  for (const mentioned of findMentions(text, data.users)) {
    if (mentioned !== authorId) next = notify(next, mentioned, `${userName(data, authorId)} mentioned you on ${code}`, `/tasks/${taskId}`);
  }
  return next;
}
export function deleteComment(data: AppData, id: ID, actorId: ID): { data: AppData; removed: Comment | null } {
  const c = data.comments.find((x) => x.id === id);
  if (!c || c.authorId !== actorId) return { data, removed: null };
  return { data: { ...data, comments: data.comments.filter((x) => x.id !== id) }, removed: c };
}
export function restoreComment(data: AppData, c: Comment): AppData {
  if (data.comments.some((x) => x.id === c.id)) return data;
  return { ...data, comments: [...data.comments, c].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) };
}

/* ------------------------------ time tracking ------------------------------ */

export const timerOf = (data: AppData, userId: ID) => data.timers?.find((t) => t.userId === userId);

export function stopTimer(data: AppData, userId: ID): AppData {
  const tm = timerOf(data, userId);
  if (!tm) return data;
  const minutes = Math.max(1, Math.round((now().getTime() - new Date(tm.startedAt).getTime()) / 60000));
  const entry: TimeEntry = { id: uid("e"), userId, startedAt: tm.startedAt, minutes };
  const next = { ...data, timers: (data.timers ?? []).filter((t) => t.userId !== userId) };
  return mapTask(next, tm.taskId, (t) => touch({ ...t, timeEntries: [...t.timeEntries, entry] }));
}
export function startTimer(data: AppData, taskId: ID, userId: ID): AppData {
  if (!data.tasks.some((t) => t.id === taskId)) return data;
  const stopped = stopTimer(data, userId);
  return { ...stopped, timers: [...(stopped.timers ?? []), { userId, taskId, startedAt: now().toISOString() }] };
}
export function addTimeEntry(data: AppData, taskId: ID, entry: { userId: ID; minutes: number; date: string; note?: string }): AppData {
  if (!(entry.minutes > 0)) return data;
  const e: TimeEntry = { id: uid("e"), userId: entry.userId, startedAt: new Date(`${entry.date}T09:00:00`).toISOString(), minutes: Math.round(entry.minutes), note: entry.note?.trim() || undefined };
  return mapTask(data, taskId, (t) => touch({ ...t, timeEntries: [...t.timeEntries, e] }));
}
export const deleteTimeEntry = (data: AppData, taskId: ID, id: ID): AppData => mapTask(data, taskId, (t) => touch({ ...t, timeEntries: t.timeEntries.filter((e) => e.id !== id) }));

/* -------------------------------- projects -------------------------------- */

export interface ProjectInput { name: string; key: string; description: string; color: string; memberIds: ID[] }

export function createProject(data: AppData, input: ProjectInput, actorId: ID): { data: AppData; project: Project } {
  const project: Project = { id: uid("p"), ...input, name: input.name.trim(), status: "active", createdAt: now().toISOString() };
  const next = log({ ...data, projects: [...data.projects, project] }, { type: "project.created", actorId, projectId: project.id, message: `${userName(data, actorId)} created project ${project.name}` });
  return { data: next, project };
}
export function updateProject(data: AppData, id: ID, input: ProjectInput, actorId: ID): AppData {
  const next = { ...data, projects: data.projects.map((p) => (p.id === id ? { ...p, ...input, name: input.name.trim() } : p)) };
  return log(next, { type: "project.updated", actorId, projectId: id, message: `${userName(data, actorId)} updated project ${input.name.trim()}` });
}
export function setProjectArchived(data: AppData, id: ID, archived: boolean, actorId: ID): AppData {
  const p = data.projects.find((x) => x.id === id);
  if (!p) return data;
  const next = { ...data, projects: data.projects.map((x) => (x.id === id ? { ...x, status: archived ? ("archived" as const) : ("active" as const) } : x)) };
  return log(next, { type: "project.archived", actorId, projectId: id, message: `${userName(data, actorId)} ${archived ? "archived" : "unarchived"} project ${p.name}` });
}

/* --------------------------------- labels ---------------------------------- */

export function createLabel(data: AppData, name: string, color: string, actorId: ID): AppData {
  const l: Label = { id: uid("l"), name: name.trim(), color };
  return log({ ...data, labels: [...data.labels, l] }, { type: "label.changed", actorId, message: `${userName(data, actorId)} created label ${l.name}` });
}
export function updateLabel(data: AppData, id: ID, name: string, color: string, actorId: ID): AppData {
  return log({ ...data, labels: data.labels.map((l) => (l.id === id ? { ...l, name: name.trim(), color } : l)) }, { type: "label.changed", actorId, message: `${userName(data, actorId)} updated label ${name.trim()}` });
}
export const labelUsage = (data: AppData, id: ID): number => data.tasks.filter((t) => t.labelIds.includes(id)).length;
export function deleteLabel(data: AppData, id: ID, actorId: ID): AppData {
  const l = data.labels.find((x) => x.id === id);
  if (!l) return data;
  const next = { ...data, labels: data.labels.filter((x) => x.id !== id), tasks: data.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id) } : t)) };
  return log(next, { type: "label.changed", actorId, message: `${userName(data, actorId)} deleted label ${l.name}` });
}

/* ---------------------------------- team ----------------------------------- */

export function addMember(data: AppData, input: { name: string; email: string; role: Role; color: string }, actorId: ID): AppData {
  const u: User = { id: uid("u"), name: input.name.trim(), email: input.email.trim(), role: input.role, color: input.color };
  return log({ ...data, users: [...data.users, u] }, { type: "member.added", actorId, message: `${userName(data, actorId)} added ${u.name} to the team` });
}
export function changeRole(data: AppData, userId: ID, role: Role, actorId: ID): { data: AppData; error?: string } {
  const u = data.users.find((x) => x.id === userId);
  if (!u) return { data };
  if (u.role === "owner" && role !== "owner" && data.users.filter((x) => x.role === "owner").length <= 1) return { data, error: "There must always be at least one owner." };
  const next = { ...data, users: data.users.map((x) => (x.id === userId ? { ...x, role } : x)) };
  return { data: log(next, { type: "member.added", actorId, message: `${userName(data, actorId)} changed ${u.name}'s role to ${role}` }) };
}
export function removeMember(data: AppData, userId: ID, actorId: ID): { data: AppData; error?: string } {
  const u = data.users.find((x) => x.id === userId);
  if (!u) return { data };
  if (userId === actorId) return { data, error: "You can't remove yourself." };
  if (u.role === "owner" && data.users.filter((x) => x.role === "owner").length <= 1) return { data, error: "There must always be at least one owner." };
  const next: AppData = {
    ...data,
    users: data.users.filter((x) => x.id !== userId),
    projects: data.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== userId) })),
    tasks: data.tasks.map((t) => (t.assigneeId === userId ? { ...t, assigneeId: null } : t)),
    notifications: data.notifications.filter((n) => n.userId !== userId),
    timers: data.timers?.filter((t) => t.userId !== userId),
  };
  return { data: log(next, { type: "member.removed", actorId, message: `${userName(data, actorId)} removed ${u.name} from the team` }) };
}

/* ------------------------------ settings / misc ----------------------------- */

export const updateSettings = (data: AppData, patch: Partial<Settings>): AppData => ({ ...data, settings: { ...data.settings, ...patch } });
export const updateUser = (data: AppData, id: ID, patch: Partial<Pick<User, "name" | "color">>): AppData => ({ ...data, users: data.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) });
export const markNotificationRead = (data: AppData, id: ID): AppData => ({ ...data, notifications: data.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
export const markAllRead = (data: AppData, userId: ID): AppData => ({ ...data, notifications: data.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) });
