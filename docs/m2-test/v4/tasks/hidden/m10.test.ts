import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { invoiceNumber } from "@/lib/billing/invoices";
import { invoicePeriod } from "@/lib/reports/summary";
import { invoiceFileName } from "../../scripts/payroll-export";

const data = createSeedData();
const web = data.projects[0]!;

describe("new", () => {
  it("invoice numbers lead with the period", () => {
    expect(invoiceNumber(web, "2026-12-17")).toBe("2026-12-WEB");
  });
});
describe("keep", () => {
  it("the period of an invoice number is still read correctly", () => {
    expect(invoicePeriod(invoiceNumber(web, "2026-12-17"))).toBe("December 2026");
    expect(invoicePeriod(invoiceNumber(data.projects[1]!, "2027-01-05"))).toBe("January 2027");
  });
  it("export file names (scripts/) are unchanged", () => {
    expect(invoiceFileName(invoiceNumber(web, "2026-12-17"))).toBe("web_202612.csv");
  });
});
