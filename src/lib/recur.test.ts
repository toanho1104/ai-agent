import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { nextRecurrence } from "./recur";

const base = () => ({
  ...createSeedData().tasks[0]!,
  recurrence: "monthly" as const,
  status: "done" as const,
  completedAt: "2026-12-17T10:00:00.000Z",
  subtasks: [{ id: "s", title: "x", done: true }],
  timeEntries: [{ id: "e", userId: "u1", startedAt: "2026-12-14T09:00:00.000Z", minutes: 30 }],
});

it("copies with reset fields and clamped monthly due date", () => {
  const c = nextRecurrence({ ...base(), dueDate: "2027-01-31" }, "2026-12-17");
  expect(c).toMatchObject({ status: "todo", completedAt: null, timeEntries: [], dueDate: "2027-02-28" });
  expect(c.subtasks).toEqual([{ id: "s", title: "x", done: false }]);
  expect(c).not.toHaveProperty("id");
});
it("uses today when there is no due date", () => {
  expect(nextRecurrence({ ...base(), dueDate: null }, "2027-01-31").dueDate).toBe("2027-02-28");
});
