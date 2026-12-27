import { split } from "../core/split.js";
import type { Millis } from "../types.js";
/** ISO 8601 text, e.g. "PT1H30M"; zero is "PT0S". */
export function formatIso(ms: Millis): string {
  const p = Object.fromEntries(split(ms, ["d", "h", "m", "s"]).map((x) => [x.unit, x.value]));
  const time = (p.h ? p.h + "H" : "") + (p.m ? p.m + "M" : "") + (p.s ? p.s + "S" : "");
  return "P" + (p.d ? p.d + "D" : "") + (time ? "T" + time : p.d ? "" : "T0S");
}
