import { describe, expect, it } from "vitest";
import { addMonths, monthGrid, tasksByDueDate, weekdayLabels } from "./calendar";
import type { Task } from "./types";

describe("calendar", () => {
  it("builds full weeks, Sunday start", () => {
    const g = monthGrid({ year: 2026, month: 11 }, 0); // Dec 2026 starts Tuesday
    expect(g.length % 7).toBe(0);
    expect(g[0]).toEqual({ date: "2026-11-29", inMonth: false });
    expect(g.filter((d) => d.inMonth)).toHaveLength(31);
  });
  it("Monday start", () => {
    const g = monthGrid({ year: 2026, month: 11 }, 1);
    expect(g[0].date).toBe("2026-11-30");
    expect(weekdayLabels(1)[0]).toBe("Mon");
  });
  it("handles leap February and exact 4-week month", () => {
    expect(monthGrid({ year: 2026, month: 1 }, 0)).toHaveLength(28);
    expect(monthGrid({ year: 2028, month: 1 }, 0).filter((d) => d.inMonth)).toHaveLength(29);
  });
  it("adds months across years", () => {
    expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
  });
  it("groups by due date, skipping undated", () => {
    const t = (id: string, dueDate: string | null) => ({ id, dueDate }) as Task;
    const m = tasksByDueDate([t("a", "2026-12-01"), t("b", null), t("c", "2026-12-01")]);
    expect(m.get("2026-12-01")?.map((x) => x.id)).toEqual(["a", "c"]);
    expect(m.size).toBe(1);
  });
});
