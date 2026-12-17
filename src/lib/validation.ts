import { LABEL_COLORS, type AppData, type ID, type Project, type User } from "./types";

export type Errors = Record<string, string>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateTaskInput(i: { title: string; projectId: string; estimateHours: number | null | undefined }): Errors {
  const e: Errors = {};
  if (!i.title.trim()) e.title = "Title is required.";
  else if (i.title.trim().length > 120) e.title = "Title must be 120 characters or fewer.";
  if (!i.projectId) e.projectId = "Project is required.";
  if (i.estimateHours !== null && i.estimateHours !== undefined) {
    const h = i.estimateHours;
    if (!Number.isFinite(h) || h < 0.5 || h > 100) e.estimateHours = "Estimate must be between 0.5 and 100 hours.";
    else if ((h * 2) % 1 !== 0) e.estimateHours = "Estimate must be in steps of 0.5 hours.";
  }
  return e;
}

export function validateProjectInput(i: { name: string; key: string; color: string }, projects: Pick<Project, "id" | "key">[], editingId?: ID): Errors {
  const e: Errors = {};
  if (!i.name.trim()) e.name = "Name is required.";
  else if (i.name.trim().length > 60) e.name = "Name must be 60 characters or fewer.";
  if (!/^[A-Z]{2,5}$/.test(i.key)) e.key = "Key must be 2–5 uppercase letters.";
  else if (projects.some((p) => p.key === i.key && p.id !== editingId)) e.key = "This key is already used by another project.";
  if (!(LABEL_COLORS as readonly string[]).includes(i.color)) e.color = "Pick a color from the palette.";
  return e;
}

export function validateLabelInput(name: string, labels: { id: ID; name: string }[], editingId?: ID): string | null {
  const n = name.trim();
  if (!n) return "Name is required.";
  if (n.length > 24) return "Name must be 24 characters or fewer.";
  if (labels.some((l) => l.id !== editingId && l.name.toLowerCase() === n.toLowerCase())) return "A label with this name already exists.";
  return null;
}

export function validateMemberInput(i: { name: string; email: string }, users: Pick<User, "email">[]): Errors {
  const e: Errors = {};
  if (!i.name.trim()) e.name = "Name is required.";
  if (!i.email.trim()) e.email = "Email is required.";
  else if (!EMAIL.test(i.email.trim())) e.email = "Enter a valid email address.";
  else if (users.some((u) => u.email.toLowerCase() === i.email.trim().toLowerCase())) e.email = "This email is already used by a member.";
  return e;
}

export function validateTimeInput(minutes: number, date: string): Errors {
  const e: Errors = {};
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440 || !Number.isInteger(minutes)) e.minutes = "Enter whole minutes between 1 and 1440.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) e.date = "Pick a date.";
  return e;
}

/** Returns a reason the role change is not allowed, or null. */
export function roleChangeError(d: AppData, actorId: ID, targetId: ID, role: User["role"]): string | null {
  const actor = d.users.find((u) => u.id === actorId);
  const target = d.users.find((u) => u.id === targetId);
  if (!actor || !target) return "Member not found.";
  if (actor.role === "member") return "Only owners and admins can change roles.";
  if (actor.role === "admin" && (target.role === "owner" || role === "owner")) return "Only an owner can change owner roles.";
  if (target.role === "owner" && role !== "owner" && d.users.filter((u) => u.role === "owner").length <= 1) return "There must always be at least one owner.";
  return null;
}
export function removeMemberError(d: AppData, actorId: ID, targetId: ID): string | null {
  const actor = d.users.find((u) => u.id === actorId);
  const target = d.users.find((u) => u.id === targetId);
  if (!actor || !target) return "Member not found.";
  if (actor.role === "member") return "Only owners and admins can remove members.";
  if (actorId === targetId) return "You can't remove yourself.";
  if (target.role === "owner" && d.users.filter((u) => u.role === "owner").length <= 1) return "There must always be at least one owner.";
  if (actor.role === "admin" && target.role === "owner") return "Only an owner can remove an owner.";
  return null;
}
