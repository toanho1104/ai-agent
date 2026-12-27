import type { Unit } from "../types.js";
/** Milliseconds in one of each unit. */
export const MS: Record<Unit, number> = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
/** Units from largest to smallest. */
export const ORDER: Unit[] = ["w", "d", "h", "m", "s", "ms"];
export const LONG: Record<Unit, string> = { ms: "millisecond", s: "second", m: "minute", h: "hour", d: "day", w: "week" };
