import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import type { AppData, Task, TaskStatus } from "./types";
import { setNow } from "./clock";
import { filterTasks, parseFilters } from "./filters";
import { completionSeries, dashboardKpis, memberReport, projectCounts, projectReport, reportCsv, upcomingForUser } from "./stats";

const TODAY = "2026-12-17";
const statuses: TaskStatus[] = ["todo", "in_progress", "review", "done"];
function fixture(): AppData {
  const d = createSeedData();
  const tasks: Task[] = d.tasks.map((t, i) =>
    t.projectId === "p4" ? t : { ...t, status: statuses[i % 4]!, completedAt: statuses[i % 4] === "done" ? `2026-12-${String(10 + (i % 8)).padStart(2, "0")}T12:00:00` : null },
  );
  return { ...d, tasks };
}

describe("projectCounts", () => {
  it("counts total/open/done/pct", () => {
    const d = fixture();
    const mine = d.tasks.filter((t) => t.projectId === "p1");
    const done = mine.filter((t) => t.status === "done").length;
    const c = projectCounts(d, "p1");
    expect(c).toEqual({ total: mine.length, open: mine.length - done, done, pct: Math.round((done / mine.length) * 100) });
  });
  it("empty project gives pct 0", () => {
    expect(projectCounts(fixture(), "nope")).toEqual({ total: 0, open: 0, done: 0, pct: 0 });
  });
});

describe("dashboardKpis", () => {
  it("counts tasks across all projects (same as the linked /tasks filters) and active projects only for the project card", () => {
    const d = fixture();
    const ts = d.tasks;
    const k = dashboardKpis(d, TODAY);
    expect(k.open).toBe(ts.filter((t) => t.status !== "done").length);
    expect(k.overdue).toBe(ts.filter((t) => t.status !== "done" && t.dueDate && t.dueDate < TODAY).length);
    expect(k.doneLast7).toBe(ts.filter((t) => t.completedAt && t.completedAt.slice(0, 10) >= "2026-12-11" && t.completedAt.slice(0, 10) <= TODAY).length);
    expect(k.activeProjects).toBe(3);
    expect(k.overdue).toBeGreaterThan(0);
    const env = { projects: d.projects, today: TODAY, weekStartsOn: 1 as const };
    expect(filterTasks(d.tasks, parseFilters("status=todo,in_progress,review"), env)).toHaveLength(k.open);
    expect(filterTasks(d.tasks, parseFilters("due=overdue"), env)).toHaveLength(k.overdue);
    expect(filterTasks(d.tasks, parseFilters("status=done&completed=7d"), env)).toHaveLength(k.doneLast7);
  });
  it("includes tasks of archived projects", () => {
    const d = fixture();
    const p4 = d.projects.find((p) => p.status === "archived")!;
    const before = dashboardKpis(d, TODAY).open;
    const reopened = { ...d, tasks: [...d.tasks, { ...d.tasks[0]!, id: "extra", projectId: p4.id, status: "todo" as const, completedAt: null }] };
    expect(dashboardKpis(reopened, TODAY).open).toBe(before + 1);
  });
});

describe("completionSeries", () => {
  it("has 14 entries ending today, counted by local date", () => {
    const d = fixture();
    const s = completionSeries(d, TODAY);
    expect(s).toHaveLength(14);
    expect(s[13]!.date).toBe(TODAY);
    expect(s[0]!.date).toBe("2026-12-04");
    const one = { ...d, tasks: [{ ...d.tasks[0]!, completedAt: "2026-12-16T10:00:00", status: "done" as const }, { ...d.tasks[1]!, completedAt: "2026-12-16T23:30:00", status: "done" as const }, { ...d.tasks[2]!, completedAt: "2026-11-01T10:00:00", status: "done" as const }] };
    const s2 = completionSeries(one, TODAY);
    expect(s2.find((x) => x.date === "2026-12-16")!.count).toBe(2);
    expect(s2.reduce((a, x) => a + x.count, 0)).toBe(2);
    expect(completionSeries(d, TODAY, 5)).toHaveLength(5);
  });
});

describe("upcomingForUser", () => {
  it("excludes done, past, far-future and others; sorted by due", () => {
    const d = fixture();
    const r = upcomingForUser(d, "u1", TODAY);
    expect(r.length).toBeGreaterThan(0);
    for (const t of r) {
      expect(t.assigneeId).toBe("u1");
      expect(t.status).not.toBe("done");
      expect(t.dueDate! >= TODAY && t.dueDate! <= "2026-12-24").toBe(true);
    }
    const dues = r.map((t) => t.dueDate!);
    expect([...dues].sort()).toEqual(dues);
  });
});

