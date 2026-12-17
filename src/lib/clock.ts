import { toISODate } from "./dates";

/** The single place the real clock is read; tests mock this module. */
export const now = (): Date => new Date();
export const today = (): string => toISODate(now());
