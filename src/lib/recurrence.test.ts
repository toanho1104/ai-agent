import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { advanceDate, nextRecurringTask } from "./recurrence";

const base = { ...createSeedData().tasks[0]!, recurrence: "weekly" as const, dueDate: "2027-01-31" as string | null };
const o = { today: "2026-12-17", nowIso: "2026-12-17T10:00:00.000Z", id: "new", number: 99, order: 3 };

describe("recurrence", () => {
  it("advances by period", () => {
    expect(advanceDate("2026-12-17", "daily")).toBe("2026-12-18");
    expect(advanceDate("2026-12-17", "weekly")).toBe("2026-12-24");
    expect(advanceDate("2027-01-31", "monthly")).toBe("2027-02-28");
  });
  it("creates a reset copy", () => {
    const t = { ...base, recurrence: "monthly" as const, status: "done" as const, subtasks: [{ id: "a", title: "x", done: true }], timeEntries: [{ id: "e", userId: "u1", startedAt: "x", minutes: 5 }] };
    const c = nextRecurringTask(t, o)!;
    expect(c.dueDate).toBe("2027-02-28");
    expect(c.status).toBe("todo");
    expect(c.subtasks.map((s) => s.done)).toEqual([false]);
    expect(c.timeEntries).toEqual([]);
    expect(c.completedAt).toBeNull();
    expect(c.number).toBe(99);
  });
  it("uses today when there is no due date and skips non-recurring", () => {
    expect(nextRecurringTask({ ...base, dueDate: null }, o)!.dueDate).toBe("2026-12-24");
    expect(nextRecurringTask({ ...base, recurrence: "none" }, o)).toBeNull();
  });
});
