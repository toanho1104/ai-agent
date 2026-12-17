import { todayISO } from "./dates";
import { actorOf, log, mapTask, notify, stamp, uid } from "./internal";
import { nextRecurrence } from "./recur";
import { taskCode } from "./selectors";
import type { AppData, Comment, ID, Subtask, Task, TaskStatus } from "./types";
import type { TaskInput } from "./validate";

export * from "./admin";
export * from "./validate";

type Undoable = { data: AppData; restore: (d: AppData) => AppData };
const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
const column = (d: AppData, projectId: ID, status: TaskStatus) => d.tasks.filter((t) => t.projectId === projectId && t.status === status);
const nextOrder = (d: AppData, projectId: ID, status: TaskStatus) => column(d, projectId, status).reduce((m, t) => Math.max(m, t.order + 1), 0);
const nextNumber = (d: AppData, projectId: ID) => d.tasks.filter((t) => t.projectId === projectId).reduce((m, t) => Math.max(m, t.number), 0) + 1;
const assignNotice = (d: AppData, t: Task) => notify(d, t.assigneeId, `${actorOf(d).name} assigned you ${taskCode(d, t)}`, `/tasks/${t.id}`);

export function createTask(d: AppData, i: TaskInput): { data: AppData; task: Task } {
  const status = i.status ?? "todo";
  const ts = stamp();
  const task: Task = {
    id: uid("t"), projectId: i.projectId, number: nextNumber(d, i.projectId), title: i.title.trim(), description: i.description ?? "",
    status, priority: i.priority ?? "medium", assigneeId: i.assigneeId ?? null, labelIds: i.labelIds ?? [], dueDate: i.dueDate ?? null,
    estimateHours: i.estimateHours ?? null, subtasks: [], timeEntries: [], recurrence: i.recurrence ?? "none",
    order: nextOrder(d, i.projectId, status), createdAt: ts, updatedAt: ts, completedAt: status === "done" ? ts : null,
  };
  let data: AppData = { ...d, tasks: [...d.tasks, task] };
  data = log(data, "task.created", (a) => `${a} created ${taskCode(data, task)}`, task.projectId, task.id);
  return { data: assignNotice(data, task), task };
}

export function updateTask(d: AppData, id: ID, patch: Partial<TaskInput>): AppData {
  const old = d.tasks.find((t) => t.id === id);
  if (!old) return d;
  const { title, ...rest } = patch;
  const status = patch.status ?? old.status;
  const statusChanged = status !== old.status;
  let data = mapTask(d, id, (t) => ({
    ...t, ...rest, ...(title !== undefined && { title: title.trim() }),
    ...(statusChanged && { order: nextOrder(d, t.projectId, status), completedAt: status === "done" ? stamp() : null }),
  }));
  const task = data.tasks.find((t) => t.id === id)!;
  const code = taskCode(data, task);
  data = statusChanged
    ? log(data, "task.status", (a) => `${a} moved ${code} to ${STATUS_LABEL[status]}`, task.projectId, id)
    : log(data, "task.updated", (a) => `${a} updated ${code}`, task.projectId, id);
  if (task.assigneeId !== old.assigneeId) data = assignNotice(data, task);
  if (statusChanged && status === "done" && task.recurrence !== "none") {
    const copy: Task = { ...nextRecurrence(task, todayISO()), id: uid("t"), number: nextNumber(data, task.projectId), order: nextOrder(data, task.projectId, "todo"), createdAt: stamp(), updatedAt: stamp() };
    data = log({ ...data, tasks: [...data.tasks, copy] }, "task.created", (a) => `${a} created ${taskCode(data, copy)} (recurring)`, copy.projectId, copy.id);
  }
  return data;
}

/** Moves a task to `index` within the project's `status` column and renumbers `order`. */
export function moveTask(d: AppData, id: ID, status: TaskStatus, index: number): AppData {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return d;
  let data = status === t.status ? d : updateTask(d, id, { status });
  const ids = column(data, t.projectId, status).sort((a, b) => a.order - b.order).map((x) => x.id).filter((x) => x !== id);
  ids.splice(Math.max(0, Math.min(index, ids.length)), 0, id);
  data = { ...data, tasks: data.tasks.map((x) => (ids.includes(x.id) && x.projectId === t.projectId && x.status === status ? { ...x, order: ids.indexOf(x.id) } : x)) };
  return data;
}

export function restoreTask(d: AppData, task: Task, comments: Comment[] = []): AppData {
  if (d.tasks.some((t) => t.id === task.id)) return d;
  return { ...d, tasks: [...d.tasks, task], comments: [...d.comments, ...comments.filter((c) => !d.comments.some((x) => x.id === c.id))] };
}

export function deleteTask(d: AppData, id: ID): Undoable {
  const task = d.tasks.find((t) => t.id === id);
  if (!task) return { data: d, restore: (x) => x };
  const comments = d.comments.filter((c) => c.taskId === id);
  const code = taskCode(d, task);
  const data = log({ ...d, tasks: d.tasks.filter((t) => t.id !== id), comments: d.comments.filter((c) => c.taskId !== id), timers: d.timers?.filter((t) => t.taskId !== id) }, "task.deleted", (a) => `${a} deleted ${code}`, task.projectId, null);
  return { data, restore: (x) => restoreTask(x, task, comments) };
}

