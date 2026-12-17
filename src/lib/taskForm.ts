import type { AppData, ID, Priority, Recurrence, TaskStatus } from "./types";
import { isValidISODate } from "./dates";

export interface TaskFormValues {
  title: string; projectId: ID; description: string; status: TaskStatus; priority: Priority;
  assigneeId: ID | ""; labelIds: ID[]; dueDate: string; estimate: string; recurrence: Recurrence;
}

export function validateTaskForm(v: TaskFormValues, d: Pick<AppData, "projects">): Partial<Record<keyof TaskFormValues, string>> {
  const e: Partial<Record<keyof TaskFormValues, string>> = {};
  const title = v.title.trim();
  if (!title) e.title = "Title is required";
  else if (title.length > 120) e.title = "Title must be 120 characters or fewer";
  const project = d.projects.find((p) => p.id === v.projectId);
  if (!v.projectId || !project) e.projectId = "Project is required";
  if (v.assigneeId && project && !project.memberIds.includes(v.assigneeId)) e.assigneeId = "Assignee must be a member of the project";
  if (v.dueDate && !isValidISODate(v.dueDate)) e.dueDate = "Enter a valid date";
  if (v.estimate !== "") {
    const n = Number(v.estimate);
    if (!Number.isFinite(n) || n < 0.5 || n > 100) e.estimate = "Estimate must be between 0.5 and 100 hours";
    else if (Math.round(n * 2) !== n * 2) e.estimate = "Estimate must be in steps of 0.5";
  }
  return e;
}
