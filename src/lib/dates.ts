import { now } from "./clock";
import type { DateFormat, ISODate, ISODateTime, Recurrence } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

function parse(iso: ISODate): [number, number, number] {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return [y!, m!, d!];
}
const fmt = (y: number, m0: number, d: number): ISODate => {
  const dt = new Date(Date.UTC(y, m0, d));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
};
const utc = (iso: ISODate) => { const [y, m, d] = parse(iso); return Date.UTC(y, m - 1, d); };

export function todayISO(): ISODate {
  const n = now();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

/** Plain dates format as-is; timestamps are shown in local time. */
export function formatDate(iso: ISODate | ISODateTime, f: DateFormat): string {
  let day = iso.slice(0, 10);
  if (iso.length > 10) {
    const d = new Date(iso);
    day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  const [y, m, d] = day.split("-");
  return f === "dd/MM/yyyy" ? `${d}/${m}/${y}` : f === "MM/dd/yyyy" ? `${m}/${d}/${y}` : day;
}

export function addDays(iso: ISODate, n: number): ISODate {
  const [y, m, d] = parse(iso);
  return fmt(y, m - 1, d + n);
}

export function addPeriod(iso: ISODate, r: Exclude<Recurrence, "none">): ISODate {
  if (r === "daily") return addDays(iso, 1);
  if (r === "weekly") return addDays(iso, 7);
  const [y, m, d] = parse(iso);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); // last day of next month
  return fmt(y, m, Math.min(d, last));
}

export function startOfWeek(iso: ISODate, weekStartsOn: 0 | 1): ISODate {
  const dow = new Date(utc(iso)).getUTCDay();
  return addDays(iso, -((dow - weekStartsOn + 7) % 7));
}

export function weekRange(iso: ISODate, ws: 0 | 1): [ISODate, ISODate] {
  const s = startOfWeek(iso, ws);
  return [s, addDays(s, 6)];
}

export function relativeTime(iso: ISODateTime, n: Date): string {
  const diff = Math.round((n.getTime() - new Date(iso).getTime()) / 1000);
  const abs = Math.abs(diff);
  if (abs < 60) return "just now";
  const units: [number, string][] = [[2_592_000, "month"], [86_400, "day"], [3600, "hour"], [60, "minute"]];
  const [size, name] = units.find(([s]) => abs >= s) ?? units[3]!;
  const v = Math.floor(abs / size);
  const s = `${v} ${name}${v === 1 ? "" : "s"}`;
  return diff > 0 ? `${s} ago` : `in ${s}`;
}

/** 42 days (6 weeks) covering the month. */
export function monthGrid(year: number, month0: number, ws: 0 | 1): ISODate[] {
  const first = fmt(year, month0, 1);
  const start = startOfWeek(first, ws);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h && m) return `${h}h ${m}m`;
  return h ? `${h}h` : `${m}m`;
}

