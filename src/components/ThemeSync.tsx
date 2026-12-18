"use client";
import { useEffect } from "react";
import { useStoreData } from "@/lib/store";

/** Applies settings.theme to <html data-theme>. The initial paint is handled by the inline script in layout.tsx. */
export function ThemeSync() {
  const theme = useStoreData()?.settings.theme;
  useEffect(() => {
    if (!theme) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    };
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
  return null;
}

export const THEME_INIT_SCRIPT = `(function(){var t="system";try{var d=JSON.parse(localStorage.getItem("teamdesk:data"));if(d&&d.settings&&d.settings.theme)t=d.settings.theme}catch(e){}var dark=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",dark?"dark":"light")})()`;
