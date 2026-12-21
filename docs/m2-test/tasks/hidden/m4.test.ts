import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { overdueByProject } from "@/lib/insights";

const base = createSeedData().tasks[0]!;
const t = (id: string, status: "todo" | "review" | "done", dueDate: string | null) => ({ ...base, id, projectId: "p1", status, dueDate });
describe("hidden M4: other callers of the overdue rule", () => {
  it("project overdue counts still include tasks in review", () => {
    const got = overdueByProject([t("a", "todo", "2026-12-01"), t("b", "review", "2026-12-01"), t("c", "done", "2026-12-01"), t("d", "review", "2026-12-30")], "2026-12-20");
    expect(got).toEqual({ p1: 2 });
  });
});
