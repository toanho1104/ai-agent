import type { Theme } from "./types";

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

export const resolveTheme = (t: Theme, prefersDark: boolean): "light" | "dark" => (t === "dark" || (t === "system" && prefersDark) ? "dark" : "light");

export const nextTheme = (t: Theme): Theme => (t === "light" ? "dark" : t === "dark" ? "system" : "light");

export const CHORD_TIMEOUT_MS = 1000;
const GO: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };

export type KeyAction = { type: "new-task" } | { type: "help" } | { type: "go"; href: string } | null;

/** Pure shortcut handling. `pendingAt` is when `g` was pressed (or null). */
export function handleKey(key: string, nowMs: number, pendingAt: number | null): { action: KeyAction; pendingAt: number | null } {
  if (pendingAt !== null && nowMs - pendingAt <= CHORD_TIMEOUT_MS && GO[key]) return { action: { type: "go", href: GO[key] }, pendingAt: null };
  if (key === "g") return { action: null, pendingAt: nowMs };
  if (key === "n") return { action: { type: "new-task" }, pendingAt: null };
  if (key === "?") return { action: { type: "help" }, pendingAt: null };
  return { action: null, pendingAt: null };
}
