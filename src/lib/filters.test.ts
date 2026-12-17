import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { filterTasks, paginate, parseFilters, serializeFilters, sortTasks, type TaskFilters } from "./filters";

const empty: TaskFilters = { q: "", status: [], priority: [], assignee: null, labels: [], project: null, due: "" };
const d = createSeedData();
const T = d.tasks;

it("serialize omits defaults and round-trips", () => {
  expect(serializeFilters(empty).toString()).toBe("");
  const f: TaskFilters = { ...empty, q: "a b", status: ["todo", "done"], priority: ["high"], assignee: "none", labels: ["l1"], project: "p1", due: "week" };
  expect(parseFilters(serializeFilters(f))).toEqual(f);
});
it("parse tolerates junk", () => {
  const f = parseFilters(new URLSearchParams("status=zzz,todo&priority=x&due=bogus&assignee="));
  expect(f).toEqual({ ...empty, status: ["todo"] });
});
it("filters by status, due and text", () => {
  expect(filterTasks(d, T, { ...empty, status: ["done"] }, "2026-12-17", 1).every((t) => t.status === "done")).toBe(true);
  const od = filterTasks(d, T, { ...empty, due: "overdue" }, "2026-12-17", 1);
  expect(od.every((t) => t.status !== "done" && t.dueDate! < "2026-12-17")).toBe(true);
  expect(filterTasks(d, T, { ...empty, due: "none" }, "2026-12-17", 1).every((t) => !t.dueDate)).toBe(true);
  const t0 = T[0]!;
  expect(filterTasks(d, T, { ...empty, q: t0.title.toUpperCase() }, "2026-12-17", 1)).toContain(t0);
});
it("week uses weekStartsOn", () => {
  const t = { ...T[0]!, dueDate: "2026-12-13" }; // Sunday
  expect(filterTasks(d, [t], { ...empty, due: "week" }, "2026-12-17", 1)).toHaveLength(0);
  expect(filterTasks(d, [t], { ...empty, due: "week" }, "2026-12-17", 0)).toHaveLength(1);
  const u = { ...t, dueDate: "2026-12-20" }; // Sunday: next week when ws=1
  expect(filterTasks(d, [u], { ...empty, due: "week" }, "2026-12-17", 1)).toHaveLength(1);
  expect(filterTasks(d, [u], { ...empty, due: "week" }, "2026-12-17", 0)).toHaveLength(0);
});
it("sorts and reverses", () => {
  const a = sortTasks(d, T, "title", "asc").map((t) => t.title);
  expect(a).toEqual([...a].sort((x, y) => x.localeCompare(y)));
  expect(sortTasks(d, T, "title", "desc").map((t) => t.title)).toEqual([...a].reverse());
  const p = sortTasks(d, T, "priority", "desc");
  expect(p[0]!.priority).toBe("urgent");
});
it("paginate clamps", () => {
  const r = paginate([1, 2, 3, 4, 5], 9, 2);
  expect(r).toEqual({ items: [5], page: 3, pages: 3, total: 5 });
  expect(paginate([], 0, 2)).toEqual({ items: [], page: 1, pages: 1, total: 0 });
});

it("completed=7d filters by completion day and round-trips", () => {
  const f: TaskFilters = { ...empty, completed: "7d" };
  expect(parseFilters(serializeFilters(f)).completed).toBe("7d");
  expect(parseFilters(new URLSearchParams("completed=1y")).completed).toBeUndefined();
  const at = (c: string | null) => ({ ...T[0]!, completedAt: c, dueDate: null });
  const day = (iso: string) => `${iso}T12:00:00.000Z`;
  const r = filterTasks(d, [at(day("2026-12-17")), at(day("2026-12-11")), at(day("2026-12-10")), at(null)], f, "2026-12-17", 1);
  expect(r.map((t) => t.completedAt)).toEqual([day("2026-12-17"), day("2026-12-11")]);
});
