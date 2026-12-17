import type { DateFormat, ISODate, ISODateTime } from "./types";

/** The single place the app reads the real clock. Tests can mock it with vi.useFakeTimers / vi.setSystemTime. */
export function now(): Date {
  return new Date();
}
export function nowISO(): ISODateTime {
  return now().toISOString();
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day of a Date as YYYY-MM-DD. */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function todayISO(ref: Date = now()): ISODate {
  return toISODate(ref);
}
export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}
export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}
export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}
/** Adds months keeping the day of month, clamped to the last day (Jan 31 + 1 month = Feb 28/29). */
export function addMonthsClamped(s: ISODate, n: number): ISODate {
  const [y, m, d] = s.split("-").map(Number);
  const total = y! * 12 + (m! - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(d!, daysInMonth(ny, nm)))}`;
}
export function startOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  const d = parseISODate(s);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(s, -diff);
}
export function weekRange(s: ISODate, weekStartsOn: 0 | 1): [ISODate, ISODate] {
  const start = startOfWeek(s, weekStartsOn);
  return [start, addDays(start, 6)];
}
export function formatDate(s: ISODate | null | undefined, fmt: DateFormat): string {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  if (fmt === "dd/MM/yyyy") return `${d}/${m}/${y}`;
  if (fmt === "MM/dd/yyyy") return `${m}/${d}/${y}`;
  return `${y}-${m}-${d}`;
}
export function formatDateTime(iso: ISODateTime, fmt: DateFormat): string {
  const d = new Date(iso);
  return `${formatDate(toISODate(d), fmt)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function relativeTime(iso: ISODateTime, ref: Date = now()): string {
  const diff = Math.round((ref.getTime() - new Date(iso).getTime()) / 1000);
  if (diff < 45) return "just now";
  const units: Array<[number, string]> = [[60, "minute"], [3600, "hour"], [86400, "day"], [604800, "week"], [2592000, "month"], [31536000, "year"]];
  let value = Math.max(1, Math.round(diff / 60));
  let unit = "minute";
  for (let i = 0; i < units.length; i++) {
    const [secs, name] = units[i]!;
    if (diff >= secs) {
      value = Math.floor(diff / secs);
      unit = name;
    }
  }
  return `${value} ${unit}${value === 1 ? "" : "s"} ago`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h > 0 ? `${h}:` : ""}${pad(m)}:${pad(s)}`;
}
