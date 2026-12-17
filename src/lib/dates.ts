import type { DateFormat, ISODate } from "./types";
import { now } from "./clock";

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day of a Date as YYYY-MM-DD. */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function todayISO(): ISODate {
  return toISODate(now());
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
/** Add months keeping the day, clamped to the target month's last day (Jan 31 → Feb 28/29). */
export function addMonths(s: ISODate, n: number): ISODate {
  const [y, m, d] = s.split("-").map(Number);
  const total = y! * 12 + (m! - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  return `${String(ny).padStart(4, "0")}-${pad(nm + 1)}-${pad(Math.min(d!, daysInMonth(ny, nm)))}`;
}
export function advanceByRecurrence(s: ISODate, rec: "daily" | "weekly" | "monthly"): ISODate {
  if (rec === "daily") return addDays(s, 1);
  if (rec === "weekly") return addDays(s, 7);
  return addMonths(s, 1);
}
export function startOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  const dow = parseISODate(s).getDay();
  return addDays(s, -((dow - weekStartsOn + 7) % 7));
}
export function endOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  return addDays(startOfWeek(s, weekStartsOn), 6);
}
export function formatDate(s: ISODate | null | undefined, fmt: DateFormat): string {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  if (fmt === "dd/MM/yyyy") return `${d}/${m}/${y}`;
  if (fmt === "MM/dd/yyyy") return `${m}/${d}/${y}`;
  return `${y}-${m}-${d}`;
}
export function formatDateTime(iso: string, fmt: DateFormat): string {
  const d = new Date(iso);
  return `${formatDate(toISODate(d), fmt)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function relativeTime(iso: string, nowDate: Date = now()): string {
  const diff = Math.round((nowDate.getTime() - new Date(iso).getTime()) / 1000);
  if (diff < 45) return "just now";
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const min = Math.round(diff / 60);
  if (min < 60) return `${unit(Math.max(min, 1), "minute")} ago`;
  const hr = Math.round(diff / 3600);
  if (hr < 24) return `${unit(hr, "hour")} ago`;
  const day = Math.round(diff / 86400);
  if (day < 30) return `${unit(day, "day")} ago`;
  const mon = Math.round(day / 30);
  if (mon < 12) return `${unit(mon, "month")} ago`;
  return `${unit(Math.round(day / 365), "year")} ago`;
}
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  return `${h > 0 ? `${h}:` : ""}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
