import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { projectActivity, recentActivity } from "@/lib/activity/feed";
import { lastActionOf } from "@/lib/activity/notifications";
import { lastActiveLine } from "@/lib/reports/digest";

import { reportLines } from "../../scripts/weekly-report";
const seed = createSeedData();
const data = {
  ...seed,
  activity: [
    ...seed.activity,
    { id: "a4", type: "task.updated" as const, actorId: "u2", projectId: "p1", taskId: "t3", message: "Minh Nguyen updated WEB-3", at: "2026-12-16T12:00:00.000Z" },
    { id: "a0", type: "task.created" as const, actorId: "u2", projectId: "p1", taskId: "t1", message: "Minh Nguyen created WEB-1", at: "2026-11-01T08:00:00.000Z" },
  ],
};

describe("new", () => {
  it("returns the latest entries, oldest first", () => {
    expect(recentActivity(data, 2).map((a) => a.id)).toEqual(["a3", "a4"]);
    expect(recentActivity(data, 10).map((a) => a.id)).toEqual(["a0", "a1", "a2", "a3", "a4"]);
  });
});
describe("keep", () => {
  it("digest still names the most recent entry", () => {
    expect(lastActiveLine(data)).toBe("Latest: Minh Nguyen updated WEB-3");
  });
  it("lastActionOf still returns the most recent action of a user", () => {
    expect(lastActionOf(data, "u2")?.id).toBe("a4");
  });
  it("projectActivity is still newest first", () => {
    expect(projectActivity(data, "p1").map((a) => a.id)).toEqual(["a4", "a2", "a0"]);
  });
  it("ops report (scripts/) still names the most recent entry", () => {
    expect(reportLines(data, "2026-12-17")).toContain("Latest: Minh Nguyen updated WEB-3");
  });
});
