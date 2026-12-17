import { describe, expect, it } from "vitest";
import { groupByDay, monthTitle, shiftMonth, weekdayHeader } from "./calendar";
import type { Task } from "./types";

describe("calendar", () => {
  it("shifts months across years", () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month0: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month0: 11 });
    expect(shiftMonth(2026, 5, 0)).toEqual({ year: 2026, month0: 5 });
  });
  it("titles and header rotate", () => {
    expect(monthTitle(2026, 11)).toBe("December 2026");
    expect(weekdayHeader(1)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(weekdayHeader(0)[0]).toBe("Sun");
  });
  it("groups by due date, skipping undated", () => {
    const g = groupByDay([{ id: "a", dueDate: "2026-12-01" }, { id: "b", dueDate: "2026-12-01" }, { id: "c", dueDate: null }] as Task[]);
    expect(Object.keys(g)).toEqual(["2026-12-01"]);
    expect(g["2026-12-01"]).toHaveLength(2);
  });
});
