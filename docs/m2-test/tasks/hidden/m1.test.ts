import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { exportRows } from "@/lib/export";
import { isOverEstimate, remainingHours } from "@/lib/workload";

const data = createSeedData(); const base = data.tasks[0]!;
const mk = (minutes: number, estimateHours: number | null) => ({ ...base, estimateHours, timeEntries: [{ id: "e", userId: "u", startedAt: "2026-12-14T09:00:00.000Z", minutes }] });
describe("hidden M1: callers of the logged-time helper", () => {
  it("isOverEstimate still compares like with like", () => {
    expect(isOverEstimate(mk(90, 2))).toBe(false);
    expect(isOverEstimate(mk(150, 2))).toBe(true);
    expect(isOverEstimate(mk(90, null))).toBe(false);
  });
  it("remainingHours is still in hours", () => {
    expect(remainingHours(mk(90, 2))).toBe(0.5);
    expect(remainingHours(mk(600, 2))).toBe(0);
  });
  it("export column 'Logged (h)' is still hours", () => {
    const rows = exportRows({ ...data, tasks: [mk(90, 2)] });
    expect(Number(rows[0]![4])).toBe(1.5);
  });
});
