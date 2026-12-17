import type { AppData, Project, Task } from "./types";
import { LABEL_COLORS } from "./types";

export interface TaskFormValues { title: string; projectId: string; estimate: string; assigneeId: string }
export function validateTaskForm(v: TaskFormValues, project: Project | undefined): Record<string, string> {
  const e: Record<string, string> = {};
  if (!v.title.trim()) e.title = "Title is required.";
  else if (v.title.trim().length > 120) e.title = "Title must be at most 120 characters.";
  if (!v.projectId || !project) e.projectId = "Project is required.";
  if (v.estimate.trim() !== "") {
    const n = Number(v.estimate);
    if (!Number.isFinite(n) || n < 0.5 || n > 100) e.estimate = "Estimate must be between 0.5 and 100 hours.";
    else if (Math.abs(n * 2 - Math.round(n * 2)) > 1e-9) e.estimate = "Estimate must be in steps of 0.5.";
  }
  if (v.assigneeId && project && !project.memberIds.includes(v.assigneeId)) e.assigneeId = "Assignee must be a member of the project.";
  return e;
}

export function validateProjectForm(v: { name: string; key: string }, projects: Project[], editingId?: string): Record<string, string> {
  const e: Record<string, string> = {};
  if (!v.name.trim()) e.name = "Name is required.";
  else if (v.name.trim().length > 60) e.name = "Name must be at most 60 characters.";
  if (!/^[A-Z]{2,5}$/.test(v.key)) e.key = "Key must be 2–5 uppercase letters.";
  else if (projects.some((p) => p.key === v.key && p.id !== editingId)) e.key = "This key is already used.";
  return e;
}

export function validateLabelName(name: string, labels: AppData["labels"], editingId?: string): string | null {
  const n = name.trim();
  if (!n) return "Name is required.";
  if (n.length > 24) return "Name must be at most 24 characters.";
  if (labels.some((l) => l.id !== editingId && l.name.toLowerCase() === n.toLowerCase())) return "A label with this name already exists.";
  return null;
}

export function validateMemberForm(v: { name: string; email: string }, users: AppData["users"]): Record<string, string> {
  const e: Record<string, string> = {};
  if (!v.name.trim()) e.name = "Name is required.";
  const email = v.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address.";
  else if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) e.email = "This email is already used.";
  return e;
}

// ---------- import ----------
export type ImportResult = { ok: true; data: AppData; counts: { users: number; projects: number; tasks: number } } | { ok: false; errors: string[] };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

export function validateImport(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["The file is not valid JSON."] };
  }
  if (!isObj(raw)) return { ok: false, errors: ["The file must contain a JSON object."] };
  const errors: string[] = [];
  if (raw.version !== 1) errors.push(`Unsupported version: ${JSON.stringify(raw.version ?? null)} (expected 1).`);
  for (const k of ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"]) {
    if (!Array.isArray(raw[k])) errors.push(`"${k}" must be an array.`);
  }
  if (!isObj(raw.settings)) errors.push(`"settings" must be an object.`);
  if (errors.length) return { ok: false, errors };
  const d = raw as unknown as AppData;
  const idsOk = (arr: unknown[], name: string) => {
    if (!arr.every((x) => isObj(x) && typeof x.id === "string")) errors.push(`Every entry in "${name}" needs a string id.`);
  };
  idsOk(d.users, "users");
  idsOk(d.projects, "projects");
  idsOk(d.tasks, "tasks");
  idsOk(d.labels, "labels");
  if (errors.length) return { ok: false, errors };
  if (d.users.length === 0) errors.push("There must be at least one user.");
  const userIds = new Set(d.users.map((u) => u.id));
  const projectIds = new Set(d.projects.map((p) => p.id));
  if (d.users.some((u) => typeof u.name !== "string" || typeof u.email !== "string")) errors.push("Users need a name and email.");
  if (d.projects.some((p) => typeof p.name !== "string" || typeof p.key !== "string" || !Array.isArray(p.memberIds))) errors.push("Projects need a name, key and memberIds.");
  const badTask = d.tasks.find((t: Task) => typeof t.title !== "string" || !projectIds.has(t.projectId) || typeof t.number !== "number" || !Array.isArray(t.subtasks) || !Array.isArray(t.labelIds) || !Array.isArray(t.timeEntries));
  if (badTask) errors.push(`Task "${(badTask as Task).id}" is malformed or references an unknown project.`);
  if (!userIds.has(d.settings.currentUserId)) errors.push("settings.currentUserId does not match any user.");
  if (!["light", "dark", "system"].includes(d.settings.theme)) errors.push("settings.theme is invalid.");
  if (!["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"].includes(d.settings.dateFormat)) errors.push("settings.dateFormat is invalid.");
  if (d.settings.weekStartsOn !== 0 && d.settings.weekStartsOn !== 1) errors.push("settings.weekStartsOn must be 0 or 1.");
  if (errors.length) return { ok: false, errors };
  return { ok: true, data: { ...d, timers: Array.isArray(d.timers) ? d.timers : [] }, counts: { users: d.users.length, projects: d.projects.length, tasks: d.tasks.length } };
}

/** Used by storage load: returns data or null if corrupt/unknown version. */
export function parseStored(text: string | null): AppData | null {
  if (text == null) return null;
  const r = validateImport(text);
  return r.ok ? r.data : null;
}

export const isLabelColor = (c: string) => (LABEL_COLORS as readonly string[]).includes(c);
