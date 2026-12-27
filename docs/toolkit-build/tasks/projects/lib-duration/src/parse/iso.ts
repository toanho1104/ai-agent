import { MS } from "../internal/units.js";
import { assert } from "../internal/assert.js";
import type { Millis } from "../types.js";
const ISO = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;
/** Parses an ISO 8601 duration without months or years: "PT1H30M", "P2DT4H". */
export function parseIso(text: string): Millis {
  const m = ISO.exec(text); assert(m && text !== "P" && text !== "PT", `not an ISO duration: ${text}`);
  return Math.round(Number(m[1] || 0) * MS.w + Number(m[2] || 0) * MS.d + Number(m[3] || 0) * MS.h + Number(m[4] || 0) * MS.m + Number(m[5] || 0) * MS.s);
}
