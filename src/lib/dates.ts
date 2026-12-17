import type { DateFormat, ISODate, ISODateTime } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function parseISO(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}
export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** Local calendar day of a timestamp. */
export function localDateOf(iso: ISODateTime): ISODate {
  return toISO(new Date(iso));
}
export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISO(parseISO(s)) === s;
}
export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}
/** Adds months keeping the day of month, clamped to the last day of the target month. */
export function addMonths(s: ISODate, n: number): ISODate {
  const [y, m, d] = s.split("-").map(Number);
  const idx = y! * 12 + (m! - 1) + n;
  const year = Math.floor(idx / 12);
  const month0 = ((idx % 12) + 12) % 12;
  return `${String(year).padStart(4, "0")}-${pad(month0 + 1)}-${pad(Math.min(d!, daysInMonth(year, month0)))}`;
}
export function startOfWeek(s: ISODate, weekStartsOn: 0 | 1): ISODate {
  const diff = (parseISO(s).getDay() - weekStartsOn + 7) % 7;
  return addDays(s, -diff);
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
export function formatDateTime(iso: ISODateTime, fmt: DateFormat): string {
  const d = new Date(iso);
  return `${formatDate(toISO(d), fmt)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
/** Weeks (arrays of 7 dates) covering the given month, starting on weekStartsOn. */
export function monthGrid(year: number, month0: number, weekStartsOn: 0 | 1): ISODate[][] {
  const first = toISO(new Date(year, month0, 1));
  const last = toISO(new Date(year, month0 + 1, 0));
  let cur = startOfWeek(first, weekStartsOn);
  const weeks: ISODate[][] = [];
  while (cur <= last) {
    const week: ISODate[] = [];
    for (let i = 0; i < 7; i++) { week.push(cur); cur = addDays(cur, 1); }
    weeks.push(week);
  }
  return weeks;
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "always" });
export function relativeTime(iso: ISODateTime, nowDate: Date): string {
  const diffSec = Math.round((new Date(iso).getTime() - nowDate.getTime()) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 45) return "just now";
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), "day");
  if (abs < 86400 * 365) return rtf.format(Math.round(diffSec / (86400 * 30)), "month");
  return rtf.format(Math.round(diffSec / (86400 * 365)), "year");
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
export function formatHours(h: number): string {
  return `${Math.round(h * 10) / 10}h`;
}
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
