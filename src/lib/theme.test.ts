import { expect, it } from "vitest";
import { resolveTheme, THEME_BOOTSTRAP_SCRIPT } from "./theme";

it("resolves system via media query result", () => {
  expect(resolveTheme("system", true)).toBe("dark");
  expect(resolveTheme("system", false)).toBe("light");
  expect(resolveTheme("light", true)).toBe("light");
  expect(resolveTheme("dark", false)).toBe("dark");
});

function run(stored: string | null, systemDark: boolean): string | null {
  document.documentElement.removeAttribute("data-theme");
  localStorage.clear();
  if (stored !== null) localStorage.setItem("teamdesk:data", stored);
  window.matchMedia = ((q: string) => ({ matches: systemDark && q.includes("dark") })) as typeof window.matchMedia;
  new Function(THEME_BOOTSTRAP_SCRIPT)();
  return document.documentElement.getAttribute("data-theme");
}

it("bootstrap script applies stored theme, and survives corrupt storage", () => {
  expect(run(JSON.stringify({ settings: { theme: "dark" } }), false)).toBe("dark");
  expect(run(JSON.stringify({ settings: { theme: "light" } }), true)).toBe("light");
  expect(run(JSON.stringify({ settings: { theme: "system" } }), true)).toBe("dark");
  expect(run("{bad", true)).toBe("dark");
  expect(run(null, false)).toBe("light");
});
