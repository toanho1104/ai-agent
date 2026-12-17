import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { barGeometry, CHART, CompletionChart } from "./CompletionChart";
import { recentActivity } from "./DashboardView";
import { createSeedData } from "@/data/seed";

afterEach(cleanup);
const series = [
  { date: "2026-12-15", count: 0 },
  { date: "2026-12-16", count: 2 },
  { date: "2026-12-17", count: 4 },
];

describe("barGeometry", () => {
  it("scales to the max and zero bars have no height", () => {
    const { bars, max } = barGeometry(series);
    expect(max).toBe(4);
    expect(bars[0]!.height).toBe(0);
    expect(bars[1]!.height).toBeCloseTo(bars[2]!.height / 2);
    expect(bars[2]!.y).toBe(CHART.padTop);
  });
  it("handles all-zero and empty series", () => {
    expect(barGeometry([{ date: "2026-12-17", count: 0 }]).bars[0]!.height).toBe(0);
    expect(barGeometry([]).bars).toEqual([]);
  });
});

describe("CompletionChart", () => {
  it("has an aria summary, a labelled rect per bar and a table alternative", () => {
    const { container } = render(<CompletionChart series={series} dateFormat="yyyy-MM-dd" />);
    expect(screen.getByRole("img", { name: /3 days: 6 tasks in total/ })).toBeInTheDocument();
    const rects = container.querySelectorAll("rect");
    expect(rects).toHaveLength(3);
    expect(rects[2]).toHaveAttribute("aria-label", "2026-12-17: 4 tasks completed");
    expect(rects[2]!.querySelector("title")).toHaveTextContent("2026-12-17: 4 tasks completed");
    const rows = within(screen.getByRole("table", { hidden: true })).getAllByRole("row", { hidden: true });
    expect(rows).toHaveLength(4);
  });
});

describe("recentActivity", () => {
  it("returns at most 8 entries, newest first", () => {
    const d = createSeedData();
    const r = recentActivity(d, 8);
    expect(r.length).toBeLessThanOrEqual(8);
    for (let i = 1; i < r.length; i++) expect(r[i - 1]!.at >= r[i]!.at).toBe(true);
  });
});
