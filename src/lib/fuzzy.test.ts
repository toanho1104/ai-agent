import { expect, test } from "vitest";
import { fuzzyFilter, fuzzyScore } from "./fuzzy";
test("fuzzyScore", () => {
  expect(fuzzyScore("hrsc", "Hero section copy")).not.toBeNull();
  expect(fuzzyScore("zzz", "Hero")).toBeNull();
  expect(fuzzyScore("HERO", "hero")).not.toBeNull();
  expect(fuzzyScore("", "x")).toBe(0);
  expect(fuzzyScore("her", "Hero section")!).toBeGreaterThan(fuzzyScore("her", "Fix the other rows")!);
  expect(fuzzyScore("abc", "ab")).toBeNull();
});
test("fuzzyFilter", () => {
  const items = ["Fix other rows", "Hero section", "unrelated"];
  expect(fuzzyFilter(items, "", (s) => s)).toEqual(items);
  expect(fuzzyFilter(items, "her", (s) => s)).toEqual(["Hero section", "Fix other rows"]);
  expect(fuzzyFilter(items, "qqq", (s) => s)).toEqual([]);
});
