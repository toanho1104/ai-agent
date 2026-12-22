import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TeamTable } from "@/components/app/TeamTable";
import { createSeedData } from "@/data/seed";
import { burnRate, costToDate } from "@/lib/billing/budget";
import { invoiceLines, invoiceTotal } from "@/lib/billing/invoices";
import * as rates from "@/lib/billing/rates";
import { projectCostLine, topEarnerLine } from "@/lib/reports/summary";

import { overdueLines, payrollRows } from "../../scripts/payroll-export";
const data = createSeedData();
const mod = rates as unknown as Record<string, unknown>;
const rate = (mod.hourlyRate ?? Object.entries(mod).find(([k, v]) => /hourly/i.test(k) && typeof v === "function")?.[1]) as (u: unknown) => number;

describe("new", () => {
  it("hourlyRate is in cents", () => {
    expect(rate(data.users.find((u) => u.role === "owner")!)).toBe(12000);
    expect(rate(data.users.find((u) => u.role === "member")!)).toBe(7000);
  });
});
describe("keep", () => {
  it("invoice amounts are unchanged", () => {
    expect(invoiceLines(data, "p1").map((l) => l.amount)).toEqual([12000, 35625, 28000, 38500]);
    expect(invoiceTotal(invoiceLines(data, "p1"))).toBe(114125);
  });
  it("project cost and burn rate are unchanged (dollars)", () => {
    expect(costToDate(data, "p1")).toBe(1141.25);
    expect(burnRate(data, "p1", "2026-12-17")).toBe(20.38);
  });
  it("report lines are unchanged", () => {
    expect(projectCostLine(data, "p1")).toBe("Website Redesign: $1,141.25 spent");
    expect(topEarnerLine(data)).toBe("Linh Tran ($120/h)");
  });
  it("team table still shows dollars per hour", () => {
    const { container } = render(<TeamTable data={data} />);
    const cells = [...container.querySelectorAll('[data-testid="team-rate"]')].map((c) => c.textContent!.replace(/\.00/, ""));
    expect(cells).toEqual(["$120/h", "$95/h", "$70/h", "$70/h", "$70/h", "$70/h"]);
  });
  it("payroll export (scripts/) still pays the same dollars", () => {
    expect(payrollRows(data)).toEqual(["Linh Tran,4.5,584.55", "Minh Nguyen,9.75,1002.67", "An Pham,7.75,587.26", "Bao Le,5.75,435.71", "Chi Vo,9.5,719.86", "Duc Hoang,9.25,700.92"]);
  });
});