const editSubtasks = (d: AppData, taskId: ID, fn: (s: Subtask[]) => Subtask[]) => mapTask(d, taskId, (t) => ({ ...t, subtasks: fn(t.subtasks) }));

export const addSubtask = (d: AppData, taskId: ID, title: string): AppData =>
  title.trim() ? editSubtasks(d, taskId, (s) => [...s, { id: uid("s"), title: title.trim(), done: false }]) : d;
export const renameSubtask = (d: AppData, taskId: ID, subId: ID, title: string): AppData =>
  title.trim() ? editSubtasks(d, taskId, (s) => s.map((x) => (x.id === subId ? { ...x, title: title.trim() } : x))) : d;
export const toggleSubtask = (d: AppData, taskId: ID, subId: ID): AppData =>
  editSubtasks(d, taskId, (s) => s.map((x) => (x.id === subId ? { ...x, done: !x.done } : x)));
export function moveSubtask(d: AppData, taskId: ID, subId: ID, dir: -1 | 1): AppData {
  return editSubtasks(d, taskId, (s) => {
    const i = s.findIndex((x) => x.id === subId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= s.length) return s;
    const c = [...s];
    [c[i], c[j]] = [c[j]!, c[i]!];
    return c;
  });
}
export function deleteSubtask(d: AppData, taskId: ID, subId: ID): Undoable {
  const subs = d.tasks.find((t) => t.id === taskId)?.subtasks ?? [];
  const idx = subs.findIndex((s) => s.id === subId);
  if (idx < 0) return { data: d, restore: (x) => x };
  const sub = subs[idx]!;
  return {
    data: editSubtasks(d, taskId, (s) => s.filter((x) => x.id !== subId)),
    restore: (x) => editSubtasks(x, taskId, (s) => (s.some((y) => y.id === subId) ? s : [...s.slice(0, idx), sub, ...s.slice(idx)])),
  };
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** `@First` or `@Full Name`, case-insensitive, not preceded by a letter (so emails are ignored). */
function mentioned(body: string, name: string): boolean {
  const first = name.split(/\s+/)[0]!;
  return new RegExp(`(?<![\\p{L}\\p{N}])@(?:${esc(name)}|${esc(first)})(?![\\p{L}\\p{N}])`, "iu").test(body);
}

export function addComment(d: AppData, taskId: ID, body: string): AppData {
  const task = d.tasks.find((t) => t.id === taskId);
  const text = body.trim();
  if (!task || !text) return d;
  const actor = actorOf(d);
  const comment: Comment = { id: uid("c"), taskId, authorId: actor.id, body: text, createdAt: stamp() };
  const code = taskCode(d, task);
  let data = log({ ...d, comments: [...d.comments, comment] }, "comment.created", (a) => `${a} commented on ${code}`, task.projectId, taskId);
  const project = d.projects.find((p) => p.id === task.projectId);
  for (const u of d.users) {
    if (project?.memberIds.includes(u.id) && mentioned(text, u.name)) data = notify(data, u.id, `${actor.name} mentioned you on ${code}`, `/tasks/${taskId}`);
  }
  return data;
}

export function deleteComment(d: AppData, id: ID): Undoable {
  const idx = d.comments.findIndex((c) => c.id === id);
  const c = d.comments[idx];
  if (!c || c.authorId !== actorOf(d).id) return { data: d, restore: (x) => x };
  return {
    data: { ...d, comments: d.comments.filter((x) => x.id !== id) },
    restore: (x) => (x.comments.some((y) => y.id === id) ? x : { ...x, comments: [...x.comments.slice(0, idx), c, ...x.comments.slice(idx)] }),
  };
}

const addEntry = (d: AppData, taskId: ID, e: { userId: ID; startedAt: string; minutes: number; note?: string }) =>
  mapTask(d, taskId, (t) => ({ ...t, timeEntries: [...t.timeEntries, { id: uid("e"), ...e }] }));

export function stopTimer(d: AppData, taskId: ID): AppData {
  const me = actorOf(d).id;
  const timer = d.timers?.find((t) => t.userId === me && t.taskId === taskId);
  if (!timer) return d;
  const minutes = Math.max(1, Math.round((Date.parse(stamp()) - Date.parse(timer.startedAt)) / 60000));
  return addEntry({ ...d, timers: d.timers!.filter((t) => t !== timer) }, taskId, { userId: me, startedAt: timer.startedAt, minutes });
}

/** Starting a timer stops the user's other running timer (one per user). */
export function startTimer(d: AppData, taskId: ID): AppData {
  const me = actorOf(d).id;
  if (!d.tasks.some((t) => t.id === taskId)) return d;
  let data = d;
  const running = d.timers?.find((t) => t.userId === me);
  if (running) data = stopTimer(data, running.taskId);
  return { ...data, timers: [...(data.timers ?? []), { userId: me, taskId, startedAt: stamp() }] };
}

export function addTimeEntry(d: AppData, taskId: ID, i: { minutes: number; date: string; note: string }): AppData {
  if (!(i.minutes > 0) || !d.tasks.some((t) => t.id === taskId)) return d;
  return addEntry(d, taskId, { userId: actorOf(d).id, startedAt: `${i.date}T12:00:00.000Z`, minutes: i.minutes, ...(i.note.trim() && { note: i.note.trim() }) });
}

