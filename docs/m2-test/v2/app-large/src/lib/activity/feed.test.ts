import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { activityVerb, recentActivity } from "./feed";

describe("feed", () => {
  const data = createSeedData();
  it("limits the feed", () => {
    expect(recentActivity(data, 2)).toHaveLength(2);
  });
  it("names verbs", () => {
    expect(activityVerb("comment.created")).toBe("commented");
    expect(activityVerb("task.status")).toBe("moved");
  });
});
