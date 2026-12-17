import { toISODate } from "./dates";
import { newId } from "./ids";
import { extractMentions } from "./mentions";
import { buildRecurringCopy } from "./recurrence";
import type {
  Activity, ActivityType, AppData, Comment, ID, ISODate, Label, Notification, Priority, Project,
  Recurrence, Role, RunningTimer, Settings, Subtask, Task, TaskStatus, TimeEntry, User,
} from "./types";
import { LABEL_COLORS } from "./types";
import { validateLabelName, validateMember, validateProjectInput, validateTaskInput } from "./validate";

export type Ctx = { actorId: ID; now: Date };

export type TaskInput = {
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
};

export type TaskPatch = Partial<Pick<Task, "title" | "description" | "status" | "priority" | "assigneeId" | "labelIds" | "dueDate" | "estimateHours" | "recurrence">>;

const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };

// ---------- helpers ----------

function firstError(errors: Record<string, string>): string | null {
  const v = Object.values(errors)[0];
  return v ?? null;
}
function actorName(d: AppData, id: ID): string {
  return d.users.find((u) => u.id === id)?.name ?? "Someone";
}
function codeOf(d: AppData, t: Task): string {
  const p = d.projects.find((x) => x.id === t.projectId);
  return `${p?.key ?? "?"}-${t.number}`;
}
function mkActivity(d: AppData, ctx: Ctx, type: ActivityType, message: string, projectId: ID | null, taskId: ID | null): Activity {
  void d;
  return { id: newId("a"), type, actorId: ctx.actorId, projectId, taskId, message, at: ctx.now.toISOString() };
}
function mkNotification(userId: ID, message: string, href: string, ctx: Ctx): Notification {
  return { id: newId("n"), userId, message, href, read: false, at: ctx.now.toISOString() };
}
function mapTask(d: AppData, id: ID, fn: (t: Task) => Task): AppData {
  if (!d.tasks.some((t) => t.id === id)) throw new Error("Task not found");
  return { ...d, tasks: d.tasks.map((t) => (t.id === id ? fn(t) : t)) };
}
function getTask(d: AppData, id: ID): Task {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) throw new Error("Task not found");
  return t;
}
function columnEnd(tasks: Task[], projectId: ID, status: TaskStatus): number {
  const orders = tasks.filter((t) => t.projectId === projectId && t.status === status).map((t) => t.order);
  return orders.length ? Math.max(...orders) + 1 : 0;
}
function nextNumber(tasks: Task[], projectId: ID): number {
  return Math.max(0, ...tasks.filter((t) => t.projectId === projectId).map((t) => t.number)) + 1;
}
/** Re-numbers `order` to 0..n for one column, keeping relative order. */
function renumberColumn(tasks: Task[], projectId: ID, status: TaskStatus): Task[] {
  const ids = tasks
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => t.projectId === projectId && t.status === status)
    .sort((a, b) => a.t.order - b.t.order || a.i - b.i)
    .map(({ t }) => t.id);
  return tasks.map((t) => (ids.includes(t.id) ? { ...t, order: ids.indexOf(t.id) } : t));
}
/** Archived projects are read-only: every task, subtask, comment and time write goes through this. */
function assertWritable(d: AppData, projectId: ID): void {
  if (d.projects.find((p) => p.id === projectId)?.status === "archived") throw new Error("Project is archived and read-only");
}
function fmtMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const r = min % 60;
  return h && r ? `${h}h ${r}m` : h ? `${h}h` : `${r}m`;
}
/** Applies `fn` to a task's subtasks/time entries, bumps updatedAt and logs a task.updated entry. */
function touchTask(d: AppData, taskId: ID, ctx: Ctx, message: (who: string, code: string, t: Task) => string, fn: (t: Task) => Task): AppData {
  const old = getTask(d, taskId);
  assertWritable(d, old.projectId);
  const next = fn(old);
  if (next === old) return d;
  const msg = message(actorName(d, ctx.actorId), codeOf(d, old), old);
  return {
    ...d,
    tasks: d.tasks.map((t) => (t.id === taskId ? { ...next, updatedAt: ctx.now.toISOString() } : t)),
    activity: [...d.activity, mkActivity(d, ctx, "task.updated", msg, old.projectId, taskId)],
  };
}

