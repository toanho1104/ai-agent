import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { exportRows } from "@/lib/export";
import { projectLoggedHours, remainingHours } from "@/lib/workload";

const data = createSeedData(); const base = data.tasks[0]!;
const mk = (minutes: number, estimateHours: number | null) => ({ ...base, estimateHours, timeEntries: [{ id: "e", userId: "u", startedAt: "2026-12-14T09:00:00.000Z", minutes }] });
describe("hidden M5: other callers of the logged-time helper keep 2 decimals", () => {
  it("export", () => { expect(Number(exportRows({ ...data, tasks: [mk(75, 2)] })[0]![4])).toBe(1.25); });
  it("remaining and project total", () => {
    expect(remainingHours(mk(75, 2))).toBe(0.75);
    expect(projectLoggedHours([mk(75, 2), mk(75, 2)], base.projectId)).toBe(2.5);
  });
});
