import { isValidISODate } from "./dates";
import { LABEL_COLORS } from "./types";
import type { AppData, Priority, Project, Recurrence, Role, TaskStatus } from "./types";

export type Errors<K extends string = string> = Partial<Record<K, string>>;

export function validateProject(input: { name: string; key: string }, projects: Project[], editingId?: string): Errors<"name" | "key"> {
  const e: Errors<"name" | "key"> = {};
  const name = input.name.trim();
  if (!name) e.name = "Name is required";
  else if (name.length > 60) e.name = "Name must be at most 60 characters";
  if (!/^[A-Z]{2,5}$/.test(input.key)) e.key = "Key must be 2–5 uppercase letters";
  else if (projects.some((p) => p.key === input.key && p.id !== editingId)) e.key = "Key is already used by another project";
  return e;
}

export function validateTaskInput(input: { title: string; projectId: string; estimateHours: number | null | "invalid"; dueDate?: string | null }): Errors<"title" | "projectId" | "estimateHours" | "dueDate"> {
  const e: Errors<"title" | "projectId" | "estimateHours" | "dueDate"> = {};
  const title = input.title.trim();
  if (!title) e.title = "Title is required";
  else if (title.length > 120) e.title = "Title must be at most 120 characters";
  if (!input.projectId) e.projectId = "Project is required";
  const est = input.estimateHours;
  if (est === "invalid") e.estimateHours = "Estimate must be between 0.5 and 100 in steps of 0.5";
  else if (est !== null && est !== undefined && (est < 0.5 || est > 100 || Math.round(est * 2) !== est * 2)) e.estimateHours = "Estimate must be between 0.5 and 100 in steps of 0.5";
  if (input.dueDate && !isValidISODate(input.dueDate)) e.dueDate = "Invalid date";
  return e;
}

export function validateLabel(name: string, color: string, labels: Array<{ id: string; name: string }>, editingId?: string): Errors<"name" | "color"> {
  const e: Errors<"name" | "color"> = {};
  const n = name.trim();
  if (!n) e.name = "Name is required";
  else if (n.length > 24) e.name = "Name must be at most 24 characters";
  else if (labels.some((l) => l.id !== editingId && l.name.toLowerCase() === n.toLowerCase())) e.name = "A label with this name already exists";
  if (!(LABEL_COLORS as readonly string[]).includes(color)) e.color = "Pick a color from the palette";
  return e;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateMember(input: { name: string; email: string }, users: Array<{ id: string; email: string }>): Errors<"name" | "email"> {
  const e: Errors<"name" | "email"> = {};
  if (!input.name.trim()) e.name = "Name is required";
  const email = input.email.trim();
  if (!email) e.email = "Email is required";
  else if (!EMAIL.test(email)) e.email = "Enter a valid email address";
  else if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) e.email = "A member with this email already exists";
  return e;
}

export interface ImportResult {
  ok: boolean;
  errors: string[];
  data?: AppData;
  counts?: { users: number; projects: number; tasks: number };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
const RECUR: Recurrence[] = ["none", "daily", "weekly", "monthly"];
const ROLES: Role[] = ["owner", "admin", "member"];

/** Validates parsed JSON (shape + version) for import. Never mutates anything. */
export function validateImport(raw: unknown): ImportResult {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ["The file must contain a JSON object."] };
  if (raw.version === undefined) errors.push("Missing \"version\" field.");
  else if (raw.version !== 1) errors.push(`Unsupported version ${JSON.stringify(raw.version)} (expected 1).`);
  for (const k of ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"] as const) {
    if (!Array.isArray(raw[k])) errors.push(`"${k}" must be an array.`);
  }
  if (!isObj(raw.settings)) errors.push("\"settings\" must be an object.");
  if (errors.length) return { ok: false, errors };

  const arr = (k: string) => raw[k] as unknown[];
  const ids = (k: string) => new Set(arr(k).filter(isObj).map((x) => x.id));
  const need = (k: string, i: number, o: unknown, fields: Array<[string, string]>) => {
    if (!isObj(o)) { errors.push(`${k}[${i}] must be an object.`); return false; }
    for (const [f, t] of fields) {
      if (typeof o[f] !== t) { errors.push(`${k}[${i}].${f} must be a ${t}.`); return false; }
    }
    return true;
  };
  arr("users").forEach((u, i) => { if (need("users", i, u, [["id", "string"], ["name", "string"], ["email", "string"], ["color", "string"]]) && !ROLES.includes((u as { role: Role }).role)) errors.push(`users[${i}].role is invalid.`); });
  arr("projects").forEach((p, i) => { if (need("projects", i, p, [["id", "string"], ["name", "string"], ["key", "string"], ["color", "string"]]) && !Array.isArray((p as { memberIds: unknown }).memberIds)) errors.push(`projects[${i}].memberIds must be an array.`); });
  arr("labels").forEach((l, i) => need("labels", i, l, [["id", "string"], ["name", "string"], ["color", "string"]]));
  const projectIds = ids("projects");
  arr("tasks").forEach((t, i) => {
    if (!need("tasks", i, t, [["id", "string"], ["projectId", "string"], ["title", "string"], ["number", "number"]])) return;
    const o = t as Record<string, unknown>;
    if (!projectIds.has(o.projectId)) errors.push(`tasks[${i}] references unknown project "${String(o.projectId)}".`);
    if (!STATUSES.includes(o.status as TaskStatus)) errors.push(`tasks[${i}].status is invalid.`);
    if (!PRIORITIES.includes(o.priority as Priority)) errors.push(`tasks[${i}].priority is invalid.`);
    if (!RECUR.includes(o.recurrence as Recurrence)) errors.push(`tasks[${i}].recurrence is invalid.`);
    for (const f of ["labelIds", "subtasks", "timeEntries"]) if (!Array.isArray(o[f])) errors.push(`tasks[${i}].${f} must be an array.`);
  });
  const s = raw.settings as Record<string, unknown>;
  if (typeof s.currentUserId !== "string" || !ids("users").has(s.currentUserId)) errors.push("settings.currentUserId must reference an existing user.");
  if (!["light", "dark", "system"].includes(s.theme as string)) errors.push("settings.theme is invalid.");
  if (!["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"].includes(s.dateFormat as string)) errors.push("settings.dateFormat is invalid.");
  if (s.weekStartsOn !== 0 && s.weekStartsOn !== 1) errors.push("settings.weekStartsOn must be 0 or 1.");
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };
  const data = raw as unknown as AppData;
  return { ok: true, errors: [], data, counts: { users: data.users.length, projects: data.projects.length, tasks: data.tasks.length } };
}
