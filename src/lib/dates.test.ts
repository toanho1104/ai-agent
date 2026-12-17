import { describe, expect, it } from "vitest";
import { addMonths, advanceByRecurrence, endOfWeek, formatDate, formatElapsed, formatMinutes, relativeTime, startOfWeek } from "./dates";
import { toCsv } from "./csv";
import { fuzzyFilter, fuzzyScore } from "./fuzzy";

describe("dates", () => {
  it("clamps monthly recurrence to month end", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(advanceByRecurrence("2026-12-31", "daily")).toBe("2027-01-01");
    expect(advanceByRecurrence("2026-12-28", "weekly")).toBe("2027-01-04");
  });
  it("week boundaries", () => {
    expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14");
    expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
    expect(endOfWeek("2026-12-17", 1)).toBe("2026-12-20");
  });
  it("formats", () => {
    expect(formatDate("2026-12-05", "dd/MM/yyyy")).toBe("05/12/2026");
    expect(formatDate("2026-12-05", "MM/dd/yyyy")).toBe("12/05/2026");
    expect(formatDate(null, "yyyy-MM-dd")).toBe("");
    expect(formatMinutes(95)).toBe("1h 35m");
    expect(formatElapsed(3725000)).toBe("1:02:05");
    const now = new Date("2026-12-17T12:00:00Z");
    expect(relativeTime("2026-12-17T11:55:00Z", now)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-16T12:00:00Z", now)).toBe("1 day ago");
  });
});

describe("csv", () => {
  it("escapes commas, quotes and newlines", () => {
    expect(toCsv([["a,b", 'say "hi"', "x\ny", 3, null]])).toBe('"a,b","say ""hi""","x\ny",3,');
  });
});

describe("fuzzy", () => {
  it("matches subsequences and ranks substrings first", () => {
    expect(fuzzyScore("xyz", "abc")).toBeNull();
    expect(fuzzyScore("nvb", "Fix navbar")).not.toBeNull();
    expect(fuzzyFilter(["Fix navbar", "navigation"], "nav", (x) => x)[0]).toBe("navigation");
  });
});
