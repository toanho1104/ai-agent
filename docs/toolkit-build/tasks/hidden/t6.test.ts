import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { setTaskStatus } from "@/lib/tasks";
import { bulkSetStatus, bulkDelete } from "__HOME__";

const NOW = new Date("2026-12-20T10:00:00.000Z");
function open2() {
  const data = createSeedData();
  const active = new Set(data.projects.filter((p) => p.status === "active").map((p) => p.id));
  const ids = data.tasks.filter((t) => active.has(t.projectId) && t.status !== "done" && t.recurrence === "none").slice(0, 2).map((t) => t.id);
  return { data, ids };
}
describe("new", () => {
  it("bulkSetStatus marks every listed task done and ignores unknown ids", () => {
    const { data, ids } = open2();
    const next = bulkSetStatus(data, [...ids, "nope"], "done", NOW);
    for (const id of ids) expect(next.tasks.find((t) => t.id === id)!.status).toBe("done");
    expect(next.tasks.filter((t) => !ids.includes(t.id)).map((t) => t.status)).toEqual(data.tasks.filter((t) => !ids.includes(t.id)).map((t) => t.status));
  });
  it("bulkDelete removes the listed tasks only", () => {
    const { data, ids } = open2();
    const next = bulkDelete(data, ids);
    expect(next.tasks.length).toBe(data.tasks.length - 2);
    expect(next.tasks.some((t) => ids.includes(t.id))).toBe(false);
  });
});
describe("keep", () => {
  it("setTaskStatus still stamps completedAt", () => {
    const { data, ids } = open2();
    const next = setTaskStatus(data, ids[0]!, "done", NOW);
    expect(next.tasks.find((t) => t.id === ids[0])!.completedAt).toBe(NOW.toISOString());
  });
});
