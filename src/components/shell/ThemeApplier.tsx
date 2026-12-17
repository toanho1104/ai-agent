"use client";
import { useEffect } from "react";
import { resolveTheme } from "@/lib/theme";
import { useLoaded } from "@/store/hooks";

/** Keeps <html data-theme> in sync with settings.theme and, for "system", with OS changes. */
export function ThemeApplier() {
  const theme = useLoaded().settings.theme;
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => document.documentElement.setAttribute("data-theme", resolveTheme(theme, mq.matches));
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
  return null;
}
