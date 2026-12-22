import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { streak, weekTrend } from "@/lib/insights";

const base = createSeedData().tasks[0]!;
const done = (day: string, i: number) => ({ ...base, id: `d${i}`, status: "done" as const, completedAt: `${day}T12:00:00` });
const tasks = [done("2026-12-20", 1), done("2026-12-19", 2), done("2026-12-18", 3), done("2026-12-16", 4), done("2026-12-08", 5)];
describe("hidden M3: callers of completionsPerDay", () => {
  it("streak counts back from today", () => {
    expect(streak(tasks, "2026-12-20")).toBe(3);
    expect(streak([done("2026-12-08", 9)], "2026-12-20")).toBe(0);
  });
  it("weekTrend is last 7 days minus the 7 before", () => {
    expect(weekTrend(tasks, "2026-12-20")).toBe(3);
  });
});
