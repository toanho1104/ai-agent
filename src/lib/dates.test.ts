import { describe, expect, it } from "vitest";
import { addDays, addMonths, formatDate, isValidISODate, monthGrid, relativeTime, weekRange, formatDuration } from "./dates";

describe("dates", () => {
  it("clamps monthly additions", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-03-31", 1)).toBe("2026-04-30");
  });
  it("adds days across months", () => { expect(addDays("2026-12-31", 1)).toBe("2027-01-01"); });
  it("formats dates", () => {
    expect(formatDate("2026-12-17", "dd/MM/yyyy")).toBe("17/12/2026");
    expect(formatDate("2026-12-17", "MM/dd/yyyy")).toBe("12/17/2026");
    expect(formatDate("2026-12-17", "yyyy-MM-dd")).toBe("2026-12-17");
    expect(formatDate(null, "yyyy-MM-dd")).toBe("");
  });
  it("validates", () => { expect(isValidISODate("2026-02-30")).toBe(false); expect(isValidISODate("2026-02-28")).toBe(true); });
  it("week ranges honor week start", () => {
    expect(weekRange("2026-12-17", 1)).toEqual({ start: "2026-12-14", end: "2026-12-20" });
    expect(weekRange("2026-12-17", 0)).toEqual({ start: "2026-12-13", end: "2026-12-19" });
  });
  it("month grid starts on week start", () => {
    const g = monthGrid(2026, 11, 1);
    expect(g[0]![0]).toBe("2026-11-30");
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(monthGrid(2026, 11, 0)[0]![0]).toBe("2026-11-29");
  });
  it("relative time", () => {
    const n = new Date("2026-12-17T12:00:00Z");
    expect(relativeTime("2026-12-17T11:55:00Z", n)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-17T11:00:00Z", n)).toBe("1 hour ago");
    expect(relativeTime("2026-12-15T12:00:00Z", n)).toBe("2 days ago");
    expect(relativeTime("2026-12-17T11:59:50Z", n)).toBe("just now");
  });
  it("durations", () => { expect(formatDuration(90)).toBe("1h 30m"); expect(formatDuration(45)).toBe("45m"); });
});
