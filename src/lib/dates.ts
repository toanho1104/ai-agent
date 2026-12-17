import type { DateFormat, ISODate, ISODateTime } from "./types";

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

export function fmtISO(d: Date): ISODate {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return fmtISO(d);
}

export function daysInMonth(y: number, m0: number): number {
  return new Date(y, m0 + 1, 0).getDate();
}

/** Adds months, clamping the day to the target month's last day (Jan 31 -> Feb 28/29). */
export function addMonths(s: ISODate, n: number): ISODate {
  const [y, m, d] = s.split("-").map(Number);
  const total = y! * 12 + (m! - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const nd = Math.min(d!, daysInMonth(ny, nm));
  return fmtISO(new Date(ny, nm, nd));
}

/** First day of the week containing `s`. weekStartsOn: 0 = Sunday, 1 = Monday. */
export function startOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  const d = parseISODate(s);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(s, -diff);
}

export function endOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  return addDays(startOfWeek(s, weekStartsOn), 6);
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86400000);
}

export function formatDate(s: ISODate | null | undefined, format: DateFormat): string {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  if (!y || !m || !d) return s;
  if (format === "dd/MM/yyyy") return `${d}/${m}/${y}`;
  if (format === "MM/dd/yyyy") return `${m}/${d}/${y}`;
  return `${y}-${m}-${d}`;
}

export function formatDateTime(iso: ISODateTime, format: DateFormat): string {
  const dt = new Date(iso);
  if (isNaN(dt.getTime())) return iso;
  const date = formatDate(fmtISO(dt), format);
  return `${date} ${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
}

/** Local calendar day of an ISO timestamp. */
export function dateOf(iso: ISODateTime): ISODate {
  return fmtISO(new Date(iso));
}

export function relativeTime(iso: ISODateTime, nowDate: Date): string {
  const diff = Math.round((nowDate.getTime() - new Date(iso).getTime()) / 1000);
  if (diff < 45) return "just now";
  const plural = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"}`;
  if (diff < 0) return "in the future";
  const min = Math.round(diff / 60);
  if (min < 60) return `${plural(min, "minute")} ago`;
  const hr = Math.round(diff / 3600);
  if (hr < 24) return `${plural(hr, "hour")} ago`;
  const day = Math.round(diff / 86400);
  if (day < 30) return `${plural(day, "day")} ago`;
  const mo = Math.round(day / 30);
  if (mo < 12) return `${plural(mo, "month")} ago`;
  return `${plural(Math.round(day / 365), "year")} ago`;
}

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return fmtISO(parseISODate(s)) === s;
}
