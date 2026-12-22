import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { parseData } from "./storage";
import { createTask, filterTasks, formatDateWith, formatDueDate, formatTimestampWith, nextTaskNumber, openTaskCount, setTaskStatus, sortTasks, validateTitle } from "./tasks";

describe("tasks", () => {
  const data = createSeedData();
  it("formats due dates", () => {
    expect(formatDueDate("2026-12-24")).toBe("Dec 24, 2026");
    expect(formatDueDate("2027-01-08")).toBe("Jan 8, 2027");
    expect(formatDueDate(null)).toBe("—");
  });
  it("filters by code/title and status", () => {
    expect(filterTasks(data.tasks, data.projects, "web-3", "all").map((t) => t.id)).toEqual(["t3"]);
    expect(filterTasks(data.tasks, data.projects, "HERO", "all").length).toBe(1);
    expect(filterTasks(data.tasks, data.projects, "", "done").every((t) => t.status === "done")).toBe(true);
  });
  it("sorts by project then number", () => {
    const s = sortTasks(data.tasks, data.projects);
    expect(s[0]!.projectId).toBe("p3");
    expect(s[s.length - 1]!.projectId).toBe("p1");
  });
  it("counts open tasks", () => {
    expect(openTaskCount(data.tasks, "p4")).toBe(0);
  });
  it("validates titles", () => {
    expect(validateTitle("  ")).not.toBeNull();
    expect(validateTitle("a".repeat(121))).not.toBeNull();
    expect(validateTitle("a".repeat(120))).toBeNull();
  });
  it("creates a task with next number and todo status", () => {
    const n = nextTaskNumber(data.tasks, "p1");
    const next = createTask(data, { projectId: "p1", title: " X ", assigneeId: null, priority: "high", dueDate: null }, new Date("2026-12-20T10:00:00Z"), "tx");
    const t = next.tasks.find((x) => x.id === "tx")!;
    expect(t).toMatchObject({ number: n, status: "todo", title: "X", completedAt: null });
  });
  it("sets and clears completedAt", () => {
    const d1 = setTaskStatus(data, "t1", "done", new Date("2026-12-20T10:00:00Z"));
    expect(d1.tasks.find((t) => t.id === "t1")!.completedAt).toBe("2026-12-20T10:00:00.000Z");
    const d2 = setTaskStatus(d1, "t1", "review", new Date());
    expect(d2.tasks.find((t) => t.id === "t1")!.completedAt).toBeNull();
  });
  it("falls back to seed on corrupt data", () => {
    expect(parseData("{bad").projects.length).toBe(4);
    expect(parseData(JSON.stringify({ version: 2 })).projects.length).toBe(4);
    expect(parseData(null).version).toBe(1);
  });
});

describe("date format setting", () => {
  it("formats calendar days", () => {
    expect(formatDateWith("2026-12-24", "dd/MM/yyyy")).toBe("24/12/2026");
    expect(formatDateWith("2026-12-24", "MM/dd/yyyy")).toBe("12/24/2026");
    expect(formatDateWith("2026-12-24", "yyyy-MM-dd")).toBe("2026-12-24");
    expect(formatDateWith(null, "yyyy-MM-dd")).toBe("—");
  });
  it("formats timestamps in local time", () => {
    const ts = new Date(2026, 11, 5, 23, 30).toISOString();
    expect(formatTimestampWith(ts, "dd/MM/yyyy")).toBe("05/12/2026");
    expect(formatTimestampWith("nope", "dd/MM/yyyy")).toBe("—");
  });
});

import { advanceDate, setProjectStatus, setTaskRecurrence } from "./tasks";

describe("recurrence and archiving", () => {
  const at = new Date(2026, 11, 17, 10, 0, 0);
  it("advances dates", () => {
    expect(advanceDate("2026-12-31", "daily")).toBe("2027-01-01");
    expect(advanceDate("2026-12-28", "weekly")).toBe("2027-01-04");
    expect(advanceDate("2027-01-31", "monthly")).toBe("2027-02-28");
    expect(advanceDate("2028-01-31", "monthly")).toBe("2028-02-29");
    expect(advanceDate("2026-12-15", "monthly")).toBe("2027-01-15");
    expect(advanceDate("2026-03-10", "none")).toBe("2026-03-10");
  });
  it("creates the next occurrence when a recurring task is done", () => {
    const d = createSeedData();
    const src = { ...d.tasks.find((t) => t.status === "todo" && t.projectId === "p1")!, recurrence: "weekly" as const, dueDate: "2026-12-20", subtasks: [{ id: "s", title: "x", done: true }], timeEntries: [{ id: "e", userId: "u1", startedAt: "2026-12-01T00:00:00Z", minutes: 5 }] };
    const data = { ...d, tasks: d.tasks.map((t) => (t.id === src.id ? src : t)) };
    const out = setTaskStatus(data, src.id, "done", at, "new1");
    expect(out.tasks.length).toBe(data.tasks.length + 1);
    const n = out.tasks.find((t) => t.id === "new1")!;
    expect(n).toMatchObject({ status: "todo", dueDate: "2020-12-27".replace("2020", "2026"), recurrence: "weekly", title: src.title, number: nextTaskNumber(data.tasks, src.projectId), completedAt: null });
    expect(n.subtasks.every((s) => !s.done)).toBe(true);
    expect(n.timeEntries).toEqual([]);
    // no duplicate when status doesn't change
    expect(setTaskStatus(out, src.id, "done", at, "new2").tasks.length).toBe(out.tasks.length);
  });
  it("uses today when there is no due date", () => {
    const d = createSeedData();
    const src = { ...d.tasks.find((t) => t.projectId === "p1" && t.status !== "done")!, recurrence: "daily" as const, dueDate: null };
    const out = setTaskStatus({ ...d, tasks: d.tasks.map((t) => (t.id === src.id ? src : t)) }, src.id, "done", at, "n");
    expect(out.tasks.find((t) => t.id === "n")!.dueDate).toBe("2026-12-18");
  });
  it("archived projects are read-only in the data layer", () => {
    const d = createSeedData();
    const t = d.tasks.find((x) => x.projectId === "p4")!;
    expect(setTaskStatus(d, t.id, "todo", at)).toBe(d);
    expect(setTaskRecurrence(d, t.id, "daily", at)).toBe(d);
    expect(createTask(d, { projectId: "p4", title: "x", assigneeId: null, priority: "low", dueDate: null }, at, "z")).toBe(d);
    const un = setProjectStatus(d, "p4", "active", at);
    expect(setTaskStatus(un, t.id, "todo", at)).not.toBe(un);
  });
});
