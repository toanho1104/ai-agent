import { expect, test } from "vitest";
import type { Task } from "./types";
import { buildRecurringCopy, nextDueDate } from "./recurrence";
test("nextDueDate", () => {
  expect(nextDueDate(null, "weekly", "2026-12-17")).toBe("2026-12-24");
  expect(nextDueDate("2026-12-10", "daily", "2026-12-17")).toBe("2026-12-11");
  expect(nextDueDate("2026-01-31", "monthly", "2026-12-17")).toBe("2026-02-28");
  expect(nextDueDate("2028-01-31", "monthly", "2026-12-17")).toBe("2028-02-29");
  expect(nextDueDate("2026-12-15", "monthly", "2026-12-17")).toBe("2027-01-15");
  expect(nextDueDate("2026-12-10", "none", "2026-12-17")).toBe("2026-12-10");
  expect(nextDueDate(null, "none", "2026-12-17")).toBe("2026-12-17");
});
test("buildRecurringCopy", () => {
  const t: Task = {
    id: "t1", projectId: "p1", number: 1, title: "Weekly", description: "d", status: "done", priority: "high",
    assigneeId: "u1", labelIds: ["l1"], dueDate: "2026-12-10", estimateHours: 2,
    subtasks: [{ id: "s1", title: "a", done: true }], timeEntries: [{ id: "e1", userId: "u1", startedAt: "x", minutes: 5 }],
    recurrence: "weekly", order: 3, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-12-10T00:00:00.000Z", completedAt: "2026-12-10T00:00:00.000Z",
  };
  const c = buildRecurringCopy(t, { id: "t99", number: 7, today: "2026-12-17", nowIso: "2026-12-17T09:00:00.000Z" });
  expect(c).toMatchObject({ id: "t99", number: 7, status: "todo", completedAt: null, timeEntries: [], dueDate: "2026-12-17", title: "Weekly", recurrence: "weekly", assigneeId: "u1", createdAt: "2026-12-17T09:00:00.000Z", updatedAt: "2026-12-17T09:00:00.000Z" });
  expect(c.subtasks).toEqual([{ id: expect.any(String), title: "a", done: false }]);
  expect(c.subtasks[0].id).not.toBe("s1");
  expect(t.subtasks[0].done).toBe(true);
});
