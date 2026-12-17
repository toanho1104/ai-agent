import type { Activity, ActivityType, AppData, Comment, ID, Label, Notification, Project, Role, Subtask, Task, TaskStatus, TimeEntry, User } from "./types";
import { LABEL_COLORS } from "./types";
import { toISODate } from "./dates";
import { uid } from "./id";
import { makeRecurringCopy } from "./recurrence";
import { findMentions } from "./markdown";
import { STATUS_LABEL, taskCode } from "./filters";

export interface Ctx { now: Date; actorId: ID }

const iso = (c: Ctx) => c.now.toISOString();
const actorName = (d: AppData, c: Ctx) => d.users.find((u) => u.id === c.actorId)?.name ?? "Someone";

function log(d: AppData, c: Ctx, type: ActivityType, message: string, projectId: ID | null, taskId: ID | null): AppData {
  const a: Activity = { id: uid("a"), type, actorId: c.actorId, projectId, taskId, message: `${actorName(d, c)} ${message}`, at: iso(c) };
  return { ...d, activity: [a, ...d.activity] };
}
function notify(d: AppData, c: Ctx, userId: ID, message: string, href: string): AppData {
  const n: Notification = { id: uid("n"), userId, message, href, read: false, at: iso(c) };
  return { ...d, notifications: [n, ...d.notifications] };
}
const code = (d: AppData, t: Task) => taskCode(t, d.projects);

/* ---------------- tasks ---------------- */

export type TaskInput = Partial<Omit<Task, "id" | "number" | "createdAt" | "updatedAt" | "completedAt" | "order">> & { projectId: ID; title: string };

export function createTask(d: AppData, input: TaskInput, c: Ctx): { data: AppData; task: Task } {
  const inProject = d.tasks.filter((t) => t.projectId === input.projectId);
  const number = inProject.reduce((m, t) => Math.max(m, t.number), 0) + 1;
  const status = input.status ?? "todo";
  const order = d.tasks.filter((t) => t.projectId === input.projectId && t.status === status).reduce((m, t) => Math.max(m, t.order), -1) + 1;
  const task: Task = {
    description: "", priority: "medium", assigneeId: null, labelIds: [], dueDate: null, estimateHours: null, subtasks: [], timeEntries: [], recurrence: "none",
    ...input, status, id: uid("t"), number, order, createdAt: iso(c), updatedAt: iso(c), completedAt: status === "done" ? iso(c) : null,
  };
  let data: AppData = { ...d, tasks: [...d.tasks, task] };
  data = log(data, c, "task.created", `created ${code(data, task)} ${task.title}`, task.projectId, task.id);
  if (task.assigneeId && task.assigneeId !== c.actorId) data = notify(data, c, task.assigneeId, `${actorName(d, c)} assigned you ${code(data, task)}`, `/tasks/${task.id}`);
  return { data, task };
}

export type TaskPatch = Partial<Omit<Task, "id" | "number" | "createdAt">>;

/** Applies a patch; handles completion, recurrence, assignment notifications and activity. */
export function updateTask(d: AppData, id: ID, patch: TaskPatch, c: Ctx): AppData {
  const old = d.tasks.find((t) => t.id === id);
  if (!old) return d;
  const next: Task = { ...old, ...patch, updatedAt: iso(c) };
  if (patch.status && patch.status !== old.status) {
    next.completedAt = patch.status === "done" ? iso(c) : null;
    if (patch.order === undefined) next.order = d.tasks.filter((t) => t.projectId === old.projectId && t.status === patch.status && t.id !== id).reduce((m, t) => Math.max(m, t.order), -1) + 1;
  }
  let data: AppData = { ...d, tasks: d.tasks.map((t) => (t.id === id ? next : t)) };
  const tc = code(data, next);
  if (patch.status && patch.status !== old.status) {
    data = log(data, c, "task.status", `moved ${tc} to ${STATUS_LABEL[patch.status]}`, next.projectId, id);
    if (patch.status === "done" && old.recurrence !== "none") {
      const number = data.tasks.filter((t) => t.projectId === old.projectId).reduce((m, t) => Math.max(m, t.number), 0) + 1;
      const copy = makeRecurringCopy({ ...next, status: "done" }, toISODate(c.now), number, iso(c));
      copy.order = data.tasks.filter((t) => t.projectId === old.projectId && t.status === "todo").reduce((m, t) => Math.max(m, t.order), -1) + 1;
      data = { ...data, tasks: [...data.tasks, copy] };
      data = log(data, c, "task.created", `created recurring copy ${code(data, copy)}`, copy.projectId, copy.id);
    }
  }
  const changed = (Object.keys(patch) as string[]).filter((k) => !["status", "order", "updatedAt", "completedAt", "subtasks", "timeEntries"].includes(k) && JSON.stringify((patch as Record<string, unknown>)[k]) !== JSON.stringify((old as unknown as Record<string, unknown>)[k]));
  if (changed.length) data = log(data, c, "task.updated", `updated ${tc} (${changed.join(", ")})`, next.projectId, id);
  if (patch.assigneeId && patch.assigneeId !== old.assigneeId && patch.assigneeId !== c.actorId) {
    data = notify(data, c, patch.assigneeId, `${actorName(d, c)} assigned you ${tc}`, `/tasks/${id}`);
  }
  return data;
}

