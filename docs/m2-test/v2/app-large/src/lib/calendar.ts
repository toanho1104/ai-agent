import type { ISODate, Task } from "./types";

const p = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m0: number, d: number): ISODate => `${y}-${p(m0 + 1)}-${p(d)}`;

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export interface MonthRef { year: number; month: number } // month 0-11

export function monthOf(date: ISODate): MonthRef {
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) - 1 };
}

export function addMonths(ref: MonthRef, delta: number): MonthRef {
  const t = ref.year * 12 + ref.month + delta;
  return { year: Math.floor(t / 12), month: ((t % 12) + 12) % 12 };
}

export interface CalendarDay { date: ISODate; inMonth: boolean }

/** Full weeks covering the month, starting on `weekStartsOn` (0 = Sunday, 1 = Monday). Pure calendar math (UTC, no DST). */
export function monthGrid(ref: MonthRef, weekStartsOn: 0 | 1): CalendarDay[] {
  const first = new Date(Date.UTC(ref.year, ref.month, 1));
  const lead = (first.getUTCDay() - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(Date.UTC(ref.year, ref.month + 1, 0)).getUTCDate();
  const total = Math.ceil((lead + daysInMonth) / 7) * 7;
  const days: CalendarDay[] = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(Date.UTC(ref.year, ref.month, 1 - lead + i));
    const date = iso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    days.push({ date, inMonth: d.getUTCMonth() === ref.month });
  }
  return days;
}

export function weekdayLabels(weekStartsOn: 0 | 1): string[] {
  const all = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return [...all.slice(weekStartsOn), ...all.slice(0, weekStartsOn)];
}

/** Group tasks with a valid due date by that date. Tasks without a due date are skipped. */
export function tasksByDueDate(tasks: Task[]): Map<ISODate, Task[]> {
  const map = new Map<ISODate, Task[]>();
  for (const t of tasks) {
    if (!t.dueDate) continue;
    const key = t.dueDate.slice(0, 10);
    const list = map.get(key);
    if (list) list.push(t); else map.set(key, [t]);
  }
  return map;
}
