export const pad2 = (n: number): string => String(n).padStart(2, "0");

/** Shorten text to at most `max` characters; a cut text ends with "…". */
export function clip(text: string, max: number): string {
  const t = text.trim();
  return t.length <= max ? t : t.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
}

/** A count with its noun in the right number: (1, "task") → "1 task", (3, "task") → "3 tasks". */
export function countNoun(n: number, singular: string, plural: string = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}
