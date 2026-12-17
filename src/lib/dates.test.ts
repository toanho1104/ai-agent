import { expect, test } from "vitest";
import { addDays, addMonthsClamped, diffDays, endOfWeek, formatDate, isOverdue, monthGrid, parseISODate, relativeTime, startOfWeek, toISODate, weekdayLabels } from "./dates";

test("toISODate/parseISODate round trip local", () => {
  expect(toISODate(parseISODate("2026-03-08"))).toBe("2026-03-08");
  expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});
test("addDays", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
});
test("addMonthsClamped", () => {
  expect(addMonthsClamped("2026-01-31", 1)).toBe("2026-02-28");
  expect(addMonthsClamped("2028-01-31", 1)).toBe("2028-02-29");
  expect(addMonthsClamped("2026-12-15", 1)).toBe("2027-01-15");
  expect(addMonthsClamped("2026-01-15", -2)).toBe("2025-11-15");
});
test("diffDays", () => {
  expect(diffDays("2026-12-17", "2026-12-10")).toBe(7);
  expect(diffDays("2026-12-10", "2026-12-17")).toBe(-7);
  expect(diffDays("2026-03-30", "2026-03-28")).toBe(2);
});
test("week boundaries", () => {
  expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14");
  expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
  expect(startOfWeek("2026-12-13", 1)).toBe("2026-12-07");
  expect(endOfWeek("2026-12-17", 1)).toBe("2026-12-20");
  expect(endOfWeek("2026-12-17", 0)).toBe("2026-12-19");
});
test("formatDate", () => {
  expect(formatDate("2026-12-05", "dd/MM/yyyy")).toBe("05/12/2026");
  expect(formatDate("2026-12-05", "MM/dd/yyyy")).toBe("12/05/2026");
  expect(formatDate("2026-12-05", "yyyy-MM-dd")).toBe("2026-12-05");
});
test("relativeTime", () => {
  const n = new Date("2026-12-17T12:00:00.000Z");
  const ago = (ms: number) => new Date(n.getTime() - ms).toISOString();
  expect(relativeTime(ago(30_000), n)).toBe("just now");
  expect(relativeTime(ago(60_000), n)).toBe("1 minute ago");
  expect(relativeTime(ago(5 * 60_000), n)).toBe("5 minutes ago");
  expect(relativeTime(ago(3600_000), n)).toBe("1 hour ago");
  expect(relativeTime(ago(2 * 3600_000), n)).toBe("2 hours ago");
  expect(relativeTime(ago(3 * 86400_000), n)).toBe("3 days ago");
  expect(relativeTime(ago(14 * 86400_000), n)).toBe("2 weeks ago");
  expect(relativeTime(ago(65 * 86400_000), n)).toBe("2 months ago");
  expect(relativeTime(ago(-5000), n)).toBe("just now");
});
test("monthGrid", () => {
  const g = monthGrid(2026, 11, 1);
  expect(g).toHaveLength(42);
  expect(g[0]).toBe("2026-11-30");
  expect(g[41]).toBe("2027-01-10");
  expect(monthGrid(2026, 1, 0)).toHaveLength(42);
  expect(monthGrid(2026, 1, 0)[0]).toBe("2026-02-01");
});
test("weekdayLabels", () => {
  expect(weekdayLabels(1)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  expect(weekdayLabels(0)[0]).toBe("Sun");
});
test("isOverdue", () => {
  expect(isOverdue("2026-12-16", "2026-12-17", "todo")).toBe(true);
  expect(isOverdue("2026-12-17", "2026-12-17", "todo")).toBe(false);
  expect(isOverdue("2026-12-16", "2026-12-17", "done")).toBe(false);
  expect(isOverdue(null, "2026-12-17", "todo")).toBe(false);
});
