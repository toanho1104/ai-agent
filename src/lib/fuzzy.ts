import { taskCode } from "./selectors";
import type { AppData } from "./types";

export interface PaletteItem { kind: "task" | "project" | "action"; id: string; label: string; href?: string; action?: string }

/** Subsequence match; higher is better, null when q is not a subsequence. */
export function fuzzyScore(q: string, text: string): number | null {
  if (!q) return 0;
  const a = q.toLowerCase(), b = text.toLowerCase();
  let score = 0, run = 0, j = 0;
  for (let i = 0; i < b.length && j < a.length; i++) {
    if (b[i] === a[j]) { run++; score += 1 + run * 2 + (i === 0 ? 5 : 0); j++; } else run = 0;
  }
  return j < a.length ? null : score - b.length * 0.01;
}

const NAV: [string, string][] = [
  ["Dashboard", "/"], ["My tasks", "/my-tasks"], ["Projects", "/projects"], ["Tasks", "/tasks"], ["Calendar", "/calendar"],
  ["Team", "/team"], ["Activity", "/activity"], ["Reports", "/reports"], ["Settings", "/settings"],
];

export function searchPalette(d: AppData, q: string, limit = 20): PaletteItem[] {
  const items: PaletteItem[] = [
    { kind: "action", id: "new-task", label: "New task", action: "new-task" },
    ...NAV.map(([n, href]): PaletteItem => ({ kind: "action", id: `go:${href}`, label: `Go to ${n}`, href })),
    ...d.projects.map((p): PaletteItem => ({ kind: "project", id: p.id, label: `${p.name} (${p.key})`, href: `/projects/${p.id}` })),
    ...d.tasks.map((t): PaletteItem => ({ kind: "task", id: t.id, label: `${taskCode(d, t)} ${t.title}`, href: `/tasks/${t.id}` })),
  ];
  const scored = items.map((i, n) => ({ i, n, s: fuzzyScore(q.trim(), i.label) })).filter((x) => x.s !== null);
  scored.sort((x, y) => y.s! - x.s! || x.n - y.n);
  return scored.slice(0, limit).map((x) => x.i);
}
