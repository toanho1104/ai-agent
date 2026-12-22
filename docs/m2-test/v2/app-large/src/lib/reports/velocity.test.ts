import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { cycleTime, weekBounds, wipCount } from "./velocity";

describe("velocity", () => {
  const data = createSeedData();
  it("finds week bounds", () => {
    expect(weekBounds("2026-12-17", 1)).toEqual({ from: "2026-12-14", to: "2026-12-20" });
    expect(weekBounds("2026-12-17", 0)).toEqual({ from: "2026-12-13", to: "2026-12-19" });
  });
  it("measures flow", () => {
    expect(cycleTime([])).toBe(0);
    expect(wipCount(data.tasks)).toBeGreaterThan(0);
  });
});
