import { split } from "../core/split.js";
import { LONG } from "../internal/units.js";
import { plural } from "../internal/plural.js";
import type { FormatOptions, Millis } from "../types.js";
/** "1h 30m"; with long: "1 hour 30 minutes". `largest` keeps only the first n parts. Zero is "0s". */
export function format(ms: Millis, opt: FormatOptions = {}): string {
  const parts = split(ms, opt.units).slice(0, opt.largest ?? Infinity);
  if (!parts.length) return opt.long ? "0 seconds" : "0s";
  return parts.map((p) => (opt.long ? plural(p.value, LONG[p.unit]) : `${p.value}${p.unit}`)).join(" ");
}
