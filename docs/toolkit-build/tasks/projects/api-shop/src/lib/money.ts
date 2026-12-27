/** Formats integer cents as dollars, e.g. 1250 -> "$12.50". */
export function formatCents(cents: number): string { return "$" + (cents / 100).toFixed(2); }
/** Sum of quantity x unit price over order lines, in cents. */
export function lineTotal(lines: { quantity: number; unitCents: number }[]): number { return lines.reduce((s, l) => s + l.quantity * l.unitCents, 0); }
/** Applies a percentage discount and rounds to whole cents. */
export function applyDiscount(cents: number, percent: number): number { return Math.round(cents * (1 - percent / 100)); }
