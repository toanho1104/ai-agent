"use client";
import { LABEL_COLORS } from "@/lib/types";

const NAMES = ["Indigo", "Sky", "Green", "Amber", "Red", "Pink", "Violet", "Slate"];

/** Radio group over the fixed palette. User colors are the one allowed use of inline color. */
export function ColorPicker({ value, onChange, label }: { value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {LABEL_COLORS.map((c, i) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={NAMES[i]}
          title={NAMES[i]}
          onClick={() => onChange(c)}
          className="flex size-7 items-center justify-center rounded-full border-2 border-transparent text-xs text-white aria-checked:border-text"
          style={{ background: c }}
        >
          {value === c ? "✓" : ""}
        </button>
      ))}
    </div>
  );
}
