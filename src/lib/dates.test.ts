import { describe, expect, it } from "vitest";
import { addMonths, formatDate, monthGrid, nextDueDate, relativeTime, startOfWeek } from "./dates";

describe("dates", () => {
  it("clamps monthly recurrence", () => {
    expect(nextDueDate("2027-01-31", "monthly", "2027-01-01")).toBe("2027-02-28");
    expect(nextDueDate("2028-01-31", "monthly", "2028-01-01")).toBe("2028-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
  });
  it("advances daily/weekly and uses today without due date", () => {
    expect(nextDueDate("2026-12-31", "daily", "2026-12-17")).toBe("2027-01-01");
    expect(nextDueDate(null, "weekly", "2026-12-17")).toBe("2026-12-24");
  });
  it("formats dates", () => {
    expect(formatDate("2026-12-17", "dd/MM/yyyy")).toBe("17/12/2026");
    expect(formatDate("2026-12-17", "MM/dd/yyyy")).toBe("12/17/2026");
    expect(formatDate(null, "yyyy-MM-dd")).toBe("");
  });
  it("week start", () => {
    expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14");
    expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
    expect(startOfWeek("2026-12-14", 1)).toBe("2026-12-14");
  });
  it("month grid", () => {
    const g = monthGrid(2026, 11, 1);
    expect(g[0]![0]).toBe("2026-11-30");
    expect(g.at(-1)!.at(-1)).toBe("2027-01-03");
  });
  it("relative time", () => {
    const n = new Date("2026-12-17T12:00:00Z");
    expect(relativeTime("2026-12-17T11:55:00Z", n)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-17T11:59:50Z", n)).toBe("just now");
    expect(relativeTime("2026-12-15T12:00:00Z", n)).toBe("2 days ago");
  });
});
