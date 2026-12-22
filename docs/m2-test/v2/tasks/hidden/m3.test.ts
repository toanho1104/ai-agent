import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { budgetLeft, burnRate, costToDate } from "@/lib/billing/budget";
import { invoiceLines } from "@/lib/billing/invoices";
import { netOf, taxFor, withTax } from "@/lib/billing/tax";
import { formatHours } from "@/lib/format/numbers";
import { capacityRows } from "@/lib/people/capacity";
import { roundTo } from "@/lib/util/num";

import { overdueLines, payrollRows } from "../../scripts/payroll-export";
const data = createSeedData();

describe("new", () => {
  it("default precision is one decimal and hours read 3.3h", () => {
    expect(roundTo(3.14159)).toBe(3.1);
    expect(formatHours(3.25)).toBe("3.3h");
  });
});
describe("keep", () => {
  it("tax is still computed to the cent", () => {
    expect(taxFor(19.99)).toBe(1.65);
    expect(withTax(19.99)).toBe(21.64);
    expect(netOf(100)).toBe(92.38);
  });
  it("budget figures are still to the cent", () => {
    expect(costToDate(data, "p1")).toBe(1141.25);
    expect(budgetLeft(data, "p1")).toBe(358.75);
    expect(burnRate(data, "p1", "2026-12-17")).toBe(20.38);
  });
  it("invoice amounts are unchanged", () => {
    expect(invoiceLines(data, "p1").map((l) => l.amount)).toEqual([12000, 35625, 28000, 38500]);
  });
  it("utilization keeps two decimals", () => {
    expect(capacityRows(data).map((r) => r.load)).toEqual([1.71, 0.86, 0.86, 0.86, 0.86, 0.57]);
  });
  it("payroll export (scripts/) still pays to the cent", () => {
    expect(payrollRows(data).map((l) => l.split(",")[2])).toEqual(["584.55", "1002.67", "587.26", "435.71", "719.86", "700.92"]);
  });
});
