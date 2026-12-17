import { expect, it } from "vitest";
import { fuzzyFilter, fuzzyScore } from "./search";
it("fuzzy matching", () => {
  expect(fuzzyScore("xyz", "hello")).toBeNull();
  expect(fuzzyScore("hl", "hello")).not.toBeNull();
  expect(fuzzyScore("web-3", "WEB-3 Fix navbar")).not.toBeNull();
  expect(fuzzyFilter(["Go to Reports", "New task", "Go to Team"], "rep", (x) => x)[0]).toBe("Go to Reports");
  expect(fuzzyFilter(["b", "a"], "", (x) => x)).toHaveLength(2);
});
