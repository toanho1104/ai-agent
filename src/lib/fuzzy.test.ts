import { describe, expect, it } from "vitest";
import { fuzzyFilter, fuzzyScore } from "./fuzzy";

describe("fuzzy", () => {
  it("matches subsequences and ranks prefixes first", () => {
    expect(fuzzyScore("xyz", "abc")).toBe(-1);
    expect(fuzzyScore("hsc", "Hero section copy")).toBeGreaterThan(0);
    expect(fuzzyFilter(["Fix navbar", "Navbar", "Other"], "nav", (x) => x)).toEqual(["Navbar", "Fix navbar"]);
    expect(fuzzyFilter(["a"], "", (x) => x)).toEqual(["a"]);
  });
});
