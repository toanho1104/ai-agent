import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { validateTaskForm, type TaskFormValues } from "./taskForm";

const d = createSeedData();
const ok: TaskFormValues = { title: "T", projectId: "p1", description: "", status: "todo", priority: "low", assigneeId: "", labelIds: [], dueDate: "", estimate: "", recurrence: "none" };
it("validates the task form", () => {
  expect(validateTaskForm(ok, d)).toEqual({});
  expect(validateTaskForm({ ...ok, title: " " }, d).title).toBeDefined();
  expect(validateTaskForm({ ...ok, title: "x".repeat(121) }, d).title).toBeDefined();
  expect(validateTaskForm({ ...ok, projectId: "" }, d).projectId).toBeDefined();
  expect(validateTaskForm({ ...ok, assigneeId: "u4" }, d).assigneeId).toBeDefined();
  expect(validateTaskForm({ ...ok, assigneeId: "u2" }, d)).toEqual({});
  expect(validateTaskForm({ ...ok, estimate: "0.4" }, d).estimate).toBeDefined();
  expect(validateTaskForm({ ...ok, estimate: "100.5" }, d).estimate).toBeDefined();
  expect(validateTaskForm({ ...ok, estimate: "1.3" }, d).estimate).toBeDefined();
  expect(validateTaskForm({ ...ok, estimate: "0.5" }, d)).toEqual({});
});
