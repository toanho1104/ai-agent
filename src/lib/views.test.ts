import { describe, expect, it } from "vitest";
import type { Task } from "./types";
import { bucketByDay, dropIndex, groupMyTasks, nextSort, splitVisible, stepIndex } from "./views";

const t = (id: string, due: string | null, over: Partial<Task> = {}): Task =>
  ({ id, number: Number(id.replace(/\D/g, "")) || 1, assigneeId: "u1", status: "todo", dueDate: due, ...over }) as Task;

describe("dropIndex", () => {
  it("counts midpoints above the pointer", () => {
    expect(dropIndex(5, [10, 30, 50])).toBe(0);
    expect(dropIndex(20, [10, 30, 50])).toBe(1);
    expect(dropIndex(100, [10, 30, 50])).toBe(3);
    expect(dropIndex(5, [])).toBe(0);
  });
});

describe("stepIndex", () => {
  it("stops at the edges", () => {
    expect(stepIndex(0, 3, -1)).toBeNull();
    expect(stepIndex(2, 3, 1)).toBeNull();
    expect(stepIndex(1, 3, -1)).toBe(0);
    expect(stepIndex(1, 3, 1)).toBe(2);
  });
});

describe("groupMyTasks", () => {
  // 2026-12-17 is a Thursday; week (Mon start) ends 2026-12-20, (Sun start) ends 2026-12-19.
  const tasks = [
    t("a1", "2026-12-10"), t("a2", "2026-12-17"), t("a3", "2026-12-18"), t("a4", "2026-12-20"),
    t("a5", "2026-12-21"), t("a6", null), t("a7", "2026-12-01", { status: "done" }), t("a8", "2026-12-17", { assigneeId: "u2" }),
  ];
  it("groups by due date with Mon week start", () => {
    const g = groupMyTasks(tasks, "u1", "2026-12-17", 1);
    expect(g.overdue.map((x) => x.id)).toEqual(["a1"]);
    expect(g.today.map((x) => x.id)).toEqual(["a2"]);
    expect(g.week.map((x) => x.id)).toEqual(["a3", "a4"]);
    expect(g.later.map((x) => x.id)).toEqual(["a5"]);
    expect(g.none.map((x) => x.id)).toEqual(["a6"]);
  });
  it("respects Sunday week start", () => {
    const g = groupMyTasks(tasks, "u1", "2026-12-17", 0);
    expect(g.week.map((x) => x.id)).toEqual(["a3"]);
    expect(g.later.map((x) => x.id)).toEqual(["a4", "a5"]);
  });
});

describe("bucketByDay / splitVisible / nextSort", () => {
  it("buckets only in-range tasks", () => {
    const m = bucketByDay([t("a1", "2026-12-01"), t("a2", "2026-12-01"), t("a3", "2027-05-01"), t("a4", null)], ["2026-12-01", "2026-12-02"]);
    expect(m.get("2026-12-01")).toHaveLength(2);
    expect(m.get("2026-12-02")).toHaveLength(0);
    expect(m.has("2027-05-01")).toBe(false);
  });
  it("splits after 3", () => {
    expect(splitVisible([1, 2, 3, 4, 5])).toEqual({ visible: [1, 2, 3], hidden: [4, 5] });
    expect(splitVisible([1, 2, 3]).hidden).toEqual([]);
  });
  it("toggles sort", () => {
    expect(nextSort({ key: "due", dir: "asc" }, "due")).toEqual({ key: "due", dir: "desc" });
    expect(nextSort({ key: "due", dir: "desc" }, "title")).toEqual({ key: "title", dir: "asc" });
  });
});

import { fullColumnIndex } from "./views";
describe("fullColumnIndex", () => {
  const full = ["a", "b", "c", "d"];
  it("maps visible index to full index", () => {
    expect(fullColumnIndex(["b", "d"], full, 0)).toBe(1);
    expect(fullColumnIndex(["b", "d"], full, 1)).toBe(3);
    expect(fullColumnIndex(["b", "d"], full, 2)).toBe(4);
    expect(fullColumnIndex([], full, 0)).toBe(4);
  });
});
