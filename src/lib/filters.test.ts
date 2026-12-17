import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import type { Task, TaskStatus } from "./types";
import { emptyFilters, filterTasks, hasActiveFilters, paginate, parseFilters, serializeFilters, sortTasks, taskCode } from "./filters";

const TODAY = "2026-12-17";
const seed = createSeedData();
const statuses: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const tasks: Task[] = seed.tasks.map((t, i) => ({ ...t, status: statuses[i % 4]! }));
const env = (w: 0 | 1 = 1) => ({ projects: seed.projects, today: TODAY, weekStartsOn: w });
const f = (p: Partial<typeof emptyFilters>) => ({ ...emptyFilters, ...p });

describe("parse/serialize", () => {
  it("round-trips", () => {
    const parsed = parseFilters("status=todo,done&q=nav");
    expect(parsed.status).toEqual(["todo", "done"]);
    expect(parsed.q).toBe("nav");
    expect(serializeFilters(parsed)).toBe("status=todo,done&q=nav");
    expect(parseFilters(serializeFilters(parsed))).toEqual(parsed);
  });
  it("accepts URLSearchParams, omits empty, drops invalid values", () => {
    expect(serializeFilters(emptyFilters)).toBe("");
    const p = parseFilters(new URLSearchParams("status=bogus,todo&priority=urgent&due=nope&label=l1,l2&project=p1&assignee=unassigned"));
    expect(p.status).toEqual(["todo"]);
    expect(p.due).toBe("");
    expect(p.label).toEqual(["l1", "l2"]);
    expect(serializeFilters(p)).not.toContain("?");
    expect(serializeFilters(p)).toContain("label=l1,l2");
    expect(parseFilters("")).toEqual(emptyFilters);
  });
  it("completed filter round-trips and rejects unknown values", () => {
    expect(serializeFilters(f({ status: ["done"], completed: "7d" }))).toBe("status=done&completed=7d");
    expect(parseFilters("status=done&completed=7d").completed).toBe("7d");
    expect(parseFilters("completed=30d").completed).toBe("");
    expect(hasActiveFilters(f({ completed: "7d" }))).toBe(true);
  });
  it("completed=7d keeps done tasks completed within today-6..today (local date)", () => {
    const mk = (id: string, completedAt: string | null, status: "done" | "todo" = "done") => ({ ...seed.tasks[0]!, id, status, completedAt });
    const ts = [
      mk("in1", "2026-12-17T08:00:00"),
      mk("in2", "2026-12-11T00:30:00"),
      mk("out-old", "2026-12-10T23:30:00"),
      mk("out-future", "2026-12-18T00:30:00"),
      mk("out-null", null),
      mk("out-open", "2026-12-15T10:00:00", "todo"),
    ];
    expect(filterTasks(ts, f({ completed: "7d" }), env()).map((t) => t.id)).toEqual(["in1", "in2"]);
    expect(filterTasks(ts, f({}), env())).toHaveLength(6);
  });
  it("hasActiveFilters", () => {
    expect(hasActiveFilters(emptyFilters)).toBe(false);
    expect(hasActiveFilters(f({ q: "x" }))).toBe(true);
    expect(hasActiveFilters(f({ label: ["l1"] }))).toBe(true);
  });
});

