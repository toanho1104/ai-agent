/** Round to `digits` decimals (2 unless told otherwise). */
export function roundTo(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export const bound = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

/** Part of a total as a whole-number percentage; 0 when the total is 0. */
export function share(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

/** Sum of a list of numbers. */
export function total(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0);
}

/** Arithmetic mean; 0 for an empty list. */
export function mean(xs: number[]): number {
  return xs.length === 0 ? 0 : total(xs) / xs.length;
}

/** Middle value of a list; 0 for an empty list. */
export function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export const isBetween = (n: number, lo: number, hi: number): boolean => n >= lo && n <= hi;