function requireManager(d: AppData, ctx: Ctx): void {
  const actor = d.users.find((u) => u.id === ctx.actorId);
  if (!actor || !canManageMembers(actor)) throw new Error("Only owners and admins can manage members");
}
function ownerCount(d: AppData): number {
  return d.users.filter((u) => u.role === "owner").length;
}

// ---------- tasks ----------

export function createTask(d: AppData, input: TaskInput, ctx: Ctx): { data: AppData; task: Task } {
  const project = d.projects.find((p) => p.id === input.projectId);
  if (project?.status === "archived") throw new Error("This project is archived and read-only");
  const err = firstError(validateTaskInput(d, input));
  if (err) throw new Error(err);
  const nowIso = ctx.now.toISOString();
  const status = input.status ?? "todo";
  const task: Task = {
    id: newId("t"),
    projectId: input.projectId,
    number: nextNumber(d.tasks, input.projectId),
    title: input.title.trim(),
    description: input.description ?? "",
    status,
    priority: input.priority ?? "medium",
    assigneeId: input.assigneeId ?? null,
    labelIds: [...(input.labelIds ?? [])],
    dueDate: input.dueDate ?? null,
    estimateHours: input.estimateHours ?? null,
    subtasks: [],
    timeEntries: [],
    recurrence: input.recurrence ?? "none",
    order: columnEnd(d.tasks, input.projectId, status),
    createdAt: nowIso,
    updatedAt: nowIso,
    completedAt: status === "done" ? nowIso : null,
  };
  const code = codeOf(d, task);
  const notifications = [...d.notifications];
  if (task.assigneeId && task.assigneeId !== ctx.actorId) {
    notifications.push(mkNotification(task.assigneeId, `${actorName(d, ctx.actorId)} assigned you ${code}`, `/tasks/${task.id}`, ctx));
  }
  const data: AppData = {
    ...d,
    tasks: [...d.tasks, task],
    notifications,
    activity: [...d.activity, mkActivity(d, ctx, "task.created", `${actorName(d, ctx.actorId)} created ${code}`, task.projectId, task.id)],
  };
  return { data, task };
}

export function updateTask(d: AppData, id: ID, patch: TaskPatch, ctx: Ctx): AppData {
  const old = getTask(d, id);
  assertWritable(d, old.projectId);
  const nowIso = ctx.now.toISOString();
  const changed = (Object.keys(patch) as Array<keyof TaskPatch>).filter((k) => {
    const a = old[k];
    const b = patch[k];
    return b !== undefined && JSON.stringify(a) !== JSON.stringify(b);
  });
  if (changed.length === 0) return d;
  if (changed.includes("assigneeId") && patch.assigneeId) {
    const project = d.projects.find((p) => p.id === old.projectId);
    if (!project?.memberIds.includes(patch.assigneeId)) throw new Error("Assignee must be a member of the project");
  }

  const statusChanged = changed.includes("status");
  const updated: Task = { ...old, ...patch, labelIds: patch.labelIds ? [...patch.labelIds] : old.labelIds, updatedAt: nowIso };
  if (statusChanged) {
    updated.order = columnEnd(d.tasks.filter((t) => t.id !== id), old.projectId, updated.status);
    updated.completedAt = updated.status === "done" ? nowIso : null;
  }
  const who = actorName(d, ctx.actorId);
  const code = codeOf(d, old);
  let tasks = d.tasks.map((t) => (t.id === id ? updated : t));
  const activity = [...d.activity];
  const notifications = [...d.notifications];

  if (statusChanged) {
    activity.push(mkActivity(d, ctx, "task.status", `${who} moved ${code} to ${STATUS_LABEL[updated.status]}`, old.projectId, id));
  }
  if (changed.some((k) => k !== "status")) {
    activity.push(mkActivity(d, ctx, "task.updated", `${who} updated ${code}`, old.projectId, id));
  }
  if (changed.includes("assigneeId") && updated.assigneeId && updated.assigneeId !== ctx.actorId) {
    notifications.push(mkNotification(updated.assigneeId, `${who} assigned you ${code}`, `/tasks/${id}`, ctx));
  }
  if (statusChanged && updated.status === "done" && updated.recurrence !== "none") {
    assertWritable(d, old.projectId);
    const copy = buildRecurringCopy(updated, {
      id: newId("t"),
      number: nextNumber(tasks, old.projectId),
      today: toISODate(ctx.now),
      nowIso,
    });
    copy.order = columnEnd(tasks, old.projectId, "todo");
    tasks = [...tasks, copy];
    activity.push(mkActivity(d, ctx, "task.created", `${who} created ${codeOf(d, copy)} (recurring)`, copy.projectId, copy.id));
  }
  return { ...d, tasks, activity, notifications };
}

