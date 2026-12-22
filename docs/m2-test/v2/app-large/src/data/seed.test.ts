import { describe, expect, it } from "vitest";
import { createSeedData } from "./seed";

describe("seed data", () => {
  it("is deterministic and internally consistent", () => {
    const a = createSeedData();
    expect(createSeedData()).toEqual(a);
    const projectIds = new Set(a.projects.map((p) => p.id));
    const userIds = new Set(a.users.map((u) => u.id));
    for (const t of a.tasks) {
      expect(projectIds.has(t.projectId)).toBe(true);
      if (t.assigneeId) expect(userIds.has(t.assigneeId)).toBe(true);
    }
    expect(a.tasks.length).toBe(38);
  });
});
