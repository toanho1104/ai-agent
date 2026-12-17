import type { DateFormat, ISODate, ISODateTime, TaskStatus } from "./types";

const p2 = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date): ISODate {
  return `${String(d.getFullYear()).padStart(4, "0")}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(2000, 0, 1);
  dt.setFullYear(y, m - 1, d);
  dt.setHours(0, 0, 0, 0);
  return dt;
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function addMonthsClamped(iso: ISODate, n: number): ISODate {
  const [y, m, day] = iso.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total - ny * 12;
  const last = new Date(ny, nm + 1, 0).getDate();
  return `${String(ny).padStart(4, "0")}-${p2(nm + 1)}-${p2(Math.min(day, last))}`;
}

/** a - b in whole calendar days (DST safe). */
export function diffDays(a: ISODate, b: ISODate): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000);
}

export function startOfWeek(iso: ISODate, weekStartsOn: 0 | 1): ISODate {
  const dow = parseISODate(iso).getDay();
  return addDays(iso, -((dow - weekStartsOn + 7) % 7));
}

export function endOfWeek(iso: ISODate, weekStartsOn: 0 | 1): ISODate {
  return addDays(startOfWeek(iso, weekStartsOn), 6);
}

export function formatDate(iso: ISODate, fmt: DateFormat): string {
  const [y, m, d] = iso.split("-");
  if (fmt === "dd/MM/yyyy") return `${d}/${m}/${y}`;
  if (fmt === "MM/dd/yyyy") return `${m}/${d}/${y}`;
  return iso;
}

export function relativeTime(at: ISODateTime, now: Date): string {
  const secs = (now.getTime() - new Date(at).getTime()) / 1000;
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"} ago`;
  if (!(secs >= 60)) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return unit(mins, "minute");
  const hours = Math.floor(mins / 60);
  if (hours < 24) return unit(hours, "hour");
  const days = Math.floor(hours / 24);
  if (days < 7) return unit(days, "day");
  if (days < 30) return unit(Math.floor(days / 7), "week");
  if (days < 365) return unit(Math.floor(days / 30), "month");
  return unit(Math.floor(days / 365), "year");
}

/** 42 days (6 weeks) covering the month, starting on the week start. */
export function monthGrid(year: number, month0: number, weekStartsOn: 0 | 1): ISODate[] {
  const first = toISODate(new Date(year, month0, 1));
  const start = startOfWeek(first, weekStartsOn);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function weekdayLabels(weekStartsOn: 0 | 1): string[] {
  const all = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return weekStartsOn === 1 ? [...all.slice(1), all[0]] : all;
}

export function isOverdue(due: ISODate | null, today: ISODate, status: TaskStatus): boolean {
  return !!due && status !== "done" && due < today;
}
