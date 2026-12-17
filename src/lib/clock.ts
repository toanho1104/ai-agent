import type { ISODate } from "./types";
import { toISO } from "./dates";

/** The single place the real clock is read. Tests control it with vi.useFakeTimers / vi.setSystemTime. */
export function now(): Date {
  return new Date();
}

export function todayISO(): ISODate {
  return toISO(now());
}
