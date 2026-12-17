import type { ISODate } from "./types";

/** The single place the real clock is read. Tests can mock this module or use fake timers. */
export function now(): Date {
  return new Date();
}

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function today(): ISODate {
  return toISODate(now());
}
