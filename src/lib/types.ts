/** TeamDesk domain types. Shared contract: extend if needed, do not rename existing fields. */

export type ID = string;
/** ISO date "YYYY-MM-DD" (calendar day, no time zone). */
export type ISODate = string;
/** ISO timestamp, e.g. new Date().toISOString(). */
export type ISODateTime = string;

export type Role = "owner" | "admin" | "member";
export interface User { id: ID; name: string; email: string; role: Role; color: string }

export type ProjectStatus = "active" | "archived";
export interface Project {
  id: ID;
  name: string;
  key: string; // 2–5 uppercase letters, unique, used in task codes like "WEB-12"
  description: string;
  color: string; // one of LABEL_COLORS
  status: ProjectStatus;
  memberIds: ID[];
  createdAt: ISODateTime;
}

export interface Label { id: ID; name: string; color: string }

export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type Priority = "low" | "medium" | "high" | "urgent";
export type Recurrence = "none" | "daily" | "weekly" | "monthly";

export interface Subtask { id: ID; title: string; done: boolean }
export interface TimeEntry { id: ID; userId: ID; startedAt: ISODateTime; minutes: number; note?: string }

export interface Task {
  id: ID;
  projectId: ID;
  number: number; // per-project sequence → code `${project.key}-${number}`
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assigneeId: ID | null;
  labelIds: ID[];
  dueDate: ISODate | null;
  estimateHours: number | null;
  subtasks: Subtask[];
  timeEntries: TimeEntry[];
  recurrence: Recurrence;
  order: number; // position inside its status column
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  completedAt: ISODateTime | null;
  /** Set when the recurring copy of this task was created, so it is spawned only once. */
  recurredAt?: ISODateTime;
}

export interface Comment { id: ID; taskId: ID; authorId: ID; body: string; createdAt: ISODateTime }

export type ActivityType =
  | "task.created" | "task.updated" | "task.deleted" | "task.status"
  | "project.created" | "project.updated" | "project.archived"
  | "comment.created" | "comment.deleted" | "member.added" | "member.removed" | "member.role" | "label.changed";
export interface Activity { id: ID; type: ActivityType; actorId: ID; projectId: ID | null; taskId: ID | null; message: string; at: ISODateTime }

export interface Notification { id: ID; userId: ID; message: string; href: string; read: boolean; at: ISODateTime }

export type Theme = "light" | "dark" | "system";
export type DateFormat = "dd/MM/yyyy" | "MM/dd/yyyy" | "yyyy-MM-dd";
export interface Settings { currentUserId: ID; theme: Theme; dateFormat: DateFormat; weekStartsOn: 0 | 1 }

export interface AppData {
  version: 1;
  users: User[];
  projects: Project[];
  labels: Label[];
  tasks: Task[];
  comments: Comment[];
  activity: Activity[];
  notifications: Notification[];
  settings: Settings;
  /** Running timers, at most one per user. Survives reload. */
  /** Last issued task number per project; numbers are never reused. */
  nextNumber?: Record<ID, number>;
  timers?: { userId: ID; taskId: ID; startedAt: ISODateTime }[];
}

/** The only colors allowed for projects, labels and avatars. */
export const LABEL_COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#8b5cf6", "#64748b"] as const;
