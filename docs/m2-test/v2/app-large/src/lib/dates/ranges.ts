import type { ISODate } from "../types";

const DAY_MS = 86_400_000;
const utc = (d: ISODate): number => {
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, day);
};

/** Calendar days from `a` to `b` (negative when `b` is earlier). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((utc(b) - utc(a)) / DAY_MS);
}

/** Days from today until the date: 0 today, 3 in three days, negative when the date has passed. */
export function daysUntil(date: ISODate, today: ISODate): number {
  return daysBetween(today, date);
}

/** True when the date lies inside the period, both ends included. */
export function isWithin(date: ISODate, from: ISODate, to: ISODate): boolean {
  return date >= from && date <= to;
}

/** Every calendar day of a period, both ends included. */
export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let t = utc(from); t <= utc(to); t += DAY_MS) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

/** Day of the week of a calendar day: 0 Sunday … 6 Saturday. */
export function weekdayOf(date: ISODate): number {
  return new Date(utc(date)).getUTCDay();
}
