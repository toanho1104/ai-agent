"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "./cn";

/** Dropdown with checkboxes for multi-value filters. */
export function MultiSelect({ label, options, value, onChange }: {
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn("h-9 rounded-md border border-border bg-surface px-3 text-sm hover:bg-surface-2", value.length > 0 && "border-primary text-primary")}
      >
        {label}{value.length ? ` (${value.length})` : ""} ▾
      </button>
      {open ? (
        <div role="group" aria-label={label} className="absolute left-0 top-full z-30 mt-1 max-h-64 min-w-44 overflow-y-auto rounded-md border border-border bg-surface p-1 shadow-md">
          {options.length === 0 ? <p className="px-2 py-1.5 text-[13px] text-muted">No options</p> : null}
          {options.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-surface-2">
              <input
                type="checkbox"
                className="size-4 accent-[var(--primary)]"
                checked={value.includes(o.value)}
                onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))}
              />
              {o.label}
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
