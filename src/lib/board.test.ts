import { describe, expect, it } from "vitest";
import { columnTasks, dropIndex, resolveMoveIndex } from "./board";
import type { Task } from "./types";

const t = (id: string, order: number, status: Task["status"] = "todo") => ({ id, order, status }) as Task;
const all = [t("a", 0), t("b", 1), t("c", 2), t("d", 3), t("x", 0, "done")];

describe("board", () => {
  it("columnTasks filters and sorts", () => {
    expect(columnTasks([t("b", 1), t("a", 0), t("x", 0, "done")], "todo").map((x) => x.id)).toEqual(["a", "b"]);
  });
  it("dropIndex counts midpoints above the pointer", () => {
    expect(dropIndex([10, 30, 50], 5)).toBe(0);
    expect(dropIndex([10, 30, 50], 35)).toBe(2);
    expect(dropIndex([], 35)).toBe(0);
    expect(dropIndex([10, 30, 50], 99)).toBe(3);
  });
  it("resolveMoveIndex unfiltered is identity", () => {
    expect(resolveMoveIndex(all, all, "a", "todo", 2)).toBe(2);
    expect(resolveMoveIndex(all, all, "x", "todo", 4)).toBe(4);
  });
  it("resolveMoveIndex maps filtered index to the full column", () => {
    const visible = [all[0]!, all[2]!, all[3]!]; // b hidden; dragging d
    expect(resolveMoveIndex(all, visible, "d", "todo", 1)).toBe(2); // before c
    expect(resolveMoveIndex(all, visible, "d", "todo", 2)).toBe(3); // after c, end
    expect(resolveMoveIndex(all, visible, "d", "todo", 0)).toBe(0);
  });
  it("resolveMoveIndex into empty visible column appends", () => {
    expect(resolveMoveIndex(all, [], "x", "todo", 0)).toBe(4);
  });
});
