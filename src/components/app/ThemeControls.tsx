"use client";
import { useEffect } from "react";
import { setData, getSnapshot } from "@/lib/store";
import type { Theme } from "@/lib/types";
import { useData } from "./AppProvider";
import { Icon } from "./Icon";

export function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}
export function setTheme(theme: Theme) {
  const d = getSnapshot();
  if (d) setData({ ...d, settings: { ...d.settings, theme } });
}

/** Keeps <html data-theme> in sync with settings (and with the OS when "system"). */
export function ThemeSync() {
  const { theme } = useData().settings;
  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);
  return null;
}

const ORDER: Theme[] = ["light", "dark", "system"];
const ICON = { light: "sun", dark: "moon", system: "monitor" } as const;

export function ThemeToggle() {
  const { theme } = useData().settings;
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length]!;
  return (
    <button type="button" onClick={() => setTheme(next)} aria-label={`Theme: ${theme}. Switch to ${next}`} title={`Theme: ${theme}`} className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-text">
      <Icon name={ICON[theme]} />
    </button>
  );
}
