import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { billableDays } from "@/lib/billing/invoices";
import { workdaysBetween } from "@/lib/dates/workdays";
import { workdaysLeft } from "@/lib/reports/burndown";
import { throughputPerWorkday } from "@/lib/reports/velocity";

import { reportLines } from "../../scripts/weekly-report";
const data = createSeedData();

describe("new", () => {
  it("the end day is not counted", () => {
    expect(workdaysBetween("2026-12-14", "2026-12-18")).toBe(4);
    expect(workdaysBetween("2026-12-16", "2026-12-16")).toBe(0);
    expect(workdaysBetween("2026-12-18", "2026-12-21")).toBe(1);
  });
});
describe("keep", () => {
  it("an invoice period still bills both its first and last day", () => {
    expect(billableDays("2026-12-14", "2026-12-18")).toBe(5);
    expect(billableDays("2026-12-16", "2026-12-16")).toBe(1);
  });
  it("workdaysLeft still counts today and the due date", () => {
    const t = { ...data.tasks[0]!, dueDate: "2026-12-18" };
    expect(workdaysLeft(t, "2026-12-16")).toBe(3);
    expect(workdaysLeft({ ...t, dueDate: "2026-12-16" }, "2026-12-16")).toBe(1);
  });
  it("throughput per working day still divides by all days of the period", () => {
    expect(throughputPerWorkday(data.tasks, "2026-12-07", "2026-12-11")).toBe(1.4);
  });
  it("ops report (scripts/) still counts today and the last day of the month", () => {
    expect(reportLines(data, "2026-12-17")).toContain("Workdays left this month: 11");
  });
});
