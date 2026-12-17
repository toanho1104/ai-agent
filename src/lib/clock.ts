let override: Date | null = null;

/** The only place the real clock is read. */
export function now(): Date {
  return override ? new Date(override.getTime()) : new Date();
}

export function setNow(d: Date | null): void {
  override = d;
}
