import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { needsEscalation } from "@/lib/activity/notifications";
import { daysUntil } from "@/lib/dates/ranges";
import { lateTasks, worstDelay } from "@/lib/reports/burndown";
import { rankTasks, urgencyScore } from "@/lib/search/rank";

import { overdueLines, payrollRows } from "../../scripts/payroll-export";
const data = createSeedData();
const T = "2026-12-17";

describe("new", () => {
  it("never returns a negative number", () => {
    expect(daysUntil("2026-12-10", T)).toBe(0);
    expect(daysUntil("2026-12-20", T)).toBe(3);
  });
});
describe("keep", () => {
  it("late tasks are still found", () => {
    expect(lateTasks(data.tasks, T).map((t) => t.id)).toEqual(["t1", "t5", "t11", "t13", "t17", "t23", "t25", "t29"]);
    expect(worstDelay(data.tasks, T)).toBe(5);
  });
  it("tasks more than two days late still need escalation", () => {
    const t = { ...data.tasks[0]!, status: "todo" as const, dueDate: "2026-12-10" };
    expect(needsEscalation(t, T)).toBe(true);
    expect(needsEscalation({ ...t, dueDate: "2026-12-16" }, T)).toBe(false);
  });
  it("overdue tasks still outrank tasks due today, later ones more", () => {
    const t = { ...data.tasks[0]!, status: "todo" as const, priority: "medium" as const };
    const late = { ...t, id: "late", dueDate: "2026-12-10" }, later = { ...t, id: "later", dueDate: "2026-12-01" }, now = { ...t, id: "now", dueDate: T };
    expect(urgencyScore(late, T)).toBeGreaterThan(urgencyScore(now, T));
    expect(rankTasks([now, late, later], T).map((x) => x.id)).toEqual(["later", "late", "now"]);
  });
  it("overdue export (scripts/) still lists late tasks with their delay", () => {
    expect(overdueLines(data, T)).toEqual(["WEB-1: 2 days late", "WEB-5: 5 days late", "WEB-11: 5 days late", "MOB-1: 2 days late", "MOB-5: 5 days late", "MOB-11: 5 days late", "BIL-1: 2 days late", "BIL-5: 5 days late"]);
  });
});
