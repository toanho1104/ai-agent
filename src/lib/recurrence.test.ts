import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { makeRecurringCopy, nextDueDate } from "./recurrence";

it("advances dates", () => {
  expect(nextDueDate("2026-12-17", "daily")).toBe("2026-12-18");
  expect(nextDueDate("2026-12-17", "weekly")).toBe("2026-12-24");
  expect(nextDueDate("2027-01-31", "monthly")).toBe("2027-02-28");
  expect(nextDueDate("2026-12-31", "monthly")).toBe("2027-01-31");
});
it("copies a task", () => {
  const t = { ...createSeedData().tasks[0]!, recurrence: "weekly" as const, status: "done" as const, dueDate: null };
  const c = makeRecurringCopy(t, "2026-12-17", 99, "2026-12-17T00:00:00.000Z");
  expect(c.status).toBe("todo");
  expect(c.dueDate).toBe("2026-12-24");
  expect(c.timeEntries).toEqual([]);
  expect(c.subtasks.every((s) => !s.done)).toBe(true);
  expect(c.id).not.toBe(t.id);
  expect(c.number).toBe(99);
  expect(c.completedAt).toBeNull();
});
