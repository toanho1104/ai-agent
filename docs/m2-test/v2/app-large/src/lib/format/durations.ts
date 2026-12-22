import { roundTo } from "../util/num";

/** A number of days with its noun: 1 → "1 day", 3 → "3 days". */
export function daysLabel(n: number): string {
  return `${n} ${Math.abs(n) === 1 ? "day" : "days"}`;
}

/** Minutes as a clock reading "HH:MM": 90 → "01:30". */
export function formatClock(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Minutes as decimal hours for tables: 75 → 1.25. */
export function minutesToHours(minutes: number): number {
  return roundTo(minutes / 60);
}

/** Decimal hours as working days of 8 hours, one decimal: 12 → 1.5. */
export function hoursToWorkdays(hours: number): number {
  return roundTo(hours / 8, 1);
}
