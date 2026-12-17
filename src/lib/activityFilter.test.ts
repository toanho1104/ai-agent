import { describe, expect, it } from "vitest";
import { filterActivity } from "./activityFilter";
import type { Activity } from "./types";

const a = (id: string, at: string, projectId: string | null, type: Activity["type"] = "task.created"): Activity =>
  ({ id, type, actorId: "u", projectId, taskId: null, message: id, at });

describe("filterActivity", () => {
  const list = [a("1", "2026-01-01T00:00:00Z", "p1"), a("2", "2026-01-03T00:00:00Z", "p2", "member.role"), a("3", "2026-01-02T00:00:00Z", "p1", "member.role")];
  it("sorts newest first without mutating", () => {
    expect(filterActivity(list).map((x) => x.id)).toEqual(["2", "3", "1"]);
    expect(list[0]!.id).toBe("1");
  });
  it("filters by project and type", () => {
    expect(filterActivity(list, "p1").map((x) => x.id)).toEqual(["3", "1"]);
    expect(filterActivity(list, "p1", "member.role").map((x) => x.id)).toEqual(["3"]);
    expect(filterActivity(list, "p9")).toEqual([]);
  });
});
