/** Count items per key: tally(["a","b","a"], x => x) → { a: 2, b: 1 }. */
export function tally<T>(items: T[], key: (item: T) => string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const it of items) out[key(it)] = (out[key(it)] ?? 0) + 1;
  return out;
}

/** Put items into lists by key, keeping the order in which keys first appear. */
export function bucketBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    const list = out.get(k);
    if (list) list.push(it);
    else out.set(k, [it]);
  }
  return out;
}

/** The list without repeated values, first occurrence wins. */
export function uniq<T>(items: T[]): T[] {
  return [...new Set(items)];
}

/** A sorted copy, ascending by the given key. */
export function sortBy<T>(items: T[], key: (item: T) => number | string): T[] {
  return [...items].sort((a, b) => {
    const ka = key(a), kb = key(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
}

/** Split a list into pieces of at most `size` items. */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += Math.max(1, size)) out.push(items.slice(i, i + Math.max(1, size)));
  return out;
}

export const lastOf = <T>(items: T[]): T | undefined => items[items.length - 1];

/** Look-up table from id to item. */
export function indexById<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((it) => [it.id, it]));
}

/** Two lists: the items that pass the test and the ones that do not. */
export function partition<T>(items: T[], test: (item: T) => boolean): [T[], T[]] {
  const yes: T[] = [], no: T[] = [];
  for (const it of items) (test(it) ? yes : no).push(it);
  return [yes, no];
}