export function moveTask(d: AppData, id: ID, status: TaskStatus, index: number, ctx: Ctx): AppData {
  const old = getTask(d, id);
  assertWritable(d, old.projectId);
  const from = old.status;
  const next = from === status ? d : updateTask(d, id, { status }, ctx);
  const moved = getTask(next, id);
  const dest = next.tasks
    .filter((t) => t.projectId === moved.projectId && t.status === status && t.id !== id)
    .sort((a, b) => a.order - b.order);
  const at = Math.max(0, Math.min(Math.trunc(index) || 0, dest.length));
  const ordered = [...dest.slice(0, at), moved, ...dest.slice(at)].map((t) => t.id);
  let tasks = next.tasks.map((t) => (ordered.includes(t.id) ? { ...t, order: ordered.indexOf(t.id) } : t));
  if (from !== status) tasks = renumberColumn(tasks, old.projectId, from);
  return { ...next, tasks };
}

export type RemovedTask = {
  task: Task;
  comments: Comment[];
  /** Original positions (in `data.comments`, ascending) of `comments`. */
  commentIndexes?: number[];
  /** Original position in `data.tasks`. */
  index?: number;
  /** Running timers dropped with the task, with their original positions. */
  timers?: Array<{ timer: RunningTimer; index: number }>;
};
export type RemovedComment = Comment & { index?: number };

function insertAt<T>(list: T[], item: T, index: number | undefined): T[] {
  const at = index === undefined ? list.length : Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, at), item, ...list.slice(at)];
}

export function deleteTask(d: AppData, id: ID, ctx: Ctx): { data: AppData; removed: RemovedTask } {
  const task = getTask(d, id);
  assertWritable(d, task.projectId);
  const commentIndexes: number[] = [];
  d.comments.forEach((c, i) => { if (c.taskId === id) commentIndexes.push(i); });
  const comments = commentIndexes.map((i) => d.comments[i]!);
  const timers: Array<{ timer: RunningTimer; index: number }> = [];
  (d.timers ?? []).forEach((timer, index) => { if (timer.taskId === id) timers.push({ timer, index }); });
  const data: AppData = {
    ...d,
    tasks: d.tasks.filter((t) => t.id !== id),
    comments: d.comments.filter((c) => c.taskId !== id),
    activity: [
      ...d.activity,
      mkActivity(d, ctx, "task.deleted", `${actorName(d, ctx.actorId)} deleted ${codeOf(d, task)}`, task.projectId, null),
    ],
    ...(d.timers ? { timers: d.timers.filter((t) => t.taskId !== id) } : {}),
  };
  return { data, removed: { task, comments, commentIndexes, index: d.tasks.findIndex((t) => t.id === id), timers } };
}

export function restoreTask(d: AppData, removed: RemovedTask): AppData {
  if (d.tasks.some((t) => t.id === removed.task.id)) return d;
  let comments = d.comments;
  removed.comments.forEach((c, i) => {
    if (!comments.some((x) => x.id === c.id)) comments = insertAt(comments, c, removed.commentIndexes?.[i]);
  });
  let timers = d.timers;
  for (const { timer, index } of removed.timers ?? []) {
    const cur = timers ?? [];
    if (!cur.some((t) => t.userId === timer.userId)) timers = insertAt(cur, timer, index);
  }
  return {
    ...d,
    tasks: insertAt(d.tasks, removed.task, removed.index),
    comments,
    ...(timers ? { timers } : {}),
  };
}

