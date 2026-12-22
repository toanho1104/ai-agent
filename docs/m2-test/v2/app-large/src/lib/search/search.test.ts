import { describe, expect, it } from "vitest";
import { matchesAll, tokenize } from "./tokens";

describe("search", () => {
  it("tokenizes", () => {
    expect(tokenize(" Fix  fix NAV ")).toEqual(["fix", "nav"]);
    expect(matchesAll("Fix navbar overflow", ["fix", "nav"])).toBe(true);
  });
});
