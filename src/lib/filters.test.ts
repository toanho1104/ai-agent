import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { EMPTY_FILTERS, filterTasks, groupMyTask, paginate, parseFilters, serializeFilters, sortTasks } from "./filters";
import { completionPerDay, computeKpis, memberReport, projectReport, projectReportCsv } from "./stats";
import { parseImport } from "./importData";
import { validateLabel, validateProject, validateTask, validateUser } from "./validation";
import { loadData, STORAGE_KEY } from "./storage";

const d = createSeedData();
const ctx = { today: "2026-12-17", weekStartsOn: 1 as const, projects: d.projects, users: d.users };

describe("filters", () => {
  it("round-trips query strings", () => {
    const f = { ...EMPTY_FILTERS, q: "nav", status: ["todo" as const, "done" as const], assignee: "unassigned", due: "overdue" as const };
    const s = serializeFilters(f).toString();
    expect(parseFilters(new URLSearchParams(s))).toEqual(f);
    expect(serializeFilters(EMPTY_FILTERS).toString()).toBe("");
    expect(parseFilters(new URLSearchParams("status=bogus&due=x")).status).toEqual([]);
  });
  it("filters by text, code, due and assignee", () => {
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, q: "web-3" }, ctx).map((t) => t.id)).toEqual(["t3"]);
    const overdue = filterTasks(d.tasks, { ...EMPTY_FILTERS, due: "overdue" }, ctx);
    expect(overdue.every((t) => t.dueDate! < "2026-12-17" && t.status !== "done")).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, assignee: "unassigned" }, ctx).every((t) => !t.assigneeId)).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, due: "none" }, ctx).every((t) => !t.dueDate)).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, q: "zzzz" }, ctx)).toEqual([]);
  });
  it("sorts with undated last and reverses", () => {
    const asc = sortTasks(d.tasks, "due", "asc", ctx);
    const desc = sortTasks(d.tasks, "due", "desc", ctx);
    expect(asc[0]!.dueDate! <= asc[1]!.dueDate!).toBe(true);
    expect(asc.at(-1)!.dueDate).toBeNull();
    expect(desc.at(-1)!.dueDate).toBeNull();
    expect(sortTasks(d.tasks, "priority", "desc", ctx)[0]!.priority).toBe("urgent");
  });
  it("paginates", () => {
    const p = paginate(d.tasks, 2, 20);
    expect(p.items.length).toBe(d.tasks.length - 20);
    expect(paginate(d.tasks, 99, 20).page).toBe(p.pageCount);
  });
  it("groups my tasks", () => {
    const t = (due: string | null) => ({ ...d.tasks[0]!, dueDate: due });
    expect(groupMyTask(t("2026-12-16"), "2026-12-17", 1)).toBe("overdue");
    expect(groupMyTask(t("2026-12-17"), "2026-12-17", 1)).toBe("today");
    expect(groupMyTask(t("2026-12-20"), "2026-12-17", 1)).toBe("week");
    expect(groupMyTask(t("2026-12-21"), "2026-12-17", 1)).toBe("later");
    expect(groupMyTask(t(null), "2026-12-17", 1)).toBe("none");
  });
});

describe("stats", () => {
  it("computes KPIs and chart", () => {
    const k = computeKpis(d, "2026-12-17");
    expect(k.activeProjects).toBe(3);
    expect(k.open).toBe(d.tasks.filter((t) => t.status !== "done").length);
    const chart = completionPerDay(d.tasks, "2026-12-17", 14);
    expect(chart).toHaveLength(14);
    expect(chart.at(-1)!.date).toBe("2026-12-17");
  });
  it("reports per project and member", () => {
    const rows = projectReport(d, "2026-12-17");
    expect(rows).toHaveLength(4);
    expect(projectReport(d, "2026-12-17", "p1")).toHaveLength(1);
    expect(projectReportCsv(rows)[0]![0]).toBe("Project");
    const m = memberReport(d, "2026-12-17", new Date("2026-12-17T12:00:00Z"));
    expect(m).toHaveLength(6);
  });
});

describe("import and validation", () => {
  it("accepts seed export", () => {
    const r = parseImport(JSON.stringify(d));
    expect(r.ok && r.summary.users).toBe(6);
  });
  it("rejects bad files", () => {
    expect(parseImport("nope").ok).toBe(false);
    expect(parseImport(JSON.stringify({ ...d, version: 2 })).ok).toBe(false);
    expect(parseImport(JSON.stringify({ ...d, tasks: "x" })).ok).toBe(false);
    expect(parseImport("[]").ok).toBe(false);
  });
  it("validates forms", () => {
    expect(validateTask({ title: "", projectId: "", estimateHours: 0.2 })).toMatchObject({ title: expect.any(String), projectId: expect.any(String), estimateHours: expect.any(String) });
    expect(validateTask({ title: "ok", projectId: "p1", estimateHours: 1.5 })).toEqual({});
    expect(validateProject({ name: "x", key: "WEB", color: "#4f46e5" }, d.projects).key).toBeDefined();
    expect(validateProject({ name: "x", key: "web", color: "#4f46e5" }, d.projects).key).toBeDefined();
    expect(validateProject({ name: "x", key: "NEW", color: "#123456" }, d.projects).color).toBeDefined();
    expect(validateLabel("BUG", "#ef4444", d.labels).name).toBeDefined();
    expect(validateLabel("x".repeat(25), "#ef4444", d.labels).name).toBeDefined();
    expect(validateUser({ name: "A", email: "LINH@teamdesk.dev" }, d.users).email).toBeDefined();
    expect(validateUser({ name: "A", email: "bad" }, d.users).email).toBeDefined();
  });
  it("falls back to seed on corrupt storage", () => {
    const mem: Record<string, string> = { [STORAGE_KEY]: "{oops" };
    const s = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; } };
    expect(loadData(s).recovered).toBe(true);
    mem[STORAGE_KEY] = JSON.stringify({ ...d, version: 9 });
    expect(loadData(s).recovered).toBe(true);
    expect(loadData(s).recovered).toBe(false);
  });
});
