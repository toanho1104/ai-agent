import { LABEL_COLORS } from "./types";
import type { AppData, ID, Label, Notification, Project, Role, Settings, User } from "./types";
import { actorOf, log, uid, stamp } from "./internal";
import type { LabelInput, MemberInput, ProjectInput } from "./validate";


export function createProject(d: AppData, i: ProjectInput): { data: AppData; project: Project } {
  const project: Project = {
    id: uid("p"), name: i.name.trim(), key: i.key, description: i.description ?? "", color: i.color ?? LABEL_COLORS[0],
    status: "active", memberIds: i.memberIds ?? [actorOf(d).id], createdAt: stamp(),
  };
  const data = log({ ...d, projects: [...d.projects, project] }, "project.created", (a) => `${a} created project ${project.name}`, project.id, null);
  return { data, project };
}

export function updateProject(d: AppData, id: ID, patch: Partial<ProjectInput>): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const next = { ...p, ...patch, name: patch.name?.trim() ?? p.name };
  const dropped = p.memberIds.filter((m) => !next.memberIds.includes(m));
  const tasks = dropped.length ? d.tasks.map((t) => (t.projectId === id && t.assigneeId && dropped.includes(t.assigneeId) ? { ...t, assigneeId: null, updatedAt: stamp() } : t)) : d.tasks;
  return log({ ...d, tasks, projects: d.projects.map((x) => (x.id === id ? next : x)) }, "project.updated", (a) => `${a} updated project ${next.name}`, id, null);
}

export function setProjectArchived(d: AppData, id: ID, archived: boolean): AppData {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return d;
  const status = archived ? "archived" : "active";
  return log({ ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, status } : x)) }, "project.archived", (a) => `${a} ${archived ? "archived" : "unarchived"} project ${p.name}`, id, null);
}

export function createLabel(d: AppData, i: LabelInput): { data: AppData; label: Label } {
  const label: Label = { id: uid("l"), name: i.name.trim(), color: i.color };
  return { data: log({ ...d, labels: [...d.labels, label] }, "label.changed", (a) => `${a} created label ${label.name}`, null, null), label };
}

export function updateLabel(d: AppData, id: ID, patch: Partial<LabelInput>): AppData {
  const l = d.labels.find((x) => x.id === id);
  if (!l) return d;
  const next = { ...l, ...patch, name: patch.name?.trim() ?? l.name };
  return log({ ...d, labels: d.labels.map((x) => (x.id === id ? next : x)) }, "label.changed", (a) => `${a} updated label ${next.name}`, null, null);
}

export function deleteLabel(d: AppData, id: ID): AppData {
  const l = d.labels.find((x) => x.id === id);
  if (!l) return d;
  const tasks = d.tasks.map((t) => (t.labelIds.includes(id) ? { ...t, labelIds: t.labelIds.filter((x) => x !== id), updatedAt: stamp() } : t));
  return log({ ...d, labels: d.labels.filter((x) => x.id !== id), tasks }, "label.changed", (a) => `${a} deleted label ${l.name}`, null, null);
}

const canManage = (d: AppData) => actorOf(d).role !== "member";
const owners = (d: AppData) => d.users.filter((u) => u.role === "owner").length;

export function addMember(d: AppData, i: MemberInput): { data: AppData; user: User } {
  const user: User = { id: uid("u"), name: i.name.trim(), email: i.email.trim(), role: i.role, color: LABEL_COLORS[d.users.length % LABEL_COLORS.length]! };
  if (!canManage(d)) return { data: d, user };
  return { data: log({ ...d, users: [...d.users, user] }, "member.added", (a) => `${a} added ${user.name} to the team`, null, null), user };
}

/** Blocked (returns d) for non-managers and for demoting the last owner. */
export function setRole(d: AppData, id: ID, role: Role): AppData {
  const u = d.users.find((x) => x.id === id);
  if (!u || !canManage(d) || u.role === role || (u.role === "owner" && owners(d) < 2)) return d;
  return log({ ...d, users: d.users.map((x) => (x.id === id ? { ...x, role } : x)) }, "member.role", (a) => `${a} changed ${u.name} to ${role}`, null, null);
}

/** Blocked for non-managers, self, and the last owner. Unassigns their tasks. */
export function removeMember(d: AppData, id: ID): AppData {
  const u = d.users.find((x) => x.id === id);
  if (!u || !canManage(d) || id === actorOf(d).id || (u.role === "owner" && owners(d) < 2)) return d;
  const next: AppData = {
    ...d,
    users: d.users.filter((x) => x.id !== id),
    tasks: d.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null, updatedAt: stamp() } : t)),
    projects: d.projects.map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id) })),
    timers: d.timers?.filter((t) => t.userId !== id),
  };
  return log(next, "member.removed", (a) => `${a} removed ${u.name} from the team`, null, null);
}

export const updateSettings = (d: AppData, patch: Partial<Settings>): AppData => ({ ...d, settings: { ...d.settings, ...patch } });

export const updateUser = (d: AppData, id: ID, patch: Partial<Pick<User, "name" | "color">>): AppData =>
  ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) });

const markRead = (d: AppData, pred: (n: Notification) => boolean): AppData =>
  ({ ...d, notifications: d.notifications.map((n) => (pred(n) ? { ...n, read: true } : n)) });
export const markNotificationRead = (d: AppData, id: ID): AppData => markRead(d, (n) => n.id === id);
export const markAllRead = (d: AppData): AppData => markRead(d, (n) => n.userId === d.settings.currentUserId);
