import { MS } from "../internal/units.js";
import { assert } from "../internal/assert.js";
import type { Millis, Unit } from "../types.js";
const TOKEN = /(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w)\b/g;
/** Parses "1h 30m", "90m", "1.5h". Throws a RangeError on anything else. */
export function parseHuman(text: string): Millis {
  let total = 0; let seen = 0;
  for (const m of text.matchAll(TOKEN)) { total += Number(m[1]) * MS[m[2] as Unit]; seen += m[0].length; }
  assert(seen > 0 && text.replace(/\s+/g, "").length === text.replace(TOKEN, (x) => x.replace(/\s+/g, "")).replace(/\s+/g, "").length && seen >= text.replace(/\s+/g, "").length, `not a duration: ${text}`);
  return Math.round(total);
}
