import type { Priority, Recurrence, TaskStatus } from "./types";
import type { Tone } from "@/components/ui";

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];
export const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
export const RECURRENCES: Recurrence[] = ["none", "daily", "weekly", "monthly"];
export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" };
export const STATUS_TONE: Record<TaskStatus, Tone> = { todo: "neutral", in_progress: "info", review: "warning", done: "success" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
export const PRIORITY_TONE: Record<Priority, Tone> = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };
export const PRIORITY_RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };
export const RECURRENCE_LABEL: Record<Recurrence, string> = { none: "Does not repeat", daily: "Daily", weekly: "Weekly", monthly: "Monthly" };
export const STORAGE_KEY = "teamdesk:data";
