"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "./cn";

/** Anchored dropdown panel. Controlled: closes on outside click and Esc via onClose. */
export function Popover({
  open,
  onClose,
  trigger,
  children,
  align = "right",
  className,
}: {
  open: boolean;
  onClose: () => void;
  trigger: ReactNode;
  children: ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  return (
    <div ref={ref} className="relative">
      {trigger}
      {open ? (
        <div className={cn("absolute top-full z-30 mt-2 rounded-lg border border-border bg-surface shadow-md", align === "right" ? "right-0" : "left-0", className)}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
