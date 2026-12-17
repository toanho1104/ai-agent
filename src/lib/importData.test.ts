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