export function deleteTask(d: AppData, id: ID, c: Ctx): { data: AppData; removed: { task: Task; comments: Comment[]; timers: NonNullable<AppData["timers"]> } | null } {
  const task = d.tasks.find((t) => t.id === id);
  if (!task) return { data: d, removed: null };
  const comments = d.comments.filter((x) => x.taskId === id);
  const timers = (d.timers ?? []).filter((t) => t.taskId === id);
  let data: AppData = { ...d, tasks: d.tasks.filter((t) => t.id !== id), comments: d.comments.filter((x) => x.taskId !== id), timers: (d.timers ?? []).filter((t) => t.taskId !== id) };
  data = log(data, c, "task.deleted", `deleted ${code(d, task)} ${task.title}`, task.projectId, null);
  return { data, removed: { task, comments, timers } };
}
export function restoreTask(d: AppData, r: { task: Task; comments: Comment[]; timers: NonNullable<AppData["timers"]> }): AppData {
  if (d.tasks.some((t) => t.id === r.task.id)) return d;
  return { ...d, tasks: [...d.tasks, r.task], comments: [...d.comments, ...r.comments], timers: [...(d.timers ?? []), ...r.timers] };
}

/** Moves a task to a status column at a given index, renumbering `order` in affected columns. */
export function moveTask(d: AppData, id: ID, status: TaskStatus, index: number, c: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return d;
  const col = d.tasks.filter((x) => x.projectId === t.projectId && x.status === status && x.id !== id).sort((a, b) => a.order - b.order);
  const at = Math.max(0, Math.min(index, col.length));
  const ids = [...col.map((x) => x.id)];
  ids.splice(at, 0, id);
  let data = d;
  if (t.status !== status) data = updateTask(data, id, { status }, c);
  const orderOf = new Map(ids.map((x, i) => [x, i]));
  return { ...data, tasks: data.tasks.map((x) => (orderOf.has(x.id) ? { ...x, order: orderOf.get(x.id)! } : x)) };
}

/* ---------------- subtasks ---------------- */

const withTask = (d: AppData, id: ID, fn: (t: Task) => Task): AppData => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? fn(t) : t)) });
export function addSubtask(d: AppData, taskId: ID, title: string): AppData {
  return withTask(d, taskId, (t) => ({ ...t, subtasks: [...t.subtasks, { id: uid("s"), title, done: false }] }));
}
export function updateSubtask(d: AppData, taskId: ID, sid: ID, patch: Partial<Subtask>): AppData {
  return withTask(d, taskId, (t) => ({ ...t, subtasks: t.subtasks.map((s) => (s.id === sid ? { ...s, ...patch } : s)) }));
}
export function removeSubtask(d: AppData, taskId: ID, sid: ID): { data: AppData; index: number; subtask: Subtask | null } {
  const t = d.tasks.find((x) => x.id === taskId);
  const index = t?.subtasks.findIndex((s) => s.id === sid) ?? -1;
  if (!t || index < 0) return { data: d, index, subtask: null };
  return { data: withTask(d, taskId, (x) => ({ ...x, subtasks: x.subtasks.filter((s) => s.id !== sid) })), index, subtask: t.subtasks[index]! };
}
export function insertSubtask(d: AppData, taskId: ID, subtask: Subtask, index: number): AppData {
  return withTask(d, taskId, (t) => {
    if (t.subtasks.some((s) => s.id === subtask.id)) return t;
    const subtasks = [...t.subtasks];
    subtasks.splice(Math.min(index, subtasks.length), 0, subtask);
    return { ...t, subtasks };
  });
}
export function moveSubtask(d: AppData, taskId: ID, sid: ID, delta: -1 | 1): AppData {
  return withTask(d, taskId, (t) => {
    const i = t.subtasks.findIndex((s) => s.id === sid);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= t.subtasks.length) return t;
    const subtasks = [...t.subtasks];
    [subtasks[i], subtasks[j]] = [subtasks[j]!, subtasks[i]!];
    return { ...t, subtasks };
  });
}

