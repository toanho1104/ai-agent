export const squash = (s: string): string => s.replace(/\s+/g, " ").trim();

/** First letter upper-case, the rest untouched. */
export function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s;
}

/** lower-case-words-joined-by-dashes, safe for URLs and test ids. */
export function kebab(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export const isBlank = (s: string | null | undefined): boolean => !s || s.trim() === "";

/** Plain text of a markdown snippet: drops emphasis marks, code ticks and link syntax. */
export function stripMarkdown(md: string): string {
  return md.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`#>]/g, "").replace(/[ \t]+/g, " ").trim();
}

/** Number of words in a text. */
export function wordCount(s: string): number {
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Escape a string so it can be used literally inside a RegExp. */
export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
