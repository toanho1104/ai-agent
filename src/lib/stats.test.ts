import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { completionsPerDay, memberStats, projectStats } from "./stats";

const d = createSeedData();
it("projectStats rows and filter", () => {
  const rows = projectStats(d);
  expect(rows).toHaveLength(d.projects.length);
  const r = rows[0]!;
  expect(r.total).toBe(d.tasks.filter((t) => t.projectId === r.project.id).length);
  expect(r.pct).toBe(r.total ? Math.round((r.done / r.total) * 100) : 0);
  expect(projectStats(d, r.project.id)).toHaveLength(1);
});
it("memberStats counts open by priority and hours", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  const t = { ...d.tasks[0]!, status: "todo" as const, priority: "high" as const, assigneeId: "u9", projectId: "p9",
    timeEntries: [{ id: "a", userId: "u9", startedAt: "2026-12-16T00:00:00Z", minutes: 60 }, { id: "b", userId: "u9", startedAt: "2026-11-30T00:00:00Z", minutes: 120 }, { id: "c", userId: "u9", startedAt: "2026-10-01T00:00:00Z", minutes: 600 }] };
  const dd = { ...d, users: [{ ...d.users[0]!, id: "u9" }], tasks: [t] };
  const [r] = memberStats(dd, undefined, now);
  expect(r!.openByPriority.high).toBe(1);
  expect(r!.hours7).toBe(1);
  expect(r!.hours30).toBe(3);
  expect(memberStats(dd, "other", now)[0]!.openByPriority.high).toBe(0);
});
it("completionsPerDay is 14 days ending today", () => {
  const t = { ...d.tasks[0]!, completedAt: "2026-12-17T08:00:00" };
  const r = completionsPerDay({ ...d, tasks: [t] }, "2026-12-17", 14);
  expect(r).toHaveLength(14);
  expect(r[0]!.date).toBe("2026-12-04");
  expect(r[13]).toEqual({ date: "2026-12-17", count: 1 });
});
