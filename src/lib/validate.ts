import { LABEL_COLORS } from "./types";
import type { AppData, ID, ISODate, Priority, Recurrence, Role, TaskStatus } from "./types";

export interface TaskInput {
  projectId: ID;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  assigneeId?: ID | null;
  labelIds?: ID[];
  dueDate?: ISODate | null;
  estimateHours?: number | null;
  recurrence?: Recurrence;
}
export interface ProjectInput { name: string; key: string; description?: string; color?: string; memberIds?: ID[] }
export interface LabelInput { name: string; color: string }
export interface MemberInput { name: string; email: string; role: Role }
export type Errors = { errors: Record<string, string> };

const isColor = (c: string) => (LABEL_COLORS as readonly string[]).includes(c);

export function validateTaskInput(d: AppData, i: Partial<TaskInput>): Errors {
  const errors: Errors["errors"] = {};
  const project = d.projects.find((p) => p.id === i.projectId);
  if (!i.title?.trim()) errors.title = "Title is required";
  else if (i.title.trim().length > 120) errors.title = "Title must be at most 120 characters";
  if (!project) errors.projectId = "Project is required";
  else if (project.status === "archived") errors.projectId = "Project is archived";
  if (i.assigneeId && project && !project.memberIds.includes(i.assigneeId)) errors.assigneeId = "Assignee must be a project member";
  const e = i.estimateHours;
  if (e !== null && e !== undefined && (!Number.isFinite(e) || e < 0.5 || e > 100 || (e * 2) % 1 !== 0)) errors.estimateHours = "Estimate must be 0.5 to 100 hours in steps of 0.5";
  if (i.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(i.dueDate)) errors.dueDate = "Invalid date";
  return { errors };
}

export function validateProjectInput(d: AppData, i: Partial<ProjectInput>, editingId?: ID): Errors {
  const errors: Errors["errors"] = {};
  if (!i.name?.trim()) errors.name = "Name is required";
  else if (i.name.trim().length > 60) errors.name = "Name must be at most 60 characters";
  if (!i.key || !/^[A-Z]{2,5}$/.test(i.key)) errors.key = "Key must be 2 to 5 uppercase letters";
  else if (d.projects.some((p) => p.key === i.key && p.id !== editingId)) errors.key = "Key is already used";
  if (i.color && !isColor(i.color)) errors.color = "Pick a color from the palette";
  return { errors };
}

export function validateLabelInput(d: AppData, i: Partial<LabelInput>, editingId?: ID): Errors {
  const errors: Errors["errors"] = {};
  const name = i.name?.trim() ?? "";
  if (!name) errors.name = "Name is required";
  else if (name.length > 24) errors.name = "Name must be at most 24 characters";
  else if (d.labels.some((l) => l.id !== editingId && l.name.toLowerCase() === name.toLowerCase())) errors.name = "Name is already used";
  if (i.color && !isColor(i.color)) errors.color = "Pick a color from the palette";
  return { errors };
}

export function validateMemberInput(d: AppData, i: Partial<MemberInput>): Errors {
  const errors: Errors["errors"] = {};
  if (!i.name?.trim()) errors.name = "Name is required";
  const email = i.email?.trim() ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email";
  else if (d.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) errors.email = "Email is already used";
  if (!i.role) errors.role = "Role is required";
  return { errors };
}
