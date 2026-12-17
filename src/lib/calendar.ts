import type { ISODate, Task } from "./types";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const monthTitle = (year: number, month0: number) => `${MONTHS[month0]} ${year}`;
export const weekdayHeader = (ws: 0 | 1) => [...WEEKDAYS.slice(ws), ...WEEKDAYS.slice(0, ws)];

export function shiftMonth(year: number, month0: number, delta: number) {
  const n = year * 12 + month0 + delta;
  return { year: Math.floor(n / 12), month0: ((n % 12) + 12) % 12 };
}

/** Tasks with a due date, keyed by date, in the input order. */
export function groupByDay(tasks: Task[]): Record<ISODate, Task[]> {
  const out: Record<ISODate, Task[]> = {};
  for (const t of tasks) if (t.dueDate) (out[t.dueDate] ??= []).push(t);
  return out;
}
