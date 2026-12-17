import type { DateFormat, ISODate } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function parseISO(s: ISODate): { y: number; m: number; d: number } {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return { y: y!, m: m!, d: d! };
}
export function toISO(y: number, m: number, d: number): ISODate {
  return `${String(y).padStart(4, "0")}-${pad(m)}-${pad(d)}`;
}
export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
export function addDays(s: ISODate, n: number): ISODate {
  const { y, m, d } = parseISO(s);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return toISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}
/** Add months keeping the day, clamped to the month's last day (Jan 31 + 1 → Feb 28/29). */
export function addMonths(s: ISODate, n: number): ISODate {
  const { y, m, d } = parseISO(s);
  const idx = y * 12 + (m - 1) + n;
  const ny = Math.floor(idx / 12);
  const nm = (idx % 12) + 1;
  return toISO(ny, nm, Math.min(d, daysInMonth(ny, nm)));
}
export function diffDays(a: ISODate, b: ISODate): number {
  const pa = parseISO(a);
  const pb = parseISO(b);
  return Math.round((Date.UTC(pa.y, pa.m - 1, pa.d) - Date.UTC(pb.y, pb.m - 1, pb.d)) / 86400000);
}
/** 0 = Sunday … 6 = Saturday */
export function weekday(s: ISODate): number {
  const { y, m, d } = parseISO(s);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
export function startOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  const diff = (weekday(s) - weekStartsOn + 7) % 7;
  return addDays(s, -diff);
}
export function endOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  return addDays(startOfWeek(s, weekStartsOn), 6);
}

export function formatDate(s: ISODate | null | undefined, fmt: DateFormat): string {
  if (!s) return "";
  const { y, m, d } = parseISO(s);
  const yyyy = String(y).padStart(4, "0");
  if (fmt === "dd/MM/yyyy") return `${pad(d)}/${pad(m)}/${yyyy}`;
  if (fmt === "MM/dd/yyyy") return `${pad(m)}/${pad(d)}/${yyyy}`;
  return `${yyyy}-${pad(m)}-${pad(d)}`;
}

export function localDateOf(iso: string): ISODate {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function relativeTime(iso: string, nowDate: Date): string {
  const secs = Math.round((nowDate.getTime() - new Date(iso).getTime()) / 1000);
  if (secs < 45) return "just now";
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${unit(mins, "minute")} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${unit(hrs, "hour")} ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${unit(days, "day")} ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${unit(months, "month")} ago`;
  return `${unit(Math.round(days / 365), "year")} ago`;
}

/** 95 → "1h 35m" */
export function formatMinutes(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
