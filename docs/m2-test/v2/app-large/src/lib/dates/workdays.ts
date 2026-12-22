import type { ISODate } from "../types";
import { eachDay, weekdayOf } from "./ranges";
import { addDays } from "../stats";

/** True on Saturday and Sunday. */
export function isWeekend(date: ISODate): boolean {
  const d = weekdayOf(date);
  return d === 0 || d === 6;
}

/** Number of working days (Mon–Fri) in a period, both ends included: Mon→Fri = 5. */
export function workdaysBetween(from: ISODate, to: ISODate): number {
  return eachDay(from, to).filter((d) => !isWeekend(d)).length;
}

/** The date `n` working days after `date` (weekends are skipped). */
export function addWorkdays(date: ISODate, n: number): ISODate {
  let d = date;
  for (let left = n; left > 0; ) {
    d = addDays(d, 1);
    if (!isWeekend(d)) left--;
  }
  return d;
}

/** The date itself when it is a working day, otherwise the Monday after. */
export function nextWorkday(date: ISODate): ISODate {
  let d = date;
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}
