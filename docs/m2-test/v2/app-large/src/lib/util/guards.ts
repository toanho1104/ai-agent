/** Type guard: the value is neither null nor undefined. */
export function isDefined<T>(v: T | null | undefined): v is T {
  return v !== null && v !== undefined;
}

/** Compile-time exhaustiveness check for switch statements. */
export function assertNever(x: never): never {
  throw new Error(`Unexpected value: ${String(x)}`);
}

export const isNonEmpty = <T>(xs: T[]): xs is [T, ...T[]] => xs.length > 0;
