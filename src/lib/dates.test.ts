import { describe, expect, it } from "vitest";
import { addDays, addMonths, endOfWeek, formatDate, formatElapsed, isValidISODate, monthGrid, relativeTime, startOfWeek } from "./dates";

describe("dates", () => {
  it("adds days across month boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("clamps monthly additions", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-01-15", -2)).toBe("2025-11-15");
  });
  it("computes week bounds", () => {
    expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14");
    expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
    expect(endOfWeek("2026-12-17", 1)).toBe("2026-12-20");
  });
  it("formats", () => {
    expect(formatDate("2026-12-17", "dd/MM/yyyy")).toBe("17/12/2026");
    expect(formatDate("2026-12-17", "MM/dd/yyyy")).toBe("12/17/2026");
    expect(formatDate("2026-12-17", "yyyy-MM-dd")).toBe("2026-12-17");
    expect(formatElapsed(3725000)).toBe("01:02:05");
  });
  it("validates", () => {
    expect(isValidISODate("2026-02-30")).toBe(false);
    expect(isValidISODate("2026-02-28")).toBe(true);
  });
  it("builds month grids", () => {
    const g = monthGrid(2026, 11, 1);
    expect(g[0]![0]).toBe("2026-11-30");
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(g.flat()).toContain("2026-12-31");
    expect(monthGrid(2026, 11, 0)[0]![0]).toBe("2026-11-29");
  });
  it("formats relative times", () => {
    const n = new Date("2026-12-17T12:00:00Z");
    expect(relativeTime("2026-12-17T11:55:00Z", n)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-17T11:59:50Z", n)).toBe("just now");
    expect(relativeTime("2026-12-17T09:00:00Z", n)).toBe("3 hours ago");
    expect(relativeTime("2026-12-15T12:00:00Z", n)).toBe("2 days ago");
  });
});
