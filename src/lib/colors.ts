import { LABEL_COLORS } from "./types";

/** Accessible names for LABEL_COLORS, in palette order. */
export const COLOR_NAMES: Record<string, string> = Object.fromEntries(
  LABEL_COLORS.map((c, i) => [c, ["Indigo", "Sky", "Emerald", "Amber", "Red", "Pink", "Violet", "Slate"][i]!]),
);
