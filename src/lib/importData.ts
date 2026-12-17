import type { AppData } from "./types";

export interface ImportSummary { users: number; projects: number; tasks: number }
export type ImportResult = { ok: true; data: AppData; summary: ImportSummary } | { ok: false; errors: string[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const COLLECTIONS = ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"] as const;

/** Validates the shape and version of an exported (or stored) AppData JSON string. Never throws. */
export function validateImport(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["The file is not valid JSON."] };
  }
  if (!isObj(raw)) return { ok: false, errors: ["Expected a JSON object at the top level."] };
  const errors: string[] = [];
  if (raw.version !== 1) errors.push(`Unsupported version: ${JSON.stringify(raw.version ?? null)} (expected 1).`);
  for (const k of COLLECTIONS) {
    const v = raw[k];
    if (!Array.isArray(v)) errors.push(`"${k}" must be an array.`);
    else if (!v.every((x) => isObj(x) && typeof x.id === "string")) errors.push(`Every entry in "${k}" needs a string id.`);
  }
  if (!isObj(raw.settings)) errors.push(`"settings" must be an object.`);
  if (errors.length) return { ok: false, errors };

  const d = raw as unknown as AppData;
  const userIds = new Set(d.users.map((u) => u.id));
  const projectIds = new Set(d.projects.map((p) => p.id));
  if (d.users.length === 0) errors.push("There must be at least one user.");
  if (d.users.some((u) => typeof u.name !== "string" || typeof u.email !== "string")) errors.push("Users need a name and an email.");
  if (d.projects.some((p) => typeof p.name !== "string" || typeof p.key !== "string" || !Array.isArray(p.memberIds))) errors.push("Projects need a name, a key and memberIds.");
  const badTask = d.tasks.find((t) => typeof t.title !== "string" || !projectIds.has(t.projectId) || !Array.isArray(t.subtasks) || !Array.isArray(t.timeEntries) || !Array.isArray(t.labelIds) || typeof t.number !== "number");
  if (badTask) errors.push(`Task "${badTask.id}" is malformed or references an unknown project.`);
  if (!userIds.has(d.settings.currentUserId)) errors.push("settings.currentUserId does not match any user.");
  if (!["light", "dark", "system"].includes(d.settings.theme)) errors.push("settings.theme is invalid.");
  if (!["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"].includes(d.settings.dateFormat)) errors.push("settings.dateFormat is invalid.");
  if (d.settings.weekStartsOn !== 0 && d.settings.weekStartsOn !== 1) errors.push("settings.weekStartsOn must be 0 or 1.");
  if (errors.length) return { ok: false, errors };
  const data: AppData = { ...d, timers: Array.isArray(d.timers) ? d.timers : [] };
  return { ok: true, data, summary: { users: d.users.length, projects: d.projects.length, tasks: d.tasks.length } };
}
