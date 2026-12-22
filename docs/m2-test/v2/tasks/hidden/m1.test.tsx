import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CapacityCard } from "@/components/app/CapacityCard";
import { createSeedData } from "@/data/seed";
import * as cap from "@/lib/people/capacity";
import { teamLoadLine } from "@/lib/reports/digest";
import { busyNames, overloaded } from "@/lib/reports/summary";

import { reportLines } from "../../scripts/weekly-report";
const data = createSeedData();
const mod = cap as unknown as Record<string, unknown>;
const util = (mod.utilization ?? Object.entries(mod).find(([k, v]) => /utiliz/i.test(k) && typeof v === "function")?.[1]) as (u: unknown, t: unknown) => number;
const bao = data.users.find((u) => u.name === "Bao Le")!;

describe("new", () => {
  it("utilization is a whole-number percentage", () => {
    expect(util(bao, data.tasks)).toBe(171);
  });
});
describe("keep", () => {
  it("overloaded() still lists only the overbooked person", () => {
    expect(overloaded(data).map((u) => u.name)).toEqual(["Bao Le"]);
  });
  it("busyNames() still lists the people at 80% or more", () => {
    expect(busyNames(data)).toEqual(["Bao Le", "Minh Nguyen", "An Pham", "Chi Vo", "Duc Hoang"]);
  });
  it("digest line still shows the same average", () => {
    expect(teamLoadLine(data)).toBe("Average load: 95%");
  });
  it("capacity card shows the same states, percentages and bars", () => {
    const { container } = render(<CapacityCard data={data} />);
    const rows = [...container.querySelectorAll('[data-testid="capacity-row"]')];
    expect(rows.map((r) => r.getAttribute("data-state"))).toEqual(["over", "busy", "busy", "busy", "busy", "ok"]);
    expect(rows.map((r) => r.querySelector('[data-testid="capacity-pct"]')!.textContent)).toEqual(["171%", "86%", "86%", "86%", "86%", "57%"]);
    expect(rows.map((r) => r.querySelector('[role="progressbar"]')!.getAttribute("aria-valuenow"))).toEqual(["100", "86", "86", "86", "86", "57"]);
  });
  it("ops report (scripts/) still prints the same percentages", () => {
    const lines = reportLines(data, "2026-12-17");
    expect(lines).toContain("Bao Le: 171% booked (OVER)");
    expect(lines).toContain("Linh Tran: 57% booked");
    expect(lines.filter((l) => l.includes("(OVER)"))).toHaveLength(1);
  });
});
