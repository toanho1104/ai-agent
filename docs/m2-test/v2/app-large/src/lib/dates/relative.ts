import { daysLabel } from "../format/durations";
import type { ISODate } from "../types";
import { daysUntil } from "./ranges";

/** Where a due date stands relative to today, in words: "today", "tomorrow", "in 3 days", "3 days ago". */
export function dueInLabel(date: ISODate, today: ISODate): string {
  const d = daysUntil(date, today);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${daysLabel(d)}` : `${daysLabel(-d)} ago`;
}

/** True when the date is today or one of the next `days` days. */
export function isSoon(date: ISODate | null, today: ISODate, days = 3): boolean {
  if (!date) return false;
  const d = daysUntil(date, today);
  return d >= 0 && d <= days;
}
