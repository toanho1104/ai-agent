import type { Day } from "./types.ts";
let fixed: Day | null = null;
/** The only place that reads the clock. */
export function today(): Day { return fixed ?? new Date().toISOString().slice(0, 10); }
export function setToday(day: Day | null): void { fixed = day; }
export function addDays(day: Day, n: number): Day { const d = new Date(day + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
