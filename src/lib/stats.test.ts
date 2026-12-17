import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { completionByDay, dashboardKpis, groupMyTasks, memberReport, projectReport, projectReportCSV } from "./stats";

const d = createSeedData();
const now = new Date("2026-12-17T12:00:00");

it("kpis", () => {
  const k = dashboardKpis(d.tasks, d.projects, "2026-12-17", now);
  expect(k.open).toBe(d.tasks.filter((t) => t.status !== "done").length);
  expect(k.activeProjects).toBe(3);
  expect(k.overdue).toBeGreaterThan(0);
});
it("completion chart has 14 days ending today", () => {
  const c = completionByDay(d.tasks, "2026-12-17", 14);
  expect(c).toHaveLength(14);
  expect(c[13]!.date).toBe("2026-12-17");
  expect(c[0]!.date).toBe("2026-12-04");
  expect(c.reduce((a, x) => a + x.count, 0)).toBe(d.tasks.filter((t) => t.completedAt && t.completedAt >= "2026-12-04" && t.completedAt < "2026-12-18").length);
});
it("project report", () => {
  const r = projectReport(d.tasks, d.projects, "2026-12-17");
  const p1 = r.find((x) => x.key === "WEB")!;
  expect(p1.total).toBe(12);
  expect(p1.percent).toBe(Math.round((p1.done / 12) * 100));
  expect(projectReportCSV(r)[0]).toContain("Project");
});
it("member report counts open by priority", () => {
  const m = memberReport(d.tasks, d.users, now);
  const total = m.reduce((a, x) => a + Object.values(x.open).reduce((s, n) => s + n, 0), 0);
  expect(total).toBe(d.tasks.filter((t) => t.assigneeId && t.status !== "done").length);
});
it("groups my tasks", () => {
  const g = groupMyTasks(d.tasks.filter((t) => t.status !== "done"), "2026-12-17", "2026-12-20");
  expect(g.overdue.every((t) => t.dueDate! < "2026-12-17")).toBe(true);
  expect(g.today.every((t) => t.dueDate === "2026-12-17")).toBe(true);
  expect(g.none.every((t) => t.dueDate === null)).toBe(true);
});
