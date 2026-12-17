import { COLOR_NAMES } from "@/lib/colors";
import { LABEL_COLORS } from "@/lib/types";

export function ColorSwatches({ value, onChange, label }: { value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {LABEL_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={COLOR_NAMES[c]}
          onClick={() => onChange(c)}
          className={`size-6 rounded-full border-2 focus:outline-none focus:ring-2 focus:ring-ring ${value === c ? "border-text" : "border-transparent"}`}
          style={{ background: c }}
        />
      ))}
    </div>
  );
}
