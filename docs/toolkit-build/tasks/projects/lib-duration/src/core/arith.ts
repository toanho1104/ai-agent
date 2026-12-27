import { assert, isCount } from "../internal/assert.js";
import { MS } from "../internal/units.js";
import type { Millis, Unit } from "../types.js";
/** Sum of durations. */
export function add(...ms: Millis[]): Millis { return ms.reduce((a, b) => a + b, 0); }
/** Rounds to the nearest whole unit, e.g. roundTo(89_000, "m") is 60_000. */
export function roundTo(ms: Millis, unit: Unit): Millis { assert(isCount(ms), "duration must be a non-negative number"); return Math.round(ms / MS[unit]) * MS[unit]; }
/** The duration expressed in one unit, as a fraction: as(90_000, "m") is 1.5. */
export function as(ms: Millis, unit: Unit): number { return ms / MS[unit]; }