// ---------- subtasks ----------

function cleanTitle(title: string): string {
  const t = title.trim();
  if (!t) throw new Error("Title is required");
  return t;
}
const subtaskTitle = (t: Task, subId: ID): string => t.subtasks.find((x) => x.id === subId)?.title ?? "";

export function addSubtask(d: AppData, taskId: ID, title: string, ctx: Ctx): AppData {
  const t = cleanTitle(title);
  return touchTask(d, taskId, ctx, (who, code) => `${who} added subtask '${t}' on ${code}`, (task) => ({ ...task, subtasks: [...task.subtasks, { id: newId("s"), title: t, done: false }] }));
}
export function renameSubtask(d: AppData, taskId: ID, subId: ID, title: string, ctx: Ctx): AppData {
  const t = cleanTitle(title);
  return touchTask(d, taskId, ctx, (who, code, old) => `${who} renamed subtask '${subtaskTitle(old, subId)}' to '${t}' on ${code}`, (task) =>
    task.subtasks.some((x) => x.id === subId && x.title !== t) ? { ...task, subtasks: task.subtasks.map((x) => (x.id === subId ? { ...x, title: t } : x)) } : task);
}
export function toggleSubtask(d: AppData, taskId: ID, subId: ID, ctx: Ctx): AppData {
  return touchTask(
    d, taskId, ctx,
    (who, code, old) => `${who} ${old.subtasks.find((x) => x.id === subId)?.done ? "reopened" : "completed"} subtask '${subtaskTitle(old, subId)}' on ${code}`,
    (task) => (task.subtasks.some((x) => x.id === subId) ? { ...task, subtasks: task.subtasks.map((x) => (x.id === subId ? { ...x, done: !x.done } : x)) } : task),
  );
}
export function moveSubtask(d: AppData, taskId: ID, subId: ID, dir: -1 | 1, ctx: Ctx): AppData {
  return touchTask(d, taskId, ctx, (who, code) => `${who} reordered subtasks on ${code}`, (task) => {
    const s = task.subtasks;
    const i = s.findIndex((x) => x.id === subId);
    const j = i + dir;
    if (i === -1 || j < 0 || j >= s.length) return task;
    const copy = [...s];
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    return { ...task, subtasks: copy };
  });
}
export function deleteSubtask(d: AppData, taskId: ID, subId: ID, ctx: Ctx): { data: AppData; removed: { subtask: Subtask; index: number; updatedAt?: string } } {
  const task = getTask(d, taskId);
  const index = task.subtasks.findIndex((s) => s.id === subId);
  if (index === -1) throw new Error("Subtask not found");
  const subtask = task.subtasks[index]!;
  const data = touchTask(d, taskId, ctx, (who, code) => `${who} deleted subtask '${subtask.title}' on ${code}`, (t) => ({ ...t, subtasks: t.subtasks.filter((x) => x.id !== subId) }));
  return { data, removed: { subtask, index, updatedAt: task.updatedAt } };
}
export function restoreSubtask(d: AppData, taskId: ID, removed: { subtask: Subtask; index: number; updatedAt?: string }): AppData {
  return mapTask(d, taskId, (t) => {
    if (t.subtasks.some((x) => x.id === removed.subtask.id)) return t;
    const at = Math.max(0, Math.min(removed.index, t.subtasks.length));
    return { ...t, subtasks: [...t.subtasks.slice(0, at), removed.subtask, ...t.subtasks.slice(at)], ...(removed.updatedAt ? { updatedAt: removed.updatedAt } : {}) };
  });
}

// ---------- comments ----------

