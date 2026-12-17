import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { validateImport } from "./importData";

const d = createSeedData();
it("accepts valid", () => {
  const r = validateImport(JSON.stringify(d));
  expect(r).toMatchObject({ ok: true, counts: { users: d.users.length, projects: d.projects.length, tasks: d.tasks.length } });
});
it("rejects bad input", () => {
  for (const raw of ["{nope", "null", JSON.stringify({ ...d, version: 2 }), JSON.stringify({ ...d, version: undefined }),
    JSON.stringify({ ...d, tasks: undefined }), JSON.stringify({ ...d, users: {} }), JSON.stringify({ ...d, settings: undefined })]) {
    const r = validateImport(raw);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
  }
});
it("rejects malformed items deeply", () => {
  const bads = [
    { ...d, tasks: [{ id: "x" }] },
    { ...d, users: [{ ...d.users[0], role: "king" }] },
    { ...d, projects: [{ ...d.projects[0], memberIds: "a" }] },
    { ...d, tasks: [{ ...d.tasks[0], subtasks: [{ id: 1 }] }] },
    { ...d, settings: { ...d.settings, currentUserId: "nobody" } },
    { ...d, settings: { ...d.settings, weekStartsOn: 3 } },
    { ...d, comments: [null] },
  ];
  for (const b of bads) expect(validateImport(JSON.stringify(b)).ok).toBe(false);
  const r = validateImport(JSON.stringify(bads[0]));
  if (!r.ok) expect(r.errors[0]).toMatch(/^tasks\[0\]/);
});
