/** The single place that reads the real clock, so tests can mock it. */
export function now(): Date {
  return new Date();
}
export function nowIso(): string {
  return now().toISOString();
}
