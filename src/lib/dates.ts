import type { DateFormat, ISODate, Recurrence } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export const toISODate = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}
export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}
const daysInMonth = (y: number, m0: number) => new Date(y, m0 + 1, 0).getDate();

/** Adds months keeping the day, clamped to the target month's last day (Jan 31 + 1 = Feb 28/29). */
export function addMonths(s: ISODate, n: number): ISODate {
  const [y, m, d] = s.split("-").map(Number);
  const total = y! * 12 + (m! - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(d!, daysInMonth(ny, nm)))}`;
}

/** Next due date for a recurring task; no due date means "today" is the base. */
export function nextDueDate(due: ISODate | null, rec: Recurrence, today: ISODate): ISODate {
  const base = due ?? today;
  if (rec === "daily") return addDays(base, 1);
  if (rec === "weekly") return addDays(base, 7);
  if (rec === "monthly") return addMonths(base, 1);
  return base;
}

export function formatDate(s: ISODate | null | undefined, fmt: DateFormat): string {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  if (fmt === "dd/MM/yyyy") return `${d}/${m}/${y}`;
  if (fmt === "MM/dd/yyyy") return `${m}/${d}/${y}`;
  return `${y}-${m}-${d}`;
}

export function startOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  const dow = parseISODate(s).getDay();
  return addDays(s, -((dow - weekStartsOn + 7) % 7));
}
/** Inclusive [start, end] of the week containing `s`. */
export function weekRange(s: ISODate, weekStartsOn: 0 | 1): [ISODate, ISODate] {
  const start = startOfWeek(s, weekStartsOn);
  return [start, addDays(start, 6)];
}

/** Whole weeks covering the month, each starting on weekStartsOn. month is 0-based. */
export function monthGrid(year: number, month: number, weekStartsOn: 0 | 1): ISODate[][] {
  const first = toISODate(new Date(year, month, 1));
  const last = toISODate(new Date(year, month + 1, 0));
  const weeks: ISODate[][] = [];
  let cur = startOfWeek(first, weekStartsOn);
  while (cur <= last) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)));
    cur = addDays(cur, 7);
  }
  return weeks;
}

export function relativeTime(iso: string, now: Date): string {
  const sec = Math.round((now.getTime() - new Date(iso).getTime()) / 1000);
  if (sec < 45) return "just now";
  const unit = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"} ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return unit(min, "minute");
  const hr = Math.round(min / 60);
  if (hr < 24) return unit(hr, "hour");
  const day = Math.round(hr / 24);
  if (day < 30) return unit(day, "day");
  const mon = Math.round(day / 30);
  if (mon < 12) return unit(mon, "month");
  return unit(Math.round(day / 365), "year");
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
export const hours = (minutes: number) => Math.round((minutes / 60) * 10) / 10;
