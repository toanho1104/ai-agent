import type { AppData } from "./types";

export type ImportResult =
  | { ok: true; data: AppData; summary: { users: number; projects: number; tasks: number } }
  | { ok: false; errors: string[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const ARRAYS = ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"] as const;

/** Validate parsed JSON as AppData. Never throws. */
export function validateAppData(raw: unknown): ImportResult {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ["The file must contain a JSON object."] };
  if (raw.version !== 1) errors.push(`Unsupported version: ${JSON.stringify(raw.version) ?? "missing"} (expected 1).`);
  for (const k of ARRAYS) {
    const v = raw[k];
    if (!Array.isArray(v)) { errors.push(`"${k}" must be an array.`); continue; }
    const bad = v.findIndex((x) => !isObj(x) || typeof x.id !== "string");
    if (bad >= 0) errors.push(`"${k}[${bad}]" must be an object with a string id.`);
  }
  if (!isObj(raw.settings)) errors.push(`"settings" must be an object.`);
  if (errors.length) return { ok: false, errors };

  const d = raw as unknown as AppData;
  const s = d.settings;
  if (!d.users.some((u) => u.id === s.currentUserId)) errors.push(`settings.currentUserId does not match any user.`);
  if (!["light", "dark", "system"].includes(s.theme)) errors.push(`settings.theme is invalid.`);
  if (!["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"].includes(s.dateFormat)) errors.push(`settings.dateFormat is invalid.`);
  if (s.weekStartsOn !== 0 && s.weekStartsOn !== 1) errors.push(`settings.weekStartsOn must be 0 or 1.`);
  d.users.forEach((u, i) => { if (typeof u.name !== "string" || typeof u.email !== "string") errors.push(`users[${i}] needs name and email.`); });
  d.projects.forEach((p, i) => {
    if (typeof p.key !== "string" || typeof p.name !== "string" || !Array.isArray(p.memberIds)) errors.push(`projects[${i}] is malformed.`);
  });
  const pids = new Set(d.projects.map((p) => p.id));
  d.tasks.forEach((t, i) => {
    if (typeof t.title !== "string" || typeof t.number !== "number" || !Array.isArray(t.subtasks) || !Array.isArray(t.timeEntries) || !Array.isArray(t.labelIds)) errors.push(`tasks[${i}] is malformed.`);
    else if (!pids.has(t.projectId)) errors.push(`tasks[${i}] refers to an unknown project.`);
  });
  if (raw.timers !== undefined && !Array.isArray(raw.timers)) errors.push(`"timers" must be an array.`);
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };
  return { ok: true, data: { ...d, timers: d.timers ?? [] }, summary: { users: d.users.length, projects: d.projects.length, tasks: d.tasks.length } };
}

export function parseImport(text: string): ImportResult {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, errors: ["The file is not valid JSON."] }; }
  return validateAppData(raw);
}