describe("filterTasks", () => {
  it("due=overdue excludes done", () => {
    const r = filterTasks(tasks, f({ due: "overdue" }), env());
    expect(r.length).toBeGreaterThan(0);
    for (const t of r) {
      expect(t.status).not.toBe("done");
      expect(t.dueDate! < TODAY).toBe(true);
    }
  });
  it("due=today and none", () => {
    expect(filterTasks(tasks, f({ due: "today" }), env()).every((t) => t.dueDate === TODAY)).toBe(true);
    const none = filterTasks(tasks, f({ due: "none" }), env());
    expect(none.length).toBe(tasks.filter((t) => t.dueDate === null).length);
    expect(none.length).toBeGreaterThan(0);
  });
  it("week honors weekStartsOn", () => {
    const mk = (d: string): Task => ({ ...tasks[0]!, dueDate: d });
    const set = ["2026-12-13", "2026-12-14", "2026-12-19", "2026-12-20", "2026-12-21"].map(mk);
    expect(filterTasks(set, f({ due: "week" }), env(1)).map((t) => t.dueDate)).toEqual(["2026-12-14", "2026-12-19", "2026-12-20"]);
    expect(filterTasks(set, f({ due: "week" }), env(0)).map((t) => t.dueDate)).toEqual(["2026-12-13", "2026-12-14", "2026-12-19"]);
  });
  it("assignee unassigned / id", () => {
    const un = filterTasks(tasks, f({ assignee: "unassigned" }), env());
    expect(un.length).toBe(tasks.filter((t) => !t.assigneeId).length);
    expect(un.length).toBeGreaterThan(0);
    expect(filterTasks(tasks, f({ assignee: "u2" }), env()).every((t) => t.assigneeId === "u2")).toBe(true);
  });
  it("OR within field, AND across fields", () => {
    const or = filterTasks(tasks, f({ status: ["todo", "done"] }), env());
    expect(or.every((t) => t.status === "todo" || t.status === "done")).toBe(true);
    expect(or.some((t) => t.status === "todo") && or.some((t) => t.status === "done")).toBe(true);
    const and = filterTasks(tasks, f({ status: ["todo", "done"], project: "p1" }), env());
    expect(and.every((t) => t.projectId === "p1" && (t.status === "todo" || t.status === "done"))).toBe(true);
    expect(and.length).toBeLessThan(or.length);
    const lab = filterTasks(tasks, f({ label: ["l1", "l2"] }), env());
    expect(lab.every((t) => t.labelIds.some((l) => l === "l1" || l === "l2"))).toBe(true);
    expect(filterTasks(tasks, f({ priority: ["urgent"] }), env()).every((t) => t.priority === "urgent")).toBe(true);
  });
  it("q matches title and code case-insensitively", () => {
    const byCode = filterTasks(tasks, f({ q: "web-3" }), env());
    expect(byCode.map((t) => t.id)).toContain("t3");
    expect(filterTasks(tasks, f({ q: "NAVBAR" }), env()).map((t) => t.title)).toEqual(["Fix navbar overflow on mobile"]);
    expect(taskCode(tasks[2]!, seed.projects)).toBe("WEB-3");
  });
});

describe("sortTasks", () => {
  const senv = { projects: seed.projects, users: seed.users };
  it("due asc puts null last, desc reverses non-null order", () => {
    const asc = sortTasks(tasks, "due", "asc", senv);
    const firstNull = asc.findIndex((t) => t.dueDate === null);
    expect(asc.slice(firstNull).every((t) => t.dueDate === null)).toBe(true);
    const nn = asc.slice(0, firstNull).map((t) => t.dueDate!);
    expect([...nn].sort()).toEqual(nn);
    const desc = sortTasks(tasks, "due", "desc", senv);
    const dn = desc.filter((t) => t.dueDate).map((t) => t.dueDate!);
    expect([...dn].sort().reverse()).toEqual(dn);
  });
  it("is stable and does not mutate", () => {
    const copy = [...tasks];
    const r = sortTasks(tasks, "priority", "asc", senv);
    expect(tasks).toEqual(copy);
    for (let i = 1; i < r.length; i++) {
      if (r[i - 1]!.priority === r[i]!.priority) expect(tasks.indexOf(r[i - 1]!)).toBeLessThan(tasks.indexOf(r[i]!));
    }
  });
  it("status and priority by workflow rank, not alphabet", () => {
    const st = sortTasks(tasks, "status", "asc", senv).map((t) => t.status);
    expect(st[0]).toBe("todo");
    expect(st[st.length - 1]).toBe("done");
    // seed priorities are only medium/urgent (quirk), so vary them here
    const varied = tasks.map((t, i) => ({ ...t, priority: (["urgent", "low", "high", "medium"] as const)[i % 4]! }));
    const pr = sortTasks(varied, "priority", "asc", senv).map((t) => t.priority);
    expect(pr[0]).toBe("low");
    expect(pr[pr.length - 1]).toBe("urgent");
  });
  it("code, title, project, assignee", () => {
    const code = sortTasks(tasks, "code", "asc", senv).map((t) => taskCode(t, seed.projects));
    expect(code.indexOf("WEB-2")).toBeLessThan(code.indexOf("WEB-10"));
    const title = sortTasks(tasks, "title", "asc", senv).map((t) => t.title.toLowerCase());
    expect([...title].sort((a, b) => a.localeCompare(b))).toEqual(title);
    expect(sortTasks(tasks, "project", "asc", senv)[0]!.projectId).toBe("p3");
    const asg = sortTasks(tasks, "assignee", "asc", senv);
    expect(asg[asg.length - 1]!.assigneeId).toBeNull();
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 45 }, (_, i) => i);
  it("clamps high page", () => {
    const r = paginate(items, 9, 20);
    expect(r.page).toBe(3);
    expect(r.pageCount).toBe(3);
    expect(r.items).toHaveLength(5);
  });
  it("clamps low page and handles empty", () => {
    expect(paginate(items, 0, 20).page).toBe(1);
    const e = paginate([], 4, 20);
    expect(e).toEqual({ items: [], page: 1, pageCount: 1 });
  });
  it("guards a non-positive page size", () => {
    for (const size of [0, -5, NaN]) {
      const r = paginate(items, 1, size);
      expect(r.items).toHaveLength(1);
      expect(r.pageCount).toBe(45);
    }
  });
});
