"use client";
import { useEffect, useRef } from "react";
import { ToastProvider, useToast } from "@/components/ui";
import { consumeLoadError, useData } from "@/lib/store";
import { UiProvider } from "./UiProvider";

function ThemeSync() {
  const theme = useData()?.settings.theme;
  useEffect(() => {
    if (!theme) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => document.documentElement.setAttribute("data-theme", theme === "dark" || (theme === "system" && mq.matches) ? "dark" : "light");
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
  return null;
}

function LoadErrorToast() {
  const toast = useToast();
  const data = useData();
  const shown = useRef(false);
  useEffect(() => {
    if (!data || shown.current) return;
    shown.current = true;
    const err = consumeLoadError();
    if (err) toast({ message: err, tone: "danger", durationMs: 8000 });
  }, [data, toast]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ThemeSync />
      <LoadErrorToast />
      <UiProvider>{children}</UiProvider>
    </ToastProvider>
  );
}
