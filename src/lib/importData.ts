import type { AppData } from "./types";

const ARRAYS = ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"] as const;

export type ImportResult =
  | { ok: true; data: AppData; counts: { users: number; projects: number; tasks: number } }
  | { ok: false; errors: string[] };

export function validateImport(raw: string): ImportResult {
  let o: Record<string, unknown>;
  try {
    const p: unknown = JSON.parse(raw);
    if (!p || typeof p !== "object" || Array.isArray(p)) return { ok: false, errors: ["File must contain a JSON object"] };
    o = p as Record<string, unknown>;
  } catch {
    return { ok: false, errors: ["File is not valid JSON"] };
  }
  const errors: string[] = [];
  if (o.version !== 1) errors.push(`Unsupported or missing version (expected 1, got ${JSON.stringify(o.version) ?? "none"})`);
  for (const k of ARRAYS) if (!Array.isArray(o[k])) errors.push(`Missing or invalid "${k}" list`);
  if (!o.settings || typeof o.settings !== "object") errors.push('Missing "settings"');
  if (errors.length) return { ok: false, errors };
  const data = o as unknown as AppData;
  return { ok: true, data, counts: { users: data.users.length, projects: data.projects.length, tasks: data.tasks.length } };
}
