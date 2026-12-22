import { roundTo } from "../util/num";

/** A whole-number percentage with its sign: 45 → "45%". */
export function formatPercent(n: number): string {
  return `${Math.round(n)}%`;
}

/** Hours with the unit: 3.25 → "3.25h". */
export function formatHours(hours: number): string {
  return `${roundTo(hours)}h`;
}

/** A number with an explicit sign: 3 → "+3", -2 → "-2", 0 → "0". */
export function signed(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

/** 1 → "1st", 2 → "2nd", 3 → "3rd", 11 → "11th". */
export function ordinal(n: number): string {
  const v = n % 100;
  const suffix = v >= 11 && v <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

/** Large counts in short form: 950 → "950", 1200 → "1.2k", 3400000 → "3.4M". */
export function compactNumber(n: number): string {
  if (Math.abs(n) < 1000) return String(n);
  if (Math.abs(n) < 1_000_000) return `${roundTo(n / 1000, 1)}k`;
  return `${roundTo(n / 1_000_000, 1)}M`;
}
