import type { ISODate } from "../types";

/** Quarter of the year a date falls in: 1 to 4. */
export function quarterOf(date: ISODate): number {
  return Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1;
}

/** Quarter and year of a date as text: "2026-12-17" → "Q4 2026". */
export function quarterLabel(date: ISODate): string {
  return `Q${quarterOf(date)} ${date.slice(0, 4)}`;
}

/** First day of the quarter a date falls in. */
export function quarterStart(date: ISODate): ISODate {
  const m = (quarterOf(date) - 1) * 3 + 1;
  return `${date.slice(0, 4)}-${String(m).padStart(2, "0")}-01`;
}

export const sameQuarter = (a: ISODate, b: ISODate): boolean => a.slice(0, 4) === b.slice(0, 4) && quarterOf(a) === quarterOf(b);
