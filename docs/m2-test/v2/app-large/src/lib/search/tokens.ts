import { escapeRegExp } from "../util/strings";

/** Lower-case search words of a query, without duplicates or blanks. */
export function tokenize(query: string): string[] {
  return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))];
}

/** True when the text contains every token (case-insensitive). */
export function matchesAll(text: string, tokens: string[]): boolean {
  const t = text.toLowerCase();
  return tokens.every((k) => t.includes(k));
}

/** The text cut into pieces, marking the pieces that equal the token, for highlighting hits. */
export function highlightParts(text: string, token: string): Array<{ text: string; hit: boolean }> {
  if (!token) return [{ text, hit: false }];
  return text.split(new RegExp(`(${escapeRegExp(token)})`, "i")).filter(Boolean).map((p) => ({ text: p, hit: p.toLowerCase() === token.toLowerCase() }));
}

/** Splits a task code like "WEB-12" into project key and number; null when the text is not a task code. */
export function parseTaskCode(text: string): { key: string; number: number } | null {
  const m = /^([A-Z]{2,5})-(\d+)$/.exec(text.trim().toUpperCase());
  return m ? { key: m[1]!, number: Number(m[2]) } : null;
}
