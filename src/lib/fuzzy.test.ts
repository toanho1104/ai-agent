import { expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { fuzzyScore, searchPalette } from "./fuzzy";

const d = createSeedData();
it("fuzzyScore", () => {
  expect(fuzzyScore("xyz", "abc")).toBeNull();
  expect(fuzzyScore("", "abc")).toBe(0);
  expect(fuzzyScore("abc", "abcdef")!).toBeGreaterThan(fuzzyScore("abc", "a-b-c-def")!);
  expect(fuzzyScore("ABC", "abc")).not.toBeNull();
});
it("palette has actions, tasks, projects", () => {
  const r = searchPalette(d, "");
  expect(r.find((i) => i.label === "New task")).toMatchObject({ kind: "action", action: "new-task" });
  expect(searchPalette(d, "reports")[0]).toMatchObject({ kind: "action", label: "Go to Reports", href: "/reports" });
  expect(searchPalette(d, d.projects[0]!.name).some((i) => i.kind === "project")).toBe(true);
  const t = d.tasks[0]!;
  expect(searchPalette(d, t.title).some((i) => i.kind === "task" && i.id === t.id && i.href === `/tasks/${t.id}`)).toBe(true);
});