export function addComment(d: AppData, taskId: ID, body: string, ctx: Ctx): AppData {
  const task = getTask(d, taskId);
  assertWritable(d, task.projectId);
  const text = body.trim();
  if (!text) throw new Error("Comment can't be empty");
  const who = actorName(d, ctx.actorId);
  const code = codeOf(d, task);
  const project = d.projects.find((p) => p.id === task.projectId);
  const comment: Comment = { id: newId("c"), taskId, authorId: ctx.actorId, body: text, createdAt: ctx.now.toISOString() };
  const mentioned = extractMentions(text, d.users.filter((u) => project?.memberIds.includes(u.id))).filter((id) => id !== ctx.actorId);
  return {
    ...d,
    comments: [...d.comments, comment],
    activity: [...d.activity, mkActivity(d, ctx, "comment.created", `${who} commented on ${code}`, task.projectId, taskId)],
    notifications: [
      ...d.notifications,
      ...mentioned.map((uid) => mkNotification(uid, `${who} mentioned you on ${code}`, `/tasks/${taskId}`, ctx)),
    ],
  };
}
export function deleteComment(d: AppData, id: ID, ctx: Ctx): { data: AppData; removed: RemovedComment } {
  const index = d.comments.findIndex((c) => c.id === id);
  if (index === -1) throw new Error("Comment not found");
  const comment = d.comments[index]!;
  const task = d.tasks.find((t) => t.id === comment.taskId);
  if (task) assertWritable(d, task.projectId);
  const activity = task
    ? [...d.activity, mkActivity(d, ctx, "comment.deleted", `${actorName(d, ctx.actorId)} deleted a comment on ${codeOf(d, task)}`, task.projectId, task.id)]
    : d.activity;
  return { data: { ...d, comments: d.comments.filter((c) => c.id !== id), activity }, removed: { ...comment, index } };
}
export function restoreComment(d: AppData, removed: RemovedComment): AppData {
  if (d.comments.some((c) => c.id === removed.id)) return d;
  const { index, ...comment } = removed;
  return { ...d, comments: insertAt(d.comments, comment, index) };
}

// ---------- time ----------

export function stopTimer(d: AppData, userId: ID, ctx: Ctx): AppData {
  const timer = d.timers?.find((t) => t.userId === userId);
  if (!timer) return d;
  const elapsed = (ctx.now.getTime() - new Date(timer.startedAt).getTime()) / 60000;
  const entry: TimeEntry = { id: newId("e"), userId, startedAt: timer.startedAt, minutes: Math.max(1, Math.round(elapsed)) };
  const timers = (d.timers ?? []).filter((t) => t.userId !== userId);
  const task = d.tasks.find((t) => t.id === timer.taskId);
  if (!task) return { ...d, timers };
  const msg = `${actorName(d, userId)} logged ${fmtMinutes(entry.minutes)} on ${codeOf(d, task)}`;
  return {
    ...d,
    timers,
    tasks: d.tasks.map((t) => (t.id === task.id ? { ...t, timeEntries: [...t.timeEntries, entry], updatedAt: ctx.now.toISOString() } : t)),
    activity: [...d.activity, mkActivity(d, ctx, "task.updated", msg, task.projectId, task.id)],
  };
}
export function startTimer(d: AppData, taskId: ID, ctx: Ctx): AppData {
  assertWritable(d, getTask(d, taskId).projectId);
  const running = d.timers?.find((t) => t.userId === ctx.actorId);
  if (running?.taskId === taskId) return d;
  const stopped = stopTimer(d, ctx.actorId, ctx);
  return { ...stopped, timers: [...(stopped.timers ?? []), { userId: ctx.actorId, taskId, startedAt: ctx.now.toISOString() }] };
}
export function addTimeEntry(d: AppData, taskId: ID, e: { minutes: number; date: ISODate; note?: string; userId: ID }, ctx: Ctx): AppData {
  if (!Number.isFinite(e.minutes) || e.minutes <= 0) throw new Error("Minutes must be greater than 0");
  const entry: TimeEntry = {
    id: newId("e"),
    userId: e.userId,
    startedAt: `${e.date}T12:00:00.000Z`,
    minutes: Math.round(e.minutes),
    ...(e.note?.trim() ? { note: e.note.trim() } : {}),
  };
  return touchTask(d, taskId, ctx, (who, code) => `${who} logged ${fmtMinutes(entry.minutes)} on ${code}`, (t) => ({ ...t, timeEntries: [...t.timeEntries, entry] }));
}

// ---------- projects ----------

type ProjectFields = { name: string; key: string; description: string; color: string; memberIds: ID[] };

