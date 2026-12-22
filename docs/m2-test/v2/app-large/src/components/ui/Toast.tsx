"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cn } from "./cn";
import type { Tone } from "./Display";

export interface ToastOptions {
  message: string;
  tone?: Extract<Tone, "neutral" | "success" | "danger">;
  action?: { label: string; onClick: () => void };
  durationMs?: number;
}
interface ToastItem extends ToastOptions { id: number }

const ToastContext = createContext<((t: ToastOptions) => void) | null>(null);

/** Wrap the app once; call useToast()(...) anywhere. Toasts stack bottom-right and auto-dismiss. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const show = useCallback(
    (t: ToastOptions) => {
      const id = Date.now() + Math.random();
      setItems((xs) => [...xs, { ...t, id }]);
      setTimeout(() => dismiss(id), t.durationMs ?? 5000);
    },
    [dismiss],
  );
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              "flex items-center gap-3 rounded-md border border-border bg-surface px-4 py-2.5 text-sm shadow-md",
              t.tone === "success" && "border-l-4 border-l-success",
              t.tone === "danger" && "border-l-4 border-l-danger",
            )}
          >
            <span>{t.message}</span>
            {t.action ? (
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => { t.action!.onClick(); dismiss(t.id); }}>
                {t.action.label}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
