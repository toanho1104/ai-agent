let override: Date | null = null;

/** The only place the app reads the current time. */
export function now(): Date {
  return override ? new Date(override.getTime()) : new Date();
}

/** Local calendar date of now(), as YYYY-MM-DD. */
export function today(): string {
  const d = now();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Tests only: freeze the clock; pass null to restore. */
export function setNow(d: Date | null): void {
  override = d ? new Date(d.getTime()) : null;
}
