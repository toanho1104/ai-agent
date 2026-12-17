/** The single place where the real clock is read. Tests can mock this module or use fake timers. */
export function now(): Date {
  return new Date();
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Today's local calendar day as YYYY-MM-DD. */
export function todayISO(d: Date = now()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
