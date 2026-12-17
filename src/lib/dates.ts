import type { DateFormat, ISODate } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day of a Date as ISO "YYYY-MM-DD". */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

export function isValidISODate(s: unknown): s is ISODate {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISODate(parseISODate(s)) === s;
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}

/** Adds months keeping the day, clamping to the last day of the target month. */
export function addMonths(s: ISODate, n: number): ISODate {
  const [y, m, d] = s.split("-").map(Number);
  const total = y! * 12 + (m! - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  return `${String(ny).padStart(4, "0")}-${pad(nm + 1)}-${pad(Math.min(d!, daysInMonth(ny, nm)))}`;
}

export function formatDate(s: ISODate | null | undefined, fmt: DateFormat): string {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  if (fmt === "dd/MM/yyyy") return `${d}/${m}/${y}`;
  if (fmt === "MM/dd/yyyy") return `${m}/${d}/${y}`;
  return `${y}-${m}-${d}`;
}

/** Inclusive start/end of the week containing `today`. */
export function weekRange(today: ISODate, weekStartsOn: 0 | 1): { start: ISODate; end: ISODate } {
  const dow = parseISODate(today).getDay();
  const diff = (dow - weekStartsOn + 7) % 7;
  const start = addDays(today, -diff);
  return { start, end: addDays(start, 6) };
}

/** Grid of weeks (arrays of 7 ISO dates) for a month, starting on the week-start day. */
export function monthGrid(year: number, month0: number, weekStartsOn: 0 | 1): ISODate[][] {
  const first = toISODate(new Date(year, month0, 1));
  const { start } = weekRange(first, weekStartsOn);
  const last = toISODate(new Date(year, month0, daysInMonth(year, month0)));
  const weeks: ISODate[][] = [];
  let cur = start;
  while (cur <= last) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)));
    cur = addDays(cur, 7);
  }
  return weeks;
}

export function relativeTime(iso: string, nowDate: Date): string {
  const diff = Math.round((nowDate.getTime() - new Date(iso).getTime()) / 1000);
  if (diff < 45) return "just now";
  const plural = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"} ago`;
  const min = Math.round(diff / 60);
  if (min < 60) return plural(Math.max(1, min), "minute");
  const hr = Math.round(diff / 3600);
  if (hr < 24) return plural(hr, "hour");
  const day = Math.round(diff / 86400);
  if (day < 30) return plural(day, "day");
  const mo = Math.round(day / 30);
  if (mo < 12) return plural(mo, "month");
  return plural(Math.round(day / 365), "year");
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
