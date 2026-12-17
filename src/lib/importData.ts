import type { AppData } from "./types";

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === "string";
const num: Check = (v) => typeof v === "number" && Number.isFinite(v);
const bool: Check = (v) => typeof v === "boolean";
const nul = (c: Check): Check => (v) => v === null || c(v);
const opt = (c: Check): Check => (v) => v === undefined || c(v);
const arr = (c: Check): Check => (v) => Array.isArray(v) && v.every(c);
const oneOf = (...xs: unknown[]): Check => (v) => xs.includes(v);
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const shape = (spec: Record<string, Check>): Check => (v) => obj(v) && Object.entries(spec).every(([k, c]) => c(v[k]));
/** Keys of `spec` whose value fails; used to name the problem. */
const bad = (spec: Record<string, Check>, v: unknown) => (obj(v) ? Object.keys(spec).filter((k) => !spec[k]!(v[k])) : ["(not an object)"]);

const SPECS: Record<string, Record<string, Check>> = {
  users: { id: str, name: str, email: str, role: oneOf("owner", "admin", "member"), color: str },
  projects: { id: str, name: str, key: str, description: str, color: str, status: oneOf("active", "archived"), memberIds: arr(str), createdAt: str },
  labels: { id: str, name: str, color: str },
  tasks: {
    id: str, projectId: str, number: num, title: str, description: str, status: oneOf("todo", "in_progress", "review", "done"),
    priority: oneOf("low", "medium", "high", "urgent"), assigneeId: nul(str), labelIds: arr(str), dueDate: nul(str), estimateHours: nul(num),
    subtasks: arr(shape({ id: str, title: str, done: bool })), timeEntries: arr(shape({ id: str, userId: str, startedAt: str, minutes: num, note: opt(str) })),
    recurrence: oneOf("none", "daily", "weekly", "monthly"), order: num, createdAt: str, updatedAt: str, completedAt: nul(str), recurredAt: opt(str),
  },
  comments: { id: str, taskId: str, authorId: str, body: str, createdAt: str },
  activity: { id: str, type: str, actorId: str, projectId: nul(str), taskId: nul(str), message: str, at: str },
  notifications: { id: str, userId: str, message: str, href: str, read: bool, at: str },
};
const SETTINGS = { currentUserId: str, theme: oneOf("light", "dark", "system"), dateFormat: oneOf("dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"), weekStartsOn: oneOf(0, 1) };
const MAX_ERRORS = 12;

/** Deep shape check shared by import and the store loader. Returns human-readable problems (empty = valid). */
export function checkAppData(o: unknown): string[] {
  if (!obj(o)) return ["Data must be a JSON object"];
  const errors: string[] = [];
  if (o.version !== 1) errors.push(`Unsupported or missing version (expected 1, got ${JSON.stringify(o.version) ?? "none"})`);
  for (const [k, spec] of Object.entries(SPECS)) {
    const list = o[k];
    if (!Array.isArray(list)) { errors.push(`Missing or invalid "${k}" list`); continue; }
    list.forEach((item, i) => { const b = bad(spec, item); if (b.length) errors.push(`${k}[${i}]: invalid ${b.map((x) => `"${x}"`).join(", ")}`); });
  }
  if (!obj(o.settings)) errors.push('Missing "settings"');
  else {
    const b = bad(SETTINGS, o.settings);
    if (b.length) errors.push(`settings: invalid ${b.map((x) => `"${x}"`).join(", ")}`);
    else if (Array.isArray(o.users) && !o.users.some((u) => obj(u) && u.id === (o.settings as { currentUserId: string }).currentUserId)) errors.push("settings.currentUserId does not match any user");
  }
  if (Array.isArray(o.users) && o.users.length === 0) errors.push('"users" must not be empty');
  if (!opt(obj)(o.nextNumber) || (obj(o.nextNumber) && !Object.values(o.nextNumber).every(num))) errors.push('Invalid "nextNumber"');
  if (!opt(arr(shape({ userId: str, taskId: str, startedAt: str })))(o.timers)) errors.push('Invalid "timers"');
  return errors.length > MAX_ERRORS ? [...errors.slice(0, MAX_ERRORS), `...and ${errors.length - MAX_ERRORS} more`] : errors;
}

export type ImportResult =
  | { ok: true; data: AppData; counts: { users: number; projects: number; tasks: number } }
  | { ok: false; errors: string[] };

export function validateImport(raw: string): ImportResult {
  let p: unknown;
  try {
    p = JSON.parse(raw);
  } catch {
    return { ok: false, errors: ["File is not valid JSON"] };
  }
  if (!obj(p)) return { ok: false, errors: ["File must contain a JSON object"] };
  const errors = checkAppData(p);
  if (errors.length) return { ok: false, errors };
  const data = p as unknown as AppData;
  return { ok: true, data, counts: { users: data.users.length, projects: data.projects.length, tasks: data.tasks.length } };
}