describe("projectReport / csv", () => {
  it("computes hours and overdue", () => {
    const d = fixture();
    const rows = projectReport(d, "p1");
    expect(rows).toHaveLength(1);
    const ts = d.tasks.filter((t) => t.projectId === "p1");
    expect(rows[0]!.total).toBe(ts.length);
    expect(rows[0]!.estimateHours).toBe(ts.reduce((a, t) => a + (t.estimateHours ?? 0), 0));
    expect(rows[0]!.loggedHours).toBeCloseTo(ts.reduce((a, t) => a + t.timeEntries.reduce((x, e) => x + e.minutes, 0), 0) / 60, 5);
    expect(projectReport(d, "")).toHaveLength(4);
  });
  it("overdue uses the clock", () => {
    const d = fixture();
    setNow(new Date(2026, 11, 17, 9));
    const o = projectReport(d, "p1")[0]!.overdue;
    setNow(null);
    expect(o).toBe(d.tasks.filter((t) => t.projectId === "p1" && t.status !== "done" && t.dueDate && t.dueDate < TODAY).length);
  });
  it("csv header and rows", () => {
    const d = fixture();
    const lines = reportCsv(projectReport(d, "")).split("\r\n");
    expect(lines[0]).toBe("Project,Key,Total,Done,Completion %,Overdue,Estimated hours,Logged hours");
    expect(lines).toHaveLength(5);
    expect(lines[1]!.startsWith("Website Redesign,WEB,")).toBe(true);
    expect(reportCsv([])).toBe("Project,Key,Total,Done,Completion %,Overdue,Estimated hours,Logged hours");
  });
});

describe("memberReport", () => {
  it("hours7 only counts entries inside window", () => {
    const d = fixture();
    const now = new Date(2026, 11, 17, 12, 0, 0);
    const iso = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();
    const base = d.tasks[0]!;
    const t: Task = {
      ...base, projectId: "p1", assigneeId: "u1", status: "in_progress", priority: "high",
      timeEntries: [
        { id: "a", userId: "u1", startedAt: iso(1), minutes: 60 },
        { id: "b", userId: "u1", startedAt: iso(10), minutes: 120 },
        { id: "c", userId: "u1", startedAt: iso(40), minutes: 600 },
        { id: "d", userId: "u2", startedAt: iso(1), minutes: 30 },
      ],
    };
    const r = memberReport({ ...d, tasks: [t] }, "", now);
    const u1 = r.find((x) => x.user.id === "u1")!;
    expect(u1.hours7).toBe(1);
    expect(u1.hours30).toBe(3);
    expect(u1.open.high).toBe(1);
    expect(u1.open.low).toBe(0);
    expect(r.find((x) => x.user.id === "u2")!.hours7).toBe(0.5);
    expect(r).toHaveLength(6);
  });
  it("counts manually logged time for today even before 12:00 and uses local calendar days", () => {
    const d = fixture();
    const now = new Date(2026, 11, 17, 8, 0, 0); // 08:00 local
    const noon = (day: number) => new Date(2026, 11, day, 12, 0, 0).toISOString();
    const t: Task = {
      ...d.tasks[0]!, projectId: "p1", assigneeId: "u1", status: "in_progress",
      timeEntries: [
        { id: "a", userId: "u1", startedAt: noon(17), minutes: 60 }, // today, later than now
        { id: "b", userId: "u1", startedAt: noon(11), minutes: 120 }, // today-6: inside 7d
        { id: "c", userId: "u1", startedAt: noon(10), minutes: 180 }, // today-7: only 30d
        { id: "d", userId: "u1", startedAt: noon(18), minutes: 600 }, // tomorrow: ignored
        { id: "e", userId: "u1", startedAt: noon(-13), minutes: 60 }, // 17 Nov: today-30, outside
      ],
    };
    const u1 = memberReport({ ...d, tasks: [t] }, "", now).find((x) => x.user.id === "u1")!;
    expect(u1.hours7).toBe(3);
    expect(u1.hours30).toBe(6);
  });
  it("project filter restricts tasks", () => {
    const d = fixture();
    const now = new Date(2026, 11, 17, 12);
    const all = memberReport(d, "", now).reduce((a, r) => a + Object.values(r.open).reduce((x, y) => x + y, 0), 0);
    const p1 = memberReport(d, "p1", now).reduce((a, r) => a + Object.values(r.open).reduce((x, y) => x + y, 0), 0);
    expect(p1).toBeLessThan(all);
  });
});
