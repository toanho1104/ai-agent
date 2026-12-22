import { LABEL_COLORS } from "../types";

/** "#fff" or "#111", whichever reads better on the given hex background. */
export function contrastText(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#111" : "#fff";
}

/** A stable color from the palette for any text (same text, same color). */
export function colorFor(seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return LABEL_COLORS[h % LABEL_COLORS.length]!;
}

export const isPaletteColor = (hex: string): boolean => (LABEL_COLORS as readonly string[]).includes(hex);
