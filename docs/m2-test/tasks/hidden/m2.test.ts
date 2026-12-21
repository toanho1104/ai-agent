import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { exportRows } from "@/lib/export";
import { digestLines } from "@/lib/insights";

const data = createSeedData(); const base = data.tasks[0]!;
const a = { ...base, id: "x1", status: "todo" as const, dueDate: null };
const b = { ...base, id: "x2", status: "todo" as const, dueDate: "2026-12-24" };
describe("hidden M2: callers of the due-date formatter", () => {
  it("export keeps an empty cell for no due date", () => {
    const rows = exportRows({ ...data, tasks: [a, b] });
    expect(rows[0]![3]).toBe("");
    expect(rows[1]![3]).not.toBe("");
  });
  it("digest still counts tasks without a due date", () => {
    expect(digestLines([a, b], "2026-12-20")[0]).toContain("1 without a due date");
  });
});
