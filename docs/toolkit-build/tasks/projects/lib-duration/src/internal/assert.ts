/** Throws a RangeError unless the condition holds. */
export function assert(cond: unknown, message: string): asserts cond { if (!cond) throw new RangeError(message); }
/** True for a finite number that is zero or more. */
export const isCount = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
