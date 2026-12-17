import { afterEach, describe, expect, it } from "vitest";
import { setNow } from "./clock";
import { addDays, addPeriod, formatDate, formatDuration, monthGrid, relativeTime, startOfWeek, todayISO, weekRange } from "./dates";

afterEach(() => setNow(null));

describe("dates", () => {
  it("todayISO uses the clock (local date)", () => {
    setNow(new Date(2026, 11, 17, 23, 30));
    expect(todayISO()).toBe("2026-12-17");
  });
  it("formatDate handles all formats and timestamps", () => {
    expect(formatDate("2026-12-05", "dd/MM/yyyy")).toBe("05/12/2026");
    expect(formatDate("2026-12-05", "MM/dd/yyyy")).toBe("12/05/2026");
    expect(formatDate("2026-12-05T23:00:00.000Z", "yyyy-MM-dd")).toMatch(/^2026-12-0[56]$/);
  });
  it("addDays crosses month/year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("addPeriod clamps months", () => {
    expect(addPeriod("2026-01-31", "monthly")).toBe("2026-02-28");
    expect(addPeriod("2028-01-31", "monthly")).toBe("2028-02-29");
    expect(addPeriod("2026-12-15", "monthly")).toBe("2027-01-15");
    expect(addPeriod("2026-12-17", "weekly")).toBe("2026-12-24");
    expect(addPeriod("2026-12-31", "daily")).toBe("2027-01-01");
  });
  it("week start and range", () => {
    expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14"); // Thursday
    expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
    expect(startOfWeek("2026-12-13", 1)).toBe("2026-12-07"); // Sunday
    expect(weekRange("2026-12-17", 1)).toEqual(["2026-12-14", "2026-12-20"]);
  });
  it("relativeTime", () => {
    const n = new Date("2026-12-17T12:00:00Z");
    expect(relativeTime("2026-12-17T11:59:40Z", n)).toBe("just now");
    expect(relativeTime("2026-12-17T11:59:10Z", n)).toBe("just now");
    expect(relativeTime("2026-12-17T11:59:00Z", n)).toBe("1 minute ago");
    expect(relativeTime("2026-12-17T11:55:00Z", n)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-17T11:59:00Z", n)).toBe("1 minute ago");
    expect(relativeTime("2026-12-17T10:00:00Z", n)).toBe("2 hours ago");
    expect(relativeTime("2026-12-15T12:00:00Z", n)).toBe("2 days ago");
    expect(relativeTime("2026-12-18T12:00:00Z", n)).toBe("in 1 day");
    expect(relativeTime("2026-10-17T12:00:00Z", n)).toBe("2 months ago");
  });
  it("monthGrid is 6x7 and starts on the week start", () => {
    const g = monthGrid(2026, 11, 1);
    expect(g).toHaveLength(42);
    expect(g[0]).toBe("2026-11-30"); // Mon before Tue Dec 1
    expect(g[41]).toBe("2027-01-10");
    expect(monthGrid(2026, 11, 0)[0]).toBe("2026-11-29");
  });
  it("formatDuration", () => {
    expect(formatDuration(90)).toBe("1h 30m");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(0)).toBe("0m");
  });
});
