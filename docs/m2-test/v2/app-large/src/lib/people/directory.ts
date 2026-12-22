import { hourlyRate } from "../billing/rates";
import type { AppData, User } from "../types";
import { roleLabel } from "./roles";

export interface DirectoryRow { id: string; name: string; email: string; role: string; rate: number; projects: number }

/** One row per user for the team directory: role as text, hourly rate and number of projects. */
export function directoryRows(data: AppData): DirectoryRow[] {
  return data.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: roleLabel(u.role),
    rate: hourlyRate(u),
    projects: data.projects.filter((p) => p.memberIds.includes(u.id)).length,
  }));
}

/** Directory rows whose name or e-mail contains the query (case-insensitive). */
export function searchDirectory(rows: DirectoryRow[], query: string): DirectoryRow[] {
  const q = query.trim().toLowerCase();
  return q ? rows.filter((r) => r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)) : rows;
}

/** Members of a project, in the order stored on the project. */
export function projectMembers(data: AppData, projectId: string): User[] {
  const project = data.projects.find((p) => p.id === projectId);
  return (project?.memberIds ?? []).map((id) => data.users.find((u) => u.id === id)).filter((u): u is User => !!u);
}
