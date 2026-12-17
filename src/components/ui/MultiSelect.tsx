"use client";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "./cn";

export interface MultiOption { value: string; label: string }

/** Dropdown with checkboxes. Selected values are reported as an array. */
export function MultiSelect({ label, options, value, onChange, className }: { label: string; options: MultiOption[]; value: string[]; onChange: (v: string[]) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm hover:bg-surface-2"
      >
        {label}
        {value.length ? <span className="rounded-full bg-primary/15 px-1.5 text-xs font-medium text-primary">{value.length}</span> : null}
        <span aria-hidden className="text-muted">▾</span>
      </button>
      {open ? (
        <div id={id} role="group" aria-label={label} className="absolute left-0 top-full z-30 mt-1 max-h-64 min-w-44 overflow-y-auto rounded-md border border-border bg-surface p-2 shadow-md">
          {options.length === 0 ? <p className="px-2 py-1 text-[13px] text-muted">No options</p> : null}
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