/* ---------------- comments ---------------- */

export function addComment(d: AppData, taskId: ID, body: string, c: Ctx): AppData {
  const t = d.tasks.find((x) => x.id === taskId);
  if (!t) return d;
  const comment: Comment = { id: uid("c"), taskId, authorId: c.actorId, body, createdAt: iso(c) };
  let data: AppData = { ...d, comments: [...d.comments, comment] };
  data = log(data, c, "comment.created", `commented on ${code(data, t)}`, t.projectId, taskId);
  for (const u of findMentions(body, d.users)) {
    if (u.id !== c.actorId) data = notify(data, c, u.id, `${actorName(d, c)} mentioned you on ${code(data, t)}`, `/tasks/${taskId}`);
  }
  return data;
}
export function deleteComment(d: AppData, id: ID): { data: AppData; comment: Comment | null } {
  const comment = d.comments.find((x) => x.id === id) ?? null;
  return { data: { ...d, comments: d.comments.filter((x) => x.id !== id) }, comment };
}
export function restoreComment(d: AppData, comment: Comment): AppData {
  return d.comments.some((x) => x.id === comment.id) ? d : { ...d, comments: [...d.comments, comment] };
}

/* ---------------- time tracking ---------------- */

export function addTimeEntry(d: AppData, taskId: ID, entry: Omit<TimeEntry, "id">): AppData {
  return withTask(d, taskId, (t) => ({ ...t, timeEntries: [...t.timeEntries, { ...entry, id: uid("e") }] }));
}
export function removeTimeEntry(d: AppData, taskId: ID, entryId: ID): AppData {
  return withTask(d, taskId, (t) => ({ ...t, timeEntries: t.timeEntries.filter((e) => e.id !== entryId) }));
}
export function stopTimer(d: AppData, userId: ID, now: Date): AppData {
  const timer = (d.timers ?? []).find((t) => t.userId === userId);
  if (!timer) return d;
  const minutes = Math.max(1, Math.round((now.getTime() - new Date(timer.startedAt).getTime()) / 60000));
  const data = addTimeEntry(d, timer.taskId, { userId, startedAt: timer.startedAt, minutes, note: "Timer" });
  return { ...data, timers: (d.timers ?? []).filter((t) => t.userId !== userId) };
}
/** Starts a timer; any timer already running for that user is stopped and logged first. */
export function startTimer(d: AppData, userId: ID, taskId: ID, now: Date): AppData {
  const data = stopTimer(d, userId, now);
  return { ...data, timers: [...(data.timers ?? []), { userId, taskId, startedAt: now.toISOString() }] };
}

/* ---------------- projects ---------------- */

export interface ProjectInput { name: string; key: string; description: string; color: string; memberIds: ID[] }
export function validateProject(d: AppData, input: ProjectInput, editingId?: ID): Partial<Record<keyof ProjectInput, string>> {
  const e: Partial<Record<keyof ProjectInput, string>> = {};
  const name = input.name.trim();
  if (!name) e.name = "Name is required";
  else if (name.length > 60) e.name = "Name must be 60 characters or fewer";
  if (!/^[A-Z]{2,5}$/.test(input.key)) e.key = "Key must be 2–5 uppercase letters";
  else if (d.projects.some((p) => p.key === input.key && p.id !== editingId)) e.key = "Key is already used by another project";
  if (!(LABEL_COLORS as readonly string[]).includes(input.color)) e.color = "Pick a color";
  return e;
}
export function createProject(d: AppData, input: ProjectInput, c: Ctx): { data: AppData; project: Project } {
  const project: Project = { id: uid("p"), ...input, name: input.name.trim(), status: "active", createdAt: iso(c) };
  const data = log({ ...d, projects: [...d.projects, project] }, c, "project.created", `created project ${project.name}`, project.id, null);
  return { data, project };
}
export function updateProject(d: AppData, id: ID, input: ProjectInput, c: Ctx): AppData {
  const data = { ...d, projects: d.projects.map((p) => (p.id === id ? { ...p, ...input, name: input.name.trim() } : p)) };
  return log(data, c, "project.updated", `updated project ${input.name.trim()}`, id, null);
}
export function setProjectArchived(d: AppData, id: ID, archived: boolean, c: Ctx): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const data = { ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, status: archived ? ("archived" as const) : ("active" as const) } : x)) };
  return log(data, c, "project.archived", `${archived ? "archived" : "unarchived"} project ${p.name}`, id, null);
}

