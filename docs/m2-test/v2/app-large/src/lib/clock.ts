/** The single place where "now" is read, so tests can mock it. */
export function now(): Date {
  return new Date();
}

/** Today's calendar day in the user's local time zone, as YYYY-MM-DD. */
export function todayISO(d: Date = now()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
