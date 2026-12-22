import { daysBetween } from "../dates/ranges";
import { workdaysBetween as businessDays } from "../dates/workdays";
import { addDays, localDay } from "../stats";
import type { AppData, ISODate, Task } from "../types";
import { mean, roundTo } from "../util/num";

/** First and last day of the calendar week a date falls in, for a week starting on Sunday (0) or Monday (1). */
export function weekBounds(date: ISODate, weekStartsOn: 0 | 1): { from: ISODate; to: ISODate } {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const back = (new Date(y, m - 1, d).getDay() - weekStartsOn + 7) % 7;
  const from = addDays(date, -back);
  return { from, to: addDays(from, 6) };
}

/** Tasks completed in the 7 days ending today. */
export function weeklyThroughput(tasks: Task[], today: ISODate): number {
  const from = addDays(today, -6);
  return tasks.filter((t) => {
    const day = localDay(t.completedAt);
    return day !== null && day >= from && day <= today;
  }).length;
}

/** Average time from creation to completion of the finished tasks, in days (one decimal); 0 when none are finished. */
export function cycleTime(tasks: Task[]): number {
  const spans = tasks.filter((t) => t.completedAt).map((t) => daysBetween(localDay(t.createdAt)!, localDay(t.completedAt)!));
  return roundTo(mean(spans), 1);
}

/** Tasks being worked on right now (in progress or in review). */
export function wipCount(tasks: Task[]): number {
  return tasks.filter((t) => t.status === "in_progress" || t.status === "review").length;
}

/** Ids of the active projects whose finished tasks took more than 5 days on average. */
export function slowProjects(data: AppData): string[] {
  return data.projects
    .filter((p) => p.status === "active" && cycleTime(data.tasks.filter((t) => t.projectId === p.id)) > 5)
    .map((p) => p.id);
}

/** Completed tasks per working day over a period, first and last day both included. */
export function throughputPerWorkday(tasks: Task[], from: ISODate, to: ISODate): number {
  const done = tasks.filter((t) => {
    const day = localDay(t.completedAt);
    return day !== null && day >= from && day <= to;
  }).length;
  const days = businessDays(from, to);
  return days === 0 ? 0 : roundTo(done / days, 2);
}
