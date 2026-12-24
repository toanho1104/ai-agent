import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { taskRefsIn } from "@/lib/comments/mentions";
import { searchTasks } from "@/lib/search/rank";
import { taskCode } from "@/lib/tasks";

const data = createSeedData();
const t3 = data.tasks.find((t) => t.id === "t3")!;

describe("new", () => {
  it("task codes use a hash", () => {
    expect(taskCode(t3, data.projects.find((p) => p.id === t3.projectId))).toBe("WEB#3");
  });
});
describe("keep", () => {
  it("searching for a code as it is now shown still returns exactly that task", () => {
    expect(searchTasks(data, "WEB#3", "2026-12-17").map((t) => t.id)).toEqual(["t3"]);
    expect(searchTasks(data, "mob#4", "2026-12-17").map((t) => t.id)).toEqual(["t16"]);
  });
  it("task codes written in comments are still recognised", () => {
    expect(taskRefsIn("see WEB#12 and MOB#4, thanks")).toEqual(["WEB#12", "MOB#4"]);
  });
});