/* ---------------- labels ---------------- */

export function validateLabelName(d: AppData, name: string, editingId?: ID): string | null {
  const n = name.trim();
  if (!n) return "Name is required";
  if (n.length > 24) return "Name must be 24 characters or fewer";
  if (d.labels.some((l) => l.name.toLowerCase() === n.toLowerCase() && l.id !== editingId)) return "A label with this name already exists";
  return null;
}
export function createLabel(d: AppData, name: string, color: string, c: Ctx): AppData {
  const l: Label = { id: uid("l"), name: name.trim(), color };
  return log({ ...d, labels: [...d.labels, l] }, c, "label.changed", `created label ${l.name}`, null, null);
}
export function updateLabel(d: AppData, id: ID, patch: Partial<Pick<Label, "name" | "color">>, c: Ctx): AppData {
  const data = { ...d, labels: d.labels.map((l) => (l.id === id ? { ...l, ...patch, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) } : l)) };
  return log(data, c, "label.changed", `updated label ${patch.name?.trim() ?? d.labels.find((l) => l.id === id)?.name ?? ""}`, null, null);
}
export const labelUsage = (d: AppData, id: ID) => d.tasks.filter((t) => t.labelIds.includes(id)).length;
export function deleteLabel(d: AppData, id: ID, c: Ctx): AppData {
  const l = d.labels.find((x) => x.id === id);
  const data = { ...d, labels: d.labels.filter((x) => x.id !== id), tasks: d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id) } : t)) };
  return log(data, c, "label.changed", `deleted label ${l?.name ?? ""}`, null, null);
}

/* ---------------- team ---------------- */

export function validateMember(d: AppData, input: { name: string; email: string }): { name?: string; email?: string } {
  const e: { name?: string; email?: string } = {};
  if (!input.name.trim()) e.name = "Name is required";
  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email";
  else if (d.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) e.email = "Email is already used";
  return e;
}
export function addMember(d: AppData, input: { name: string; email: string; role: Role }, c: Ctx): AppData {
  const user: User = { id: uid("u"), name: input.name.trim(), email: input.email.trim(), role: input.role, color: LABEL_COLORS[d.users.length % LABEL_COLORS.length]! };
  return log({ ...d, users: [...d.users, user] }, c, "member.added", `added member ${user.name}`, null, null);
}
/** Returns null when the change is not allowed (would leave no owner). */
export function changeRole(d: AppData, id: ID, role: Role, c: Ctx): AppData | null {
  const u = d.users.find((x) => x.id === id);
  if (!u) return d;
  if (u.role === "owner" && role !== "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return null;
  return log({ ...d, users: d.users.map((x) => (x.id === id ? { ...x, role } : x)) }, c, "member.added", `changed ${u.name}'s role to ${role}`, null, null);
}
export function assignedCount(d: AppData, id: ID) { return d.tasks.filter((t) => t.assigneeId === id).length; }
export function removeMember(d: AppData, id: ID, c: Ctx): AppData | null {
  const u = d.users.find((x) => x.id === id);
  if (!u || id === c.actorId) return null;
  if (u.role === "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return null;
  const data: AppData = {
    ...d,
    users: d.users.filter((x) => x.id !== id),
    projects: d.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id) })),
    tasks: d.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t)),
    timers: (d.timers ?? []).filter((t) => t.userId !== id),
    notifications: d.notifications.filter((n) => n.userId !== id),
  };
  return log(data, c, "member.removed", `removed member ${u.name}`, null, null);
}

/* ---------------- notifications ---------------- */

export function markNotificationRead(d: AppData, id: ID): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) };
}
export function markAllRead(d: AppData, userId: ID): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) };
}
