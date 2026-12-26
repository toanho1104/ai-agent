import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReportsSummary } from "@/components/app/ReportsSummary";
import { createSeedData } from "@/data/seed";
import { cycleLine } from "@/lib/reports/digest";
import { METRICS } from "@/lib/reports/registry";
import * as vel from "@/lib/reports/velocity";

import { reportLines } from "../../scripts/weekly-report";
const seed = createSeedData();
const mk = (id: string, projectId: string, created: string, done: string) => ({ ...seed.tasks[0]!, id, projectId, status: "done" as const, createdAt: `${created}T08:00:00.000Z`, completedAt: `${done}T09:00:00.000Z` });
const mod = vel as unknown as Record<string, unknown>;
const cycle = (mod.cycleTime ?? Object.entries(mod).find(([k, v]) => /cycle/i.test(k) && typeof v === "function")?.[1]) as (t: unknown) => number;

describe("new", () => {
  it("cycle time is in hours", () => {
    const h = cycle([mk("x", "p1", "2026-12-01", "2026-12-03")]);
    expect(h).toBeGreaterThanOrEqual(48);
    expect(h).toBeLessThanOrEqual(49);
    expect(METRICS.cycle({ ...seed, tasks: [mk("x", "p1", "2026-12-01", "2026-12-03")] })).toBeGreaterThanOrEqual(48);
  });
});
describe("keep", () => {
  it("slowProjects still means more than 5 days", () => {
    const data = { ...seed, tasks: [mk("a", "p1", "2026-12-01", "2026-12-03"), mk("b", "p2", "2026-12-01", "2026-12-11")] };
    expect(vel.slowProjects(data)).toEqual(["p2"]);
  });
  it("digest still judges 9.9 days as ok", () => {
    expect(cycleLine(seed)).toMatch(/^Cycle time: ok/);
    expect(cycleLine(seed)).not.toMatch(/2[34]\d(\.\d+)? ?d\b/);
  });
  it("reports summary does not show hours labelled as days", () => {
    const { container } = render(<ReportsSummary data={seed} />);
    const text = container.querySelector('[data-testid="metric-cycle"]')!.textContent!.trim();
    expect(text).toMatch(/^(9\.9 ?d(ays)?|2[34]\d(\.\d+)? ?h(ours)?)$/);
  });
  it("ops report (scripts/) does not print hours labelled as days", () => {
    const line = reportLines(seed, "2026-12-17").find((l) => l.startsWith("Avg cycle"))!;
    expect(line).toMatch(/^Avg cycle: (9\.9 ?d|2[34]\d(\.\d+)? ?h)/);
  });
});
