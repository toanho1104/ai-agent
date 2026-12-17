"use client";
import { IconMonitor, IconMoon, IconSun } from "@/components/icons";
import type { Theme } from "@/lib/types";
import { useActions } from "@/store/actions";
import { useLoaded } from "@/store/hooks";

const NEXT: Record<Theme, Theme> = { light: "dark", dark: "system", system: "light" };
const NAME: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

export function ThemeToggle() {
  const theme = useLoaded().settings.theme;
  const { updateSettings } = useActions();
  const Icon = theme === "light" ? IconSun : theme === "dark" ? IconMoon : IconMonitor;
  return (
    <button
      type="button"
      onClick={() => updateSettings({ theme: NEXT[theme] })}
      aria-label={`Theme: ${NAME[theme]}. Switch to ${NAME[NEXT[theme]]}`}
      title={`Theme: ${NAME[theme]}`}
      className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-text"
    >
      <Icon />
    </button>
  );
}
