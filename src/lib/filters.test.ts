import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { applyFilters, EMPTY_FILTERS, groupMyTask, hasFilters, paginate, parseFilters, sortTasks, writeFilters } from "./filters";

const d = createSeedData();
const ctx = { projects: d.projects, today: "2026-12-17", weekStartsOn: 1 as const };

describe("filters", () => {
  it("round-trips through the query string", () => {
    const f = { ...EMPTY_FILTERS, q: "nav", status: ["todo" as const, "done" as const], assignee: "unassigned", labels: ["l1"], due: "week" as const };
    const qs = writeFilters(new URLSearchParams("page=2"), f);
    expect(qs.get("page")).toBe("2");
    expect(parseFilters(new URLSearchParams(qs.toString()))).toEqual(f);
    expect(parseFilters(new URLSearchParams("status=bogus&due=nope"))).toEqual(EMPTY_FILTERS);
    expect(hasFilters(EMPTY_FILTERS)).toBe(false);
  });
  it("filters by text, code, status, assignee and project", () => {
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, q: "web-3" }, ctx).map((t) => t.id)).toEqual(["t3"]);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, q: "NAVBAR" }, ctx).length).toBeGreaterThan(0);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, status: ["done"] }, ctx).every((t) => t.status === "done")).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, assignee: "unassigned" }, ctx).every((t) => !t.assigneeId)).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, project: "p3" }, ctx).every((t) => t.projectId === "p3")).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, q: "zzzzz" }, ctx)).toEqual([]);
  });
  it("filters by due range", () => {
    const over = applyFilters(d.tasks, { ...EMPTY_FILTERS, due: "overdue" }, ctx);
    expect(over.length).toBeGreaterThan(0);
    expect(over.every((t) => t.dueDate! < "2026-12-17" && t.status !== "done")).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, due: "today" }, ctx).every((t) => t.dueDate === "2026-12-17")).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, due: "week" }, ctx).every((t) => t.dueDate! >= "2026-12-17" && t.dueDate! <= "2026-12-20")).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, due: "none" }, ctx).every((t) => t.dueDate === null)).toBe(true);
  });
  it("sorts and reverses", () => {
    const sctx = { projects: d.projects, userName: (id: string | null) => d.users.find((u) => u.id === id)?.name ?? "", labelName: (id: string) => d.labels.find((l) => l.id === id)?.name ?? "" };
    const asc = sortTasks(d.tasks, "due", "asc", sctx);
    expect(asc[0]!.dueDate! <= asc[10]!.dueDate!).toBe(true);
    expect(asc[asc.length - 1]!.dueDate).toBeNull();
    expect(sortTasks(d.tasks, "title", "desc", sctx)[0]!.title >= sortTasks(d.tasks, "title", "desc", sctx)[1]!.title).toBe(true);
    expect(sortTasks(d.tasks, "priority", "desc", sctx)[0]!.priority).toBe("urgent");
  });
  it("paginates", () => {
    const p = paginate(d.tasks, 2, 20);
    expect(p.items.length).toBe(18);
    expect(p.pages).toBe(2);
    expect(paginate(d.tasks, 99, 20).page).toBe(2);
    expect(paginate([], 1, 20).pages).toBe(1);
  });
  it("groups my tasks", () => {
    const g = (due: string | null) => groupMyTask({ dueDate: due } as never, "2026-12-17", 1);
    expect([g("2026-12-10"), g("2026-12-17"), g("2026-12-19"), g("2026-12-21"), g(null)]).toEqual(["overdue", "today", "week", "later", "none"]);
  });
});