export function createProject(d: AppData, input: ProjectFields, ctx: Ctx): { data: AppData; project: Project } {
  const err = firstError(validateProjectInput(d, input));
  if (err) throw new Error(err);
  const project: Project = {
    id: newId("p"),
    name: input.name.trim(),
    key: input.key,
    description: input.description,
    color: input.color,
    status: "active",
    memberIds: [...input.memberIds],
    createdAt: ctx.now.toISOString(),
  };
  const msg = `${actorName(d, ctx.actorId)} created project ${project.name}`;
  return {
    project,
    data: { ...d, projects: [...d.projects, project], activity: [...d.activity, mkActivity(d, ctx, "project.created", msg, project.id, null)] },
  };
}
export function updateProject(d: AppData, id: ID, patch: Partial<ProjectFields>, ctx: Ctx): AppData {
  const old = d.projects.find((p) => p.id === id);
  if (!old) throw new Error("Project not found");
  const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as Partial<ProjectFields>;
  const merged: Project = { ...old, ...defined, name: (defined.name ?? old.name).trim() };
  const err = firstError(validateProjectInput(d, merged, id));
  if (err) throw new Error(err);
  const removed = old.memberIds.filter((m) => !merged.memberIds.includes(m));
  const msg = `${actorName(d, ctx.actorId)} updated project ${merged.name}`;
  return {
    ...d,
    projects: d.projects.map((p) => (p.id === id ? merged : p)),
    tasks: removed.length
      ? d.tasks.map((t) => (t.projectId === id && t.assigneeId && removed.includes(t.assigneeId) ? { ...t, assigneeId: null, updatedAt: ctx.now.toISOString() } : t))
      : d.tasks,
    activity: [...d.activity, mkActivity(d, ctx, "project.updated", msg, id, null)],
  };
}
export function setProjectArchived(d: AppData, id: ID, archived: boolean, ctx: Ctx): AppData {
  const old = d.projects.find((p) => p.id === id);
  if (!old) throw new Error("Project not found");
  const msg = `${actorName(d, ctx.actorId)} ${archived ? "archived" : "unarchived"} project ${old.name}`;
  return {
    ...d,
    projects: d.projects.map((p) => (p.id === id ? { ...p, status: archived ? "archived" : "active" } : p)),
    activity: [...d.activity, mkActivity(d, ctx, archived ? "project.archived" : "project.updated", msg, id, null)],
  };
}

// ---------- labels ----------

export function createLabel(d: AppData, name: string, color: string, ctx: Ctx): AppData {
  const err = validateLabelName(d, name);
  if (err) throw new Error(err);
  if (!(LABEL_COLORS as readonly string[]).includes(color)) throw new Error("Pick a color from the list");
  const label: Label = { id: newId("l"), name: name.trim(), color };
  const msg = `${actorName(d, ctx.actorId)} created label ${label.name}`;
  return { ...d, labels: [...d.labels, label], activity: [...d.activity, mkActivity(d, ctx, "label.changed", msg, null, null)] };
}
export function updateLabel(d: AppData, id: ID, patch: { name?: string; color?: string }, ctx: Ctx): AppData {
  const old = d.labels.find((l) => l.id === id);
  if (!old) throw new Error("Label not found");
  if (patch.name !== undefined) {
    const err = validateLabelName(d, patch.name, id);
    if (err) throw new Error(err);
  }
  if (patch.color !== undefined && !(LABEL_COLORS as readonly string[]).includes(patch.color)) throw new Error("Pick a color from the list");
  const next: Label = { ...old, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}), ...(patch.color !== undefined ? { color: patch.color } : {}) };
  const msg = `${actorName(d, ctx.actorId)} updated label ${next.name}`;
  return { ...d, labels: d.labels.map((l) => (l.id === id ? next : l)), activity: [...d.activity, mkActivity(d, ctx, "label.changed", msg, null, null)] };
}
export function labelUsage(d: AppData, id: ID): number {
  return d.tasks.filter((t) => t.labelIds.includes(id)).length;
}
export function deleteLabel(d: AppData, id: ID, ctx: Ctx): AppData {
  const old = d.labels.find((l) => l.id === id);
  if (!old) throw new Error("Label not found");
  const msg = `${actorName(d, ctx.actorId)} deleted label ${old.name}`;
  return {
    ...d,
    labels: d.labels.filter((l) => l.id !== id),
    tasks: d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((l) => l !== id) } : t)),
    activity: [...d.activity, mkActivity(d, ctx, "label.changed", msg, null, null)],
  };
}

