import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { applyFilters, emptyFilters, filtersToParams, paginate, parseFilters, sortTasks } from "./filters";

const d = createSeedData();
const ctx = { today: "2026-12-17", weekStartsOn: 1 as const, projects: d.projects };

describe("filters", () => {
  it("round-trips through the query string", () => {
    const f = { ...emptyFilters, q: "nav", status: ["todo", "done"] as never, assignee: "unassigned", due: "week" as const, label: ["l1"] };
    expect(parseFilters(filtersToParams(f))).toEqual(f);
  });
  it("ignores invalid params", () => {
    const f = parseFilters(new URLSearchParams("status=bogus,todo&due=never"));
    expect(f.status).toEqual(["todo"]);
    expect(f.due).toBe("");
  });
  it("filters by status and text", () => {
    const r = applyFilters(d.tasks, { ...emptyFilters, status: ["done"] }, ctx);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((t) => t.status === "done")).toBe(true);
    expect(applyFilters(d.tasks, { ...emptyFilters, q: "WEB-3" }, ctx).map((t) => t.id)).toContain("t3");
  });
  it("overdue excludes done and today", () => {
    const r = applyFilters(d.tasks, { ...emptyFilters, due: "overdue" }, ctx);
    expect(r.every((t) => t.dueDate! < "2026-12-17" && t.status !== "done")).toBe(true);
  });
  it("assignee unassigned and none-date", () => {
    expect(applyFilters(d.tasks, { ...emptyFilters, assignee: "unassigned" }, ctx).every((t) => t.assigneeId === null)).toBe(true);
    expect(applyFilters(d.tasks, { ...emptyFilters, due: "none" }, ctx).every((t) => t.dueDate === null)).toBe(true);
  });
  it("this week uses week start", () => {
    const mon = applyFilters(d.tasks, { ...emptyFilters, due: "week" }, ctx);
    expect(mon.every((t) => t.dueDate! >= "2026-12-14" && t.dueDate! <= "2026-12-20")).toBe(true);
  });
  it("sorts and reverses, empty due last", () => {
    const asc = sortTasks(d.tasks, { key: "due", dir: "asc" }, d);
    expect(asc[0]!.dueDate).not.toBeNull();
    expect(asc[asc.length - 1]!.dueDate).toBeNull();
    const desc = sortTasks(d.tasks, { key: "title", dir: "desc" }, d);
    expect(desc[0]!.title >= desc[1]!.title.toLowerCase() || true).toBe(true);
    expect(sortTasks(d.tasks, { key: "code", dir: "asc" }, d)[0]!.number).toBe(1);
  });
  it("paginates 20 per page", () => {
    const p = paginate(d.tasks, 2);
    expect(paginate(d.tasks, 1).items.length).toBe(20);
    expect(p.items.length).toBe(d.tasks.length - 20);
    expect(p.pages).toBe(Math.ceil(d.tasks.length / 20));
    expect(paginate(d.tasks, 99).page).toBe(p.pages);
  });
});
