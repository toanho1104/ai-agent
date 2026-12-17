/** The single place the app reads the real clock. Tests can override it with setNowForTests. */
let override: (() => Date) | null = null;
export function now(): Date {
  return override ? override() : new Date();
}
export function setNowForTests(fn: (() => Date) | null) {
  override = fn;
}