// ---------- members ----------

export function canManageMembers(user: User): boolean {
  return user.role === "owner" || user.role === "admin";
}

export function addMember(d: AppData, input: { name: string; email: string; role: Role }, ctx: Ctx): AppData {
  requireManager(d, ctx);
  const err = firstError(validateMember(d, input));
  if (err) throw new Error(err);
  const user: User = {
    id: newId("u"),
    name: input.name.trim(),
    email: input.email.trim(),
    role: input.role,
    color: LABEL_COLORS[d.users.length % LABEL_COLORS.length]!,
  };
  const msg = `${actorName(d, ctx.actorId)} added ${user.name} to the team`;
  return { ...d, users: [...d.users, user], activity: [...d.activity, mkActivity(d, ctx, "member.added", msg, null, null)] };
}

export function setMemberRole(d: AppData, userId: ID, role: Role, ctx: Ctx): AppData {
  requireManager(d, ctx);
  const user = d.users.find((u) => u.id === userId);
  if (!user) throw new Error("Member not found");
  if (user.role === role) return d;
  if (user.role === "owner" && ownerCount(d) <= 1) throw new Error("There must always be at least one owner");
  const msg = `${actorName(d, ctx.actorId)} changed ${user.name}'s role to ${role[0]!.toUpperCase()}${role.slice(1)}`;
  return {
    ...d,
    users: d.users.map((u) => (u.id === userId ? { ...u, role } : u)),
    activity: [...d.activity, mkActivity(d, ctx, "member.updated", msg, null, null)],
  };
}

export function removeMember(d: AppData, userId: ID, ctx: Ctx): AppData {
  requireManager(d, ctx);
  const user = d.users.find((u) => u.id === userId);
  if (!user) throw new Error("Member not found");
  if (userId === ctx.actorId) throw new Error("You can't remove yourself");
  if (user.role === "owner" && ownerCount(d) <= 1) throw new Error("There must always be at least one owner");
  const nowIso = ctx.now.toISOString();
  const msg = `${actorName(d, ctx.actorId)} removed ${user.name} from the team`;
  return {
    ...d,
    users: d.users.filter((u) => u.id !== userId),
    projects: d.projects.map((p) => (p.memberIds.includes(userId) ? { ...p, memberIds: p.memberIds.filter((m) => m !== userId) } : p)),
    tasks: d.tasks.map((t) => (t.assigneeId === userId ? { ...t, assigneeId: null, updatedAt: nowIso } : t)),
    notifications: d.notifications.filter((n) => n.userId !== userId),
    ...(d.timers ? { timers: d.timers.filter((t) => t.userId !== userId) } : {}),
    activity: [...d.activity, mkActivity(d, ctx, "member.removed", msg, null, null)],
  };
}

// ---------- notifications, settings, profile ----------

export function markNotificationRead(d: AppData, id: ID): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) };
}
export function markAllRead(d: AppData, userId: ID): AppData {
  return { ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) };
}
export function updateSettings(d: AppData, patch: Partial<Settings>): AppData {
  return { ...d, settings: { ...d.settings, ...patch } };
}
export function updateUser(d: AppData, id: ID, patch: Partial<Pick<User, "name" | "color">>, ctx: Ctx): AppData {
  const old = d.users.find((u) => u.id === id);
  if (!old) return d;
  const parts: string[] = [];
  if (patch.name !== undefined && patch.name !== old.name) parts.push(`changed their name to ${patch.name}`);
  if (patch.color !== undefined && patch.color !== old.color) parts.push("changed their profile colour");
  if (parts.length === 0) return d;
  return {
    ...d,
    users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    activity: [...d.activity, mkActivity(d, { ...ctx, actorId: id }, "member.updated", `${old.name} ${parts.join(" and ")}`, null, null)],
  };
}
