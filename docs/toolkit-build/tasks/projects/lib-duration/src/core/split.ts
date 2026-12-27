import { MS, ORDER } from "../internal/units.js";
import { assert, isCount } from "../internal/assert.js";
import type { Millis, Part, Unit } from "../types.js";
/** Breaks milliseconds into parts, largest unit first; zero parts are left out. */
export function split(ms: Millis, units: Unit[] = ORDER): Part[] {
  assert(isCount(ms), "duration must be a non-negative number");
  const out: Part[] = []; let rest = Math.round(ms);
  for (const unit of ORDER.filter((u) => units.includes(u))) {
    const value = Math.floor(rest / MS[unit]);
    if (value) { out.push({ unit, value }); rest -= value * MS[unit]; }
  }
  return out;
}
/** Adds parts back up to milliseconds. */
export function join(parts: Part[]): Millis { return parts.reduce((s, p) => s + p.value * MS[p.unit], 0); }
