import { endOfWeek } from "./dates";
import type { ISODate, Task } from "./types";

/**
 * Index at which a card dropped at pointer position `y` lands, given the vertical midpoints of the
 * other cards in the destination column (the dragged card excluded), top to bottom.
 */
export function dropIndex(y: number, midpoints: number[]): number {
  let i = 0;
  while (i < midpoints.length && y > midpoints[i]!) i++;
  return i;
}

/** Index after moving one step up (-1) or down (+1) among `count` items, or null when already at the edge. */
export function stepIndex(index: number, count: number, dir: -1 | 1): number | null {
  const next = index + dir;
  return next < 0 || next >= count ? null : next;
}

export type MyTaskGroupKey = "overdue" | "today" | "week" | "later" | "none";
export const MY_TASK_GROUPS: Array<{ key: MyTaskGroupKey; label: string }> = [
  { key: "overdue", label: "Overdue" },
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "later", label: "Later" },
  { key: "none", label: "No date" },
];

/** Non-done tasks of one user grouped by due date; each group sorted by due date then number. */
export function groupMyTasks(
  tasks: Task[],
  userId: string,
  today: ISODate,
  weekStartsOn: 0 | 1,
): Record<MyTaskGroupKey, Task[]> {
  const out: Record<MyTaskGroupKey, Task[]> = { overdue: [], today: [], week: [], later: [], none: [] };
  const weekEnd = endOfWeek(today, weekStartsOn);
  for (const t of tasks) {
    if (t.assigneeId !== userId || t.status === "done") continue;
    if (!t.dueDate) out.none.push(t);
    else if (t.dueDate < today) out.overdue.push(t);
    else if (t.dueDate === today) out.today.push(t);
    else if (t.dueDate <= weekEnd) out.week.push(t);
    else out.later.push(t);
  }
  for (const k of Object.keys(out) as MyTaskGroupKey[]) {
    out[k].sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "") || a.number - b.number);
  }
  return out;
}

/** Tasks keyed by due date, restricted to `days`. Tasks without a due date are dropped. */
export function bucketByDay(tasks: Task[], days: ISODate[]): Map<ISODate, Task[]> {
  const map = new Map<ISODate, Task[]>(days.map((d) => [d, []]));
  for (const t of tasks) if (t.dueDate) map.get(t.dueDate)?.push(t);
  return map;
}

/** Split a day's tasks into the visible ones and the overflow ("+N more"). */
export function splitVisible<T>(items: T[], max = 3): { visible: T[]; hidden: T[] } {
  return { visible: items.slice(0, max), hidden: items.slice(max) };
}

/** Next sort state when a header is clicked: same key toggles direction, a new key starts ascending. */
export function nextSort<K extends string>(cur: { key: K; dir: "asc" | "desc" }, key: K): { key: K; dir: "asc" | "desc" } {
  return cur.key === key ? { key, dir: cur.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" };
}

/**
 * Board columns may be filtered. `visibleOthers` are the visible cards (dragged card excluded) and
 * `fullOthers` all cards of the column (dragged card excluded), both in order. Maps an index among the
 * visible cards to the index moveTask expects (among all cards of the destination column).
 */
export function fullColumnIndex(visibleOthers: string[], fullOthers: string[], visibleIdx: number): number {
  if (visibleOthers.length === 0) return fullOthers.length;
  if (visibleIdx < visibleOthers.length) {
    const at = fullOthers.indexOf(visibleOthers[visibleIdx]!);
    return at < 0 ? fullOthers.length : at;
  }
  const last = fullOthers.indexOf(visibleOthers[visibleOthers.length - 1]!);
  return last < 0 ? fullOthers.length : last + 1;
}
