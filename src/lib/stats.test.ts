import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { completionByDay, kpis, memberReport, projectReport, projectReportCSVRows } from "./stats";

const d = createSeedData();
const nowDate = new Date(2026, 11, 17, 12, 0, 0);

describe("stats", () => {
  it("computes kpis", () => {
    const k = kpis(d, "2026-12-17", nowDate);
    expect(k.open).toBe(d.tasks.filter((t) => t.status !== "done").length);
    expect(k.activeProjects).toBe(3);
    expect(k.overdue).toBeGreaterThan(0);
  });
  it("counts completions per day over 14 days", () => {
    const days = completionByDay([{ completedAt: new Date(2026, 11, 16, 10).toISOString() }, { completedAt: new Date(2026, 11, 16, 15).toISOString() }, { completedAt: new Date(2026, 10, 1).toISOString() }] as never, "2026-12-17", 14);
    expect(days).toHaveLength(14);
    expect(days[0]!.date).toBe("2026-12-04");
    expect(days[13]!.date).toBe("2026-12-17");
    expect(days.find((x) => x.date === "2026-12-16")!.count).toBe(2);
    expect(days.reduce((a, x) => a + x.count, 0)).toBe(2);
  });
  it("builds project and member reports", () => {
    const rows = projectReport(d, "", "2026-12-17");
    expect(rows).toHaveLength(4);
    expect(rows.reduce((a, r) => a + r.total, 0)).toBe(d.tasks.length);
    expect(projectReport(d, "p1", "2026-12-17")).toHaveLength(1);
    const m = memberReport({ ...d, tasks: [{ ...d.tasks[0]!, assigneeId: "u1", status: "todo", priority: "high", timeEntries: [{ id: "e", userId: "u1", startedAt: new Date(2026, 11, 15).toISOString(), minutes: 90 }, { id: "f", userId: "u1", startedAt: new Date(2026, 10, 25).toISOString(), minutes: 60 }] }] }, "", nowDate);
    const u1 = m.find((r) => r.userId === "u1")!;
    expect(u1.open.high).toBe(1);
    expect(u1.hours7).toBe(1.5);
    expect(u1.hours30).toBe(2.5);
    expect(projectReportCSVRows(rows)[0]![0]).toBe("Project");
  });
});
