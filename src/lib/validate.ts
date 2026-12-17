import type { AppData } from "./types";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => typeof v === "string";

export type ValidationResult = { ok: true; data: AppData } | { ok: false; errors: string[] };

/** Validates untrusted JSON (localStorage or an imported file) as AppData. */
export function validateAppData(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObj(input)) return { ok: false, errors: ["File is not a JSON object."] };
  if (input.version !== 1) errors.push(`Unsupported version: ${JSON.stringify(input.version) ?? "missing"} (expected 1).`);
  const arrays: Array<[string, Array<[string, (v: unknown) => boolean]>]> = [
    ["users", [["id", str], ["name", str], ["email", str], ["role", (v) => ["owner", "admin", "member"].includes(v as string)], ["color", str]]],
    ["projects", [["id", str], ["name", str], ["key", str], ["status", (v) => v === "active" || v === "archived"], ["memberIds", Array.isArray]]],
    ["labels", [["id", str], ["name", str], ["color", str]]],
    ["tasks", [["id", str], ["projectId", str], ["number", (v) => typeof v === "number"], ["title", str], ["status", (v) => ["todo", "in_progress", "review", "done"].includes(v as string)], ["priority", (v) => ["low", "medium", "high", "urgent"].includes(v as string)], ["labelIds", Array.isArray], ["subtasks", Array.isArray], ["timeEntries", Array.isArray]]],
    ["comments", [["id", str], ["taskId", str], ["authorId", str], ["body", str]]],
    ["activity", [["id", str], ["message", str], ["at", str]]],
    ["notifications", [["id", str], ["userId", str], ["message", str], ["read", (v) => typeof v === "boolean"]]],
  ];
  for (const [key, fields] of arrays) {
    const arr = input[key];
    if (!Array.isArray(arr)) { errors.push(`"${key}" must be an array.`); continue; }
    arr.forEach((item, i) => {
      if (!isObj(item)) return errors.push(`${key}[${i}] must be an object.`);
      for (const [f, ok] of fields) if (!ok(item[f])) { errors.push(`${key}[${i}].${f} is missing or invalid.`); break; }
    });
  }
  const s = input.settings;
  if (!isObj(s) || !str(s.currentUserId) || !["light", "dark", "system"].includes(s.theme as string) || !["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"].includes(s.dateFormat as string) || (s.weekStartsOn !== 0 && s.weekStartsOn !== 1))
    errors.push('"settings" is missing or invalid.');
  else if (Array.isArray(input.users) && !input.users.some((u) => isObj(u) && u.id === s.currentUserId)) errors.push("settings.currentUserId does not match any user.");
  if (input.timers !== undefined && !Array.isArray(input.timers)) errors.push('"timers" must be an array.');
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };
  return { ok: true, data: { ...(input as unknown as AppData), timers: (input.timers as AppData["timers"]) ?? [] } };
}
