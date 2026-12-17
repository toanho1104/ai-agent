import type { AppData } from "./types";

export type ImportResult = { ok: true; data: AppData; counts: { users: number; projects: number; tasks: number } } | { ok: false; errors: string[] };

const ARRAYS = ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"] as const;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Validates the shape and version of an exported AppData. Never throws. */
export function validateAppData(input: unknown): ImportResult {
  const errors: string[] = [];
  if (!isObj(input)) return { ok: false, errors: ["File does not contain a JSON object."] };
  if (input.version !== 1) errors.push(`Unsupported version: ${JSON.stringify(input.version) ?? "missing"} (expected 1).`);
  for (const k of ARRAYS) if (!Array.isArray(input[k])) errors.push(`"${k}" must be an array.`);
  if (!isObj(input.settings)) errors.push(`"settings" must be an object.`);
  if (errors.length) return { ok: false, errors };

  const d = input as unknown as AppData;
  const check = (name: string, items: unknown[], fields: string[]) => {
    items.forEach((it, i) => {
      if (!isObj(it)) { errors.push(`${name}[${i}] must be an object.`); return; }
      for (const f of fields) if (typeof it[f] !== "string") errors.push(`${name}[${i}].${f} must be a string.`);
    });
  };
  check("users", d.users, ["id", "name", "email"]);
  check("projects", d.projects, ["id", "name", "key"]);
  check("labels", d.labels, ["id", "name", "color"]);
  check("tasks", d.tasks, ["id", "projectId", "title", "status", "priority"]);
  check("comments", d.comments, ["id", "taskId", "authorId", "body"]);
  d.tasks.forEach((t, i) => {
    if (isObj(t)) {
      if (!Array.isArray(t.subtasks)) errors.push(`tasks[${i}].subtasks must be an array.`);
      if (!Array.isArray(t.timeEntries)) errors.push(`tasks[${i}].timeEntries must be an array.`);
      if (!Array.isArray(t.labelIds)) errors.push(`tasks[${i}].labelIds must be an array.`);
      if (typeof t.number !== "number") errors.push(`tasks[${i}].number must be a number.`);
    }
  });
  d.projects.forEach((p, i) => { if (isObj(p) && !Array.isArray(p.memberIds)) errors.push(`projects[${i}].memberIds must be an array.`); });
  const s = d.settings as unknown as Record<string, unknown>;
  if (typeof s.currentUserId !== "string") errors.push(`settings.currentUserId must be a string.`);
  else if (!d.users.some((u) => u.id === s.currentUserId)) errors.push(`settings.currentUserId does not match any user.`);
  if (!["light", "dark", "system"].includes(s.theme as string)) errors.push(`settings.theme is invalid.`);
  if (!["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"].includes(s.dateFormat as string)) errors.push(`settings.dateFormat is invalid.`);
  if (s.weekStartsOn !== 0 && s.weekStartsOn !== 1) errors.push(`settings.weekStartsOn must be 0 or 1.`);
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };
  return { ok: true, data: d, counts: { users: d.users.length, projects: d.projects.length, tasks: d.tasks.length } };
}

export function parseImport(text: string): ImportResult {
  try {
    return validateAppData(JSON.parse(text));
  } catch {
    return { ok: false, errors: ["File is not valid JSON."] };
  }
}
