/** A new unique id with the given prefix, e.g. makeId("t") → "t-3f2a…". */
export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

/** The first 6 characters after the prefix, for showing an id to people. */
export function shortId(id: string): string {
  const i = id.indexOf("-");
  return (i >= 0 ? id.slice(i + 1) : id).slice(0, 6);
}

export const isId = (s: string, prefix: string): boolean => s.startsWith(prefix) && s.length > prefix.length;
