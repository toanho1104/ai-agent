import { describe, expect, it } from "vitest";
import { quarterLabel, quarterStart } from "./quarters";
import { daysBetween, daysUntil, eachDay } from "./ranges";
import { dueInLabel } from "./relative";
import { addWorkdays, isWeekend, workdaysBetween } from "./workdays";

describe("dates", () => {
  it("counts days", () => {
    expect(daysBetween("2026-12-17", "2026-12-20")).toBe(3);
    expect(daysUntil("2026-12-10", "2026-12-17")).toBe(-7);
    expect(eachDay("2026-12-30", "2027-01-02")).toHaveLength(4);
  });
  it("labels due dates", () => {
    expect(dueInLabel("2026-12-17", "2026-12-17")).toBe("today");
    expect(dueInLabel("2026-12-20", "2026-12-17")).toBe("in 3 days");
    expect(dueInLabel("2026-12-14", "2026-12-17")).toBe("3 days ago");
  });
  it("knows working days", () => {
    expect(isWeekend("2026-12-19")).toBe(true);
    expect(workdaysBetween("2026-12-14", "2026-12-18")).toBe(5);
    expect(addWorkdays("2026-12-18", 1)).toBe("2026-12-21");
  });
  it("knows quarters", () => {
    expect(quarterLabel("2026-12-17")).toBe("Q4 2026");
    expect(quarterStart("2026-08-09")).toBe("2026-07-01");
  });
});
