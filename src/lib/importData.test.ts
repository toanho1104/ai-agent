import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { parseImport, validateAppData } from "./importData";

it("accepts seed data", () => {
  const r = validateAppData(createSeedData());
  expect(r.ok).toBe(true);
  if (r.ok) expect(r.counts).toMatchObject({ users: 6, projects: 4 });
});
it("rejects bad input without throwing", () => {
  expect(parseImport("{nope").ok).toBe(false);
  expect(validateAppData(null).ok).toBe(false);
  expect(validateAppData([]).ok).toBe(false);
  const v = validateAppData({ ...createSeedData(), version: 2 });
  expect(v.ok).toBe(false);
  if (!v.ok) expect(v.errors[0]).toMatch(/version/i);
  const bad = { ...createSeedData(), tasks: "x" };
  expect(validateAppData(bad).ok).toBe(false);
  const badUser = createSeedData(); badUser.settings.currentUserId = "ghost";
  expect(validateAppData(badUser).ok).toBe(false);
  const badTask = createSeedData(); (badTask.tasks[0] as unknown as Record<string, unknown>).subtasks = null;
  expect(validateAppData(badTask).ok).toBe(false);
});
