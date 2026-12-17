import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { groupByDue, kpis, upcomingFor } from "./dashboard";
import type { Task } from "./types";

const t = (dueDate: string | null, status: Task["status"] = "todo") => ({ dueDate, status }) as Task;

describe("dashboard", () => {
  it("groups by due bucket (2026-12-17 is Thursday, week starts Monday)", () => {
    const g = groupByDue([t(null), t("2026-12-16"), t("2026-12-17"), t("2026-12-20"), t("2026-12-21"), t("2026-12-19")], "2026-12-17", 1);
    expect(g.overdue).toHaveLength(1);
    expect(g.today).toHaveLength(1);
    expect(g.week.map((x) => x.dueDate)).toEqual(["2026-12-19", "2026-12-20"]);
    expect(g.later).toHaveLength(1);
    expect(g.none).toHaveLength(1);
  });
  it("computes kpis and upcoming without throwing on seed", () => {
    const d = createSeedData();
    const k = kpis(d, "2026-12-17");
    expect(k.open).toBe(d.tasks.filter((x) => x.status !== "done").length);
    expect(k.overdue).toBeLessThanOrEqual(k.open);
    expect(upcomingFor(d, d.settings.currentUserId, "2026-12-17", 7).every((x) => x.status !== "done")).toBe(true);
  });
});
