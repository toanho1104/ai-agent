import { LABEL_COLORS, type AppData, type Label, type Project } from "./types";

export type Errors<K extends string = string> = Partial<Record<K, string>>;

export function validateTaskForm(v: { title: string; projectId: string; estimate: string }): Errors<"title" | "projectId" | "estimate"> {
  const e: Errors<"title" | "projectId" | "estimate"> = {};
  const title = v.title.trim();
  if (!title) e.title = "Title is required";
  else if (title.length > 120) e.title = "Title must be 120 characters or fewer";
  if (!v.projectId) e.projectId = "Project is required";
  if (v.estimate.trim() !== "") {
    const n = Number(v.estimate);
    if (!Number.isFinite(n) || n < 0.5 || n > 100) e.estimate = "Estimate must be between 0.5 and 100 hours";
    else if (Math.round(n * 2) !== n * 2) e.estimate = "Estimate must be in steps of 0.5";
  }
  return e;
}

export function validateProjectForm(v: { name: string; key: string }, projects: Project[], editingId?: string): Errors<"name" | "key"> {
  const e: Errors<"name" | "key"> = {};
  const name = v.name.trim();
  if (!name) e.name = "Name is required";
  else if (name.length > 60) e.name = "Name must be 60 characters or fewer";
  if (!/^[A-Z]{2,5}$/.test(v.key)) e.key = "Key must be 2–5 uppercase letters";
  else if (projects.some((p) => p.key === v.key && p.id !== editingId)) e.key = "This key is already used";
  return e;
}

export function validateLabelName(name: string, labels: Label[], editingId?: string): string | null {
  const n = name.trim();
  if (!n) return "Name is required";
  if (n.length > 24) return "Name must be 24 characters or fewer";
  if (labels.some((l) => l.id !== editingId && l.name.toLowerCase() === n.toLowerCase())) return "A label with this name already exists";
  return null;
}

export function validateMemberForm(v: { name: string; email: string }, data: AppData): Errors<"name" | "email"> {
  const e: Errors<"name" | "email"> = {};
  if (!v.name.trim()) e.name = "Name is required";
  const email = v.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address";
  else if (data.users.some((u) => u.email.toLowerCase() === email)) e.email = "This email is already used";
  return e;
}

export const isPaletteColor = (c: string): boolean => (LABEL_COLORS as readonly string[]).includes(c);
