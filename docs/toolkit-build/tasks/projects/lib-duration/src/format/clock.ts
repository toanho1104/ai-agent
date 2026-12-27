import { split } from "../core/split.js";
import type { Millis } from "../types.js";
const two = (n: number) => String(n).padStart(2, "0");
/** Stopwatch text: "1:30:05", or "0:45" under an hour. */
export function formatClock(ms: Millis): string {
  const p = Object.fromEntries(split(ms, ["h", "m", "s"]).map((x) => [x.unit, x.value]));
  return p.h ? `${p.h}:${two(p.m || 0)}:${two(p.s || 0)}` : `${p.m || 0}:${two(p.s || 0)}`;
}
