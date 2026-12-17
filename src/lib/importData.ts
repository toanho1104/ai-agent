import { isValidISODate } from "./dates";
import type { AppData } from "./types";

export type ImportResult = { ok: true; data: AppData } | { ok: false; errors: string[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const oneOf = (v: unknown, xs: readonly string[]) => isStr(v) && xs.includes(v);

/** Validates JSON text (or an already parsed value) as AppData. Never throws. */
export function validateAppData(input: unknown): ImportResult {
  let raw = input;
  if (typeof input === "string") {
    try { raw = JSON.parse(input); } catch { return { ok: false, errors: ["The file is not valid JSON."] }; }
  }
  if (!isObj(raw)) return { ok: false, errors: ["The file must contain a JSON object."] };
  if (raw.version !== 1) return { ok: false, errors: [`Unsupported data version: ${JSON.stringify(raw.version) ?? "missing"} (expected 1).`] };

  const errors: string[] = [];
  const arrays = ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"] as const;
  for (const k of arrays) if (!Array.isArray(raw[k])) errors.push(`"${k}" must be an array.`);
  if (!isObj(raw.settings)) errors.push(`"settings" must be an object.`);
  if (errors.length) return { ok: false, errors };

  const check = (name: string, items: unknown[], test: (x: Record<string, unknown>) => string | null) => {
    items.forEach((it, i) => {
      if (!isObj(it)) { errors.push(`${name}[${i}] must be an object.`); return; }
      if (!isStr(it.id) || !it.id) { errors.push(`${name}[${i}] is missing an id.`); return; }
      const e = test(it);
      if (e) errors.push(`${name}[${i}] (${it.id}): ${e}`);
    });
  };
  const arr = (k: (typeof arrays)[number]) => raw[k] as unknown[];
  check("users", arr("users"), (u) => (isStr(u.name) && isStr(u.email) && oneOf(u.role, ["owner", "admin", "member"]) && isStr(u.color) ? null : "invalid name, email, role or color"));
  check("projects", arr("projects"), (p) => (isStr(p.name) && isStr(p.key) && oneOf(p.status, ["active", "archived"]) && Array.isArray(p.memberIds) ? null : "invalid name, key, status or memberIds"));
  check("labels", arr("labels"), (l) => (isStr(l.name) && isStr(l.color) ? null : "invalid name or color"));
  check("tasks", arr("tasks"), (t) => {
    if (!isStr(t.projectId) || !isStr(t.title) || typeof t.number !== "number") return "invalid projectId, title or number";
    if (!oneOf(t.status, ["todo", "in_progress", "review", "done"])) return "invalid status";
    if (!oneOf(t.priority, ["low", "medium", "high", "urgent"])) return "invalid priority";
    if (!oneOf(t.recurrence, ["none", "daily", "weekly", "monthly"])) return "invalid recurrence";
    if (t.dueDate !== null && !(isStr(t.dueDate) && isValidISODate(t.dueDate))) return "invalid dueDate";
    if (!Array.isArray(t.subtasks) || !Array.isArray(t.timeEntries) || !Array.isArray(t.labelIds)) return "subtasks, timeEntries and labelIds must be arrays";
    if (typeof t.order !== "number") return "invalid order";
    return null;
  });
  check("comments", arr("comments"), (c) => (isStr(c.taskId) && isStr(c.authorId) && isStr(c.body) && isStr(c.createdAt) ? null : "invalid comment"));
  check("activity", arr("activity"), (a) => (isStr(a.type) && isStr(a.message) && isStr(a.at) ? null : "invalid activity"));
  check("notifications", arr("notifications"), (n) => (isStr(n.userId) && isStr(n.message) && typeof n.read === "boolean" ? null : "invalid notification"));
  const s = raw.settings as Record<string, unknown>;
  if (!isStr(s.currentUserId)) errors.push("settings.currentUserId is missing.");
  if (!oneOf(s.theme, ["light", "dark", "system"])) errors.push("settings.theme is invalid.");
  if (!oneOf(s.dateFormat, ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"])) errors.push("settings.dateFormat is invalid.");
  if (s.weekStartsOn !== 0 && s.weekStartsOn !== 1) errors.push("settings.weekStartsOn must be 0 or 1.");
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };

  const data = raw as unknown as AppData;
  if (data.users.length === 0) return { ok: false, errors: ["At least one user is required."] };
  if (!data.users.some((u) => u.id === data.settings.currentUserId)) return { ok: false, errors: ["settings.currentUserId does not match any user."] };
  return { ok: true, data };
}

export function summarizeData(d: AppData) {
  return { users: d.users.length, projects: d.projects.length, tasks: d.tasks.length };
}
