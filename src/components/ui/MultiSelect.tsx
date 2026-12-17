"use client";
import { useEffect, useRef } from "react";
import { cn } from "./cn";

/** Dropdown with a checkbox per option. Closes on outside click or Escape. */
export function MultiSelect({ label, options, value, onChange, className }: { label: string; options: Array<{ id: string; label: string }>; value: string[]; onChange: (v: string[]) => void; className?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) ref.current?.removeAttribute("open");
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={ref} className={cn("relative", className)}>
      <summary className="flex h-9 cursor-pointer list-none items-center gap-1 rounded-md border border-border bg-surface px-3 text-sm hover:bg-surface-2">
        {label}
        {value.length ? <span className="rounded-full bg-primary/15 px-1.5 text-xs text-primary">{value.length}</span> : null}
        <span aria-hidden className="text-muted">▾</span>
      </summary>
      <div className="absolute left-0 z-30 mt-1 max-h-64 min-w-44 overflow-y-auto rounded-md border border-border bg-surface p-2 shadow-md">
        {options.map((o) => (
          <label key={o.id} className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-sm hover:bg-surface-2">
            <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />
            {o.label}
          </label>
        ))}
      </div>
    </details>
  );
}
