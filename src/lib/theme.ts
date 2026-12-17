import type { Theme } from "./types";

export function resolveTheme(theme: Theme, systemDark: boolean): "light" | "dark" {
  return theme === "system" ? (systemDark ? "dark" : "light") : theme;
}

/** Inline script run before paint: applies data-theme from stored settings (system via matchMedia). */
export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var t="system";try{var s=JSON.parse(localStorage.getItem("teamdesk:data")).settings.theme;if(s==="light"||s==="dark"||s==="system")t=s}catch(e){}var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})()`;
