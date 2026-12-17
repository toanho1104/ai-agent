import { describe, expect, it } from "vitest";
import { nextDueDate, buildRecurringCopy } from "./recurrence";
import { addMonths, startOfWeek, formatDate, relativeTime } from "./dates";
import { createSeedData } from "@/data/seed";

describe("recurrence", () => {
  it("advances daily/weekly/monthly", () => {
    expect(nextDueDate("2026-12-17", "daily")).toBe("2026-12-18");
    expect(nextDueDate("2026-12-28", "weekly")).toBe("2027-01-04");
    expect(nextDueDate("2026-12-17", "monthly")).toBe("2027-01-17");
  });
  it("clamps monthly to last day", () => {
    expect(nextDueDate("2027-01-31", "monthly")).toBe("2027-02-28");
    expect(nextDueDate("2028-01-31", "monthly")).toBe("2028-02-29");
    expect(addMonths("2026-12-31", 2)).toBe("2027-02-28");
  });
  it("copy resets state and uses today without due date", () => {
    const t = { ...createSeedData().tasks.find((x) => x.subtasks.length)!, recurrence: "weekly" as const, dueDate: null };
    const c = buildRecurringCopy(t, "2026-12-17", "2026-12-17T10:00:00.000Z");
    expect(c.dueDate).toBe("2026-12-24");
    expect(c.status).toBe("todo");
    expect(c.subtasks.every((s) => !s.done)).toBe(true);
    expect(c.timeEntries).toEqual([]);
  });
});

describe("dates", () => {
  it("week start", () => {
    expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14");
    expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
  });
  it("formats", () => {
    expect(formatDate("2026-12-17", "dd/MM/yyyy")).toBe("17/12/2026");
    expect(formatDate("2026-12-17", "MM/dd/yyyy")).toBe("12/17/2026");
  });
  it("relative", () => {
    const n = new Date("2026-12-17T12:00:00Z");
    expect(relativeTime("2026-12-17T11:55:00Z", n)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-17T11:59:50Z", n)).toBe("just now");
  });
});
