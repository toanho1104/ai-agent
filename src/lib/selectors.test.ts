import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { isOverdue, projectProgress, subtaskProgress, taskCode, totalMinutes, userById } from "./selectors";

const d = createSeedData();
it("taskCode", () => expect(taskCode(d, d.tasks[2]!)).toBe("WEB-3"));
it("isOverdue", () => {
  const t = d.tasks[0]!;
  expect(isOverdue({ ...t, dueDate: "2026-12-16", status: "todo" }, "2026-12-17")).toBe(true);
  expect(isOverdue({ ...t, dueDate: "2026-12-17", status: "todo" }, "2026-12-17")).toBe(false);
  expect(isOverdue({ ...t, dueDate: "2026-12-01", status: "done" }, "2026-12-17")).toBe(false);
  expect(isOverdue({ ...t, dueDate: null, status: "todo" }, "2026-12-17")).toBe(false);
});
it("userById", () => {
  expect(userById(d, "u2")?.name).toBe("Minh Nguyen");
  expect(userById(d, "zz")).toBeUndefined();
});
it("projectProgress", () => {
  const p = d.projects[0]!;
  const ts = d.tasks.filter((t) => t.projectId === p.id);
  const done = ts.filter((t) => t.status === "done").length;
  expect(projectProgress(d, p)).toEqual({ total: ts.length, done, percent: Math.round((done / ts.length) * 100) });
  expect(projectProgress({ ...d, tasks: [] }, p)).toEqual({ total: 0, done: 0, percent: 0 });
});
it("subtaskProgress and totalMinutes", () => {
  const t = d.tasks[0]!;
  expect(subtaskProgress(t)).toEqual({ done: 1, total: 3 });
  expect(totalMinutes({ ...t, timeEntries: [{ id: "a", userId: "u1", startedAt: "", minutes: 10 }, { id: "b", userId: "u1", startedAt: "", minutes: 5 }] })).toBe(15);
});
