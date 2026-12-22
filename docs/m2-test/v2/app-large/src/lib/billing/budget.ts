import { workdaysBetween } from "../dates/workdays";
import { localDay } from "../stats";
import type { AppData, ISODate } from "../types";
import { roundTo, share } from "../util/num";
import { hourlyRate } from "./rates";

/** Agreed budget per project id, in dollars. */
export const PROJECT_BUDGET: Record<string, number> = { p1: 1500, p2: 1200, p3: 400, p4: 300 };

/** Money spent on a project so far, in dollars: logged hours times each person's rate. */
export function costToDate(data: AppData, projectId: string): number {
  let sum = 0;
  for (const t of data.tasks) {
    if (t.projectId !== projectId) continue;
    for (const e of t.timeEntries) {
      const user = data.users.find((u) => u.id === e.userId);
      if (user) sum += (e.minutes / 60) * hourlyRate(user);
    }
  }
  return roundTo(sum);
}

/** Dollars left in the project's budget (negative when overspent). */
export function budgetLeft(data: AppData, projectId: string): number {
  return roundTo((PROJECT_BUDGET[projectId] ?? 0) - costToDate(data, projectId));
}

/** Spent part of the budget as a whole-number percentage (can exceed 100). */
export function budgetUsed(data: AppData, projectId: string): number {
  return share(costToDate(data, projectId), PROJECT_BUDGET[projectId] ?? 0);
}

/** Average dollars spent per working day since the project started. */
export function burnRate(data: AppData, projectId: string, today: ISODate): number {
  const project = data.projects.find((p) => p.id === projectId);
  const start = localDay(project?.createdAt ?? null);
  if (!start) return 0;
  const days = workdaysBetween(start, today);
  return days === 0 ? 0 : roundTo(costToDate(data, projectId) / days);
}
