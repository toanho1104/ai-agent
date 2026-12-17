import type { AppData, Label, Project, User } from "./types";
import { LABEL_COLORS } from "./types";

export type Errors<K extends string = string> = Partial<Record<K, string>>;

export interface TaskInput {
  title: string;
  projectId: string;
  estimateHours: number | null;
}
export function validateTask(i: TaskInput): Errors<"title" | "projectId" | "estimateHours"> {
  const e: Errors<"title" | "projectId" | "estimateHours"> = {};
  const t = i.title.trim();
  if (!t) e.title = "Title is required";
  else if (t.length > 120) e.title = "Title must be at most 120 characters";
  if (!i.projectId) e.projectId = "Project is required";
  if (i.estimateHours !== null) {
    const h = i.estimateHours;
    if (!Number.isFinite(h) || h < 0.5 || h > 100) e.estimateHours = "Estimate must be between 0.5 and 100 hours";
    else if (Math.round(h * 2) !== h * 2) e.estimateHours = "Estimate must be in steps of 0.5 hours";
  }
  return e;
}

export function validateProject(
  i: { name: string; key: string; color: string },
  projects: Project[],
  editingId?: string,
): Errors<"name" | "key" | "color"> {
  const e: Errors<"name" | "key" | "color"> = {};
  const name = i.name.trim();
  if (!name) e.name = "Name is required";
  else if (name.length > 60) e.name = "Name must be at most 60 characters";
  if (!/^[A-Z]{2,5}$/.test(i.key)) e.key = "Key must be 2–5 uppercase letters";
  else if (projects.some((p) => p.key === i.key && p.id !== editingId)) e.key = "Key is already used by another project";
  if (!(LABEL_COLORS as readonly string[]).includes(i.color)) e.color = "Pick a color from the palette";
  return e;
}

export function validateLabel(name: string, color: string, labels: Label[], editingId?: string): Errors<"name" | "color"> {
  const e: Errors<"name" | "color"> = {};
  const n = name.trim();
  if (!n) e.name = "Name is required";
  else if (n.length > 24) e.name = "Name must be at most 24 characters";
  else if (labels.some((l) => l.id !== editingId && l.name.toLowerCase() === n.toLowerCase())) e.name = "A label with this name already exists";
  if (!(LABEL_COLORS as readonly string[]).includes(color)) e.color = "Pick a color from the palette";
  return e;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateUser(i: { name: string; email: string }, users: User[]): Errors<"name" | "email"> {
  const e: Errors<"name" | "email"> = {};
  if (!i.name.trim()) e.name = "Name is required";
  else if (i.name.trim().length > 60) e.name = "Name must be at most 60 characters";
  const email = i.email.trim();
  if (!email) e.email = "Email is required";
  else if (!EMAIL_RE.test(email)) e.email = "Enter a valid email address";
  else if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) e.email = "A member with this email already exists";
  return e;
}

/** Can this user be removed? Returns a reason when not. */
export function canRemoveUser(d: AppData, userId: string, actorId: string): string | null {
  const u = d.users.find((x) => x.id === userId);
  if (!u) return "Member not found";
  if (userId === actorId) return "You can't remove yourself";
  if (u.role === "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return "There must always be one owner";
  return null;
}
export function canChangeRole(d: AppData, userId: string, role: User["role"]): string | null {
  const u = d.users.find((x) => x.id === userId);
  if (!u) return "Member not found";
  if (u.role === "owner" && role !== "owner" && d.users.filter((x) => x.role === "owner").length <= 1) return "There must always be one owner";
  return null;
}
