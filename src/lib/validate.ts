import type { AppData, ID, ISODate, Priority, Recurrence, Role, TaskStatus } from "./types";
import { LABEL_COLORS } from "./types";
import type { TaskInput } from "./mutations";

export type Errors = Record<string, string>;

const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
const RECURRENCES: Recurrence[] = ["none", "daily", "weekly", "monthly"];
const ROLES: Role[] = ["owner", "admin", "member"];

export function isValidISODate(s: unknown): s is ISODate {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function validateTaskInput(data: AppData, input: TaskInput): Errors {
  const e: Errors = {};
  const title = (input.title ?? "").trim();
  if (!title) e.title = "Title is required";
  else if (title.length > 120) e.title = "Title must be 120 characters or fewer";
  const project = input.projectId ? data.projects.find((p) => p.id === input.projectId) : undefined;
  if (!input.projectId) e.projectId = "Project is required";
  else if (!project) e.projectId = "Project not found";
  if (input.assigneeId) {
    if (project && !project.memberIds.includes(input.assigneeId)) e.assigneeId = "Assignee must be a member of the project";
    else if (!data.users.some((u) => u.id === input.assigneeId)) e.assigneeId = "Assignee not found";
  }
  const est = input.estimateHours;
  if (est !== null && est !== undefined) {
    if (typeof est !== "number" || !Number.isFinite(est) || est < 0.5 || est > 100 || !Number.isInteger(est * 2)) {
      e.estimateHours = "Estimate must be between 0.5 and 100 hours, in steps of 0.5";
    }
  }
  if (input.dueDate && !isValidISODate(input.dueDate)) e.dueDate = "Enter a valid date";
  return e;
}

export function validateProjectInput(
  data: AppData,
  input: { name: string; key: string; color: string; memberIds: ID[] },
  editingId?: ID,
): Errors {
  const e: Errors = {};
  const name = input.name.trim();
  if (!name) e.name = "Name is required";
  else if (name.length > 60) e.name = "Name must be 60 characters or fewer";
  if (!/^[A-Z]{2,5}$/.test(input.key)) e.key = "Key must be 2 to 5 uppercase letters";
  else if (data.projects.some((p) => p.key === input.key && p.id !== editingId)) e.key = "This key is already taken";
  if (!(LABEL_COLORS as readonly string[]).includes(input.color)) e.color = "Pick a color from the list";
  return e;
}

export function validateLabelName(data: AppData, name: string, editingId?: ID): string | null {
  const n = name.trim();
  if (!n) return "Name is required";
  if (n.length > 24) return "Name must be 24 characters or fewer";
  if (data.labels.some((l) => l.id !== editingId && l.name.toLowerCase() === n.toLowerCase())) return "A label with this name already exists";
  return null;
}

export function validateMember(data: AppData, input: { name: string; email: string; role: Role }): Errors {
  const e: Errors = {};
  const name = input.name.trim();
  if (!name) e.name = "Name is required";
  else if (name.length > 60) e.name = "Name must be 60 characters or fewer";
  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address";
  else if (data.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) e.email = "This email is already in use";
  if (!ROLES.includes(input.role)) e.role = "Pick a role";
  return e;
}

type Rec = Record<string, unknown>;
const isObj = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";

export type ImportResult =
  | { ok: true; data: AppData; counts: { users: number; projects: number; tasks: number } }
  | { ok: false; errors: string[] };

/** Parses and validates exported JSON (also used by loadData). Never throws. */
export function parseImport(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["This file is not valid JSON."] };
  }
  if (!isObj(raw)) return { ok: false, errors: ["The file must contain a JSON object."] };
  if (raw.version !== 1) return { ok: false, errors: [`Unsupported data version: ${String(raw.version)} (expected 1).`] };

  const errors: string[] = [];
  const arr = (key: string, optional = false): Rec[] => {
    const v = raw[key];
    if (v === undefined && optional) return [];
    if (!Array.isArray(v)) {
      errors.push(`Missing or invalid "${key}" (expected a list).`);
      return [];
    }
    const items: Rec[] = [];
    v.forEach((x, i) => {
      if (isObj(x) && isStr(x.id)) items.push(x);
      else if (key !== "notifications" && key !== "activity" && key !== "comments") errors.push(`${key}[${i}] is not a valid entry.`);
      else if (isObj(x)) items.push(x);
      else errors.push(`${key}[${i}] is not a valid entry.`);
    });
    return items;
  };
  const users = arr("users");
  const projects = arr("projects");
  const labels = arr("labels");
  const tasks = arr("tasks");
  const comments = arr("comments", true);
  const activity = arr("activity", true);
  const notifications = arr("notifications", true);

  const userIds = new Set(users.map((u) => u.id as string));
  const projectIds = new Set(projects.map((p) => p.id as string));
  const taskIds = new Set(tasks.map((t) => t.id as string));
  const labelIds = new Set(labels.map((l) => l.id as string));

  for (const u of users) if (!isStr(u.name) || !isStr(u.email) || !ROLES.includes(u.role as Role)) errors.push(`User ${String(u.id)} is missing name, email or role.`);
  for (const p of projects) {
    if (!isStr(p.name) || !isStr(p.key) || !Array.isArray(p.memberIds)) errors.push(`Project ${String(p.id)} is missing name, key or members.`);
    else for (const m of p.memberIds) if (!userIds.has(m as string)) errors.push(`Project ${String(p.id)} references unknown member ${String(m)}.`);
  }
  for (const t of tasks) {
    const id = String(t.id);
    if (!isStr(t.title) || !STATUSES.includes(t.status as TaskStatus) || !PRIORITIES.includes(t.priority as Priority) || typeof t.number !== "number") {
      errors.push(`Task ${id} has a missing or invalid title, number, status or priority.`);
      continue;
    }
    if (t.recurrence !== undefined && !RECURRENCES.includes(t.recurrence as Recurrence)) errors.push(`Task ${id} has an invalid recurrence.`);
    if (!Array.isArray(t.labelIds) || !Array.isArray(t.subtasks) || !Array.isArray(t.timeEntries)) errors.push(`Task ${id} is missing labels, subtasks or time entries.`);
    if (!isStr(t.projectId) || !projectIds.has(t.projectId)) errors.push(`Task ${id} references unknown project "${String(t.projectId)}".`);
    if (t.assigneeId != null && !userIds.has(t.assigneeId as string)) errors.push(`Task ${id} references unknown assignee "${String(t.assigneeId)}".`);
    if (Array.isArray(t.labelIds)) for (const l of t.labelIds) if (!labelIds.has(l as string)) errors.push(`Task ${id} references unknown label "${String(l)}".`);
  }
  for (const c of comments) {
    if (!isStr(c.body) || !taskIds.has(c.taskId as string)) errors.push(`Comment ${String(c.id)} references unknown task "${String(c.taskId)}".`);
  }
  const s = raw.settings;
  if (!isObj(s) || !isStr(s.currentUserId) || !userIds.has(s.currentUserId)) errors.push("Settings are missing or the current user does not exist.");
  if (users.length === 0) errors.push("The file contains no users.");
  let timers: AppData["timers"];
  if (raw.timers !== undefined) {
    if (!Array.isArray(raw.timers)) errors.push(`"timers" must be a list.`);
    else {
      timers = [];
      for (const t of raw.timers) {
        if (isObj(t) && isStr(t.userId) && isStr(t.taskId) && isStr(t.startedAt) && userIds.has(t.userId) && taskIds.has(t.taskId)) {
          timers.push({ userId: t.userId, taskId: t.taskId, startedAt: t.startedAt });
        }
      }
    }
  }
  if (errors.length) return { ok: false, errors: errors.slice(0, 20) };

  const data = {
    version: 1,
    users, projects, labels, tasks, comments, activity, notifications,
    settings: s,
    ...(timers ? { timers } : {}),
  } as unknown as AppData;
  return { ok: true, data, counts: { users: users.length, projects: projects.length, tasks: tasks.length } };
}
