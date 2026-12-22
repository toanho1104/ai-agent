import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { addDays, completionsPerDay, computeKpis, localDay, upcomingTasks } from "./stats";

describe("stats", () => {
  const data = createSeedData();
  it("adds days across month/year", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-12-20", -6)).toBe("2026-12-14");
  });
  it("computes kpis", () => {
    const k = computeKpis(data, "2026-12-20");
    expect(k.activeProjects).toBe(data.projects.filter((p) => p.status === "active").length);
    expect(k.overdue).toBeLessThanOrEqual(k.open);
  });
  it("chart has 14 days oldest first", () => {
    const c = completionsPerDay(data.tasks, "2026-12-20");
    expect(c).toHaveLength(14);
    expect(c[13]!.date).toBe("2026-12-20");
    expect(c[0]!.date).toBe("2026-12-07");
  });
  it("upcoming is sorted and bounded", () => {
    const u = upcomingTasks(data, "2026-12-20");
    for (const t of u) expect(t.dueDate! >= "2026-12-20" && t.dueDate! <= "2026-12-26").toBe(true);
  });
});

describe("local-day bucketing (any time zone)", () => {
  const local = (y: number, m: number, d: number, h: number, mi: number) => new Date(y, m - 1, d, h, mi).toISOString();
  it("buckets by local day, including just after local midnight", () => {
    expect(localDay(local(2026, 12, 17, 6, 30))).toBe("2026-12-17");
    expect(localDay(local(2026, 12, 11, 0, 5))).toBe("2026-12-11");
    expect(localDay(local(2026, 12, 10, 23, 55))).toBe("2026-12-10");
  });
  it("counts completions at the window start", () => {
    const base = createSeedData();
    const t = { ...base.tasks[0]!, status: "done" as const, completedAt: local(2026, 12, 11, 0, 5) };
    const d = { ...base, tasks: [t] };
    expect(computeKpis(d, "2026-12-17").done7d).toBe(1);
    expect(completionsPerDay([t], "2026-12-17").find((x) => x.date === "2026-12-11")!.count).toBe(1);
  });
});
