import { formatDueDate, STATUS_LABEL, taskCode } from "./tasks";
import { clip } from "./text";
import { loggedHours } from "./timelog";
import type { AppData } from "./types";

export const EXPORT_HEADER = ["Code", "Title", "Status", "Due", "Logged (h)"];

/** One row per task for the CSV export, in the order of EXPORT_HEADER. Empty cells are "". */
export function exportRows(data: AppData): string[][] {
  const byId = new Map(data.projects.map((p) => [p.id, p]));
  return data.tasks.map((t) => {
    const due = formatDueDate(t.dueDate);
    return [taskCode(t, byId.get(t.projectId)), clip(t.title, 60), STATUS_LABEL[t.status], due === "—" ? "" : due, String(loggedHours(t))];
  });
}

/** CSV text for the whole workspace (header + rows), fields quoted when needed. */
export function toCsv(data: AppData): string {
  const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [EXPORT_HEADER, ...exportRows(data)].map((r) => r.map(q).join(",")).join("\n");
}
