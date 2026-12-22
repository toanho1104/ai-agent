/** Join words the way a sentence would: "a", "a and b", "a, b and c". */
export function humanList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The first `max` items joined by commas, then "+N more" for the rest. */
export function truncateList(items: string[], max: number): string {
  if (items.length <= max) return items.join(", ");
  return `${items.slice(0, max).join(", ")} +${items.length - max} more`;
}

/** One "• item" line per entry. */
export function bulletList(items: string[]): string {
  return items.map((i) => `• ${i}`).join("\n");
}
