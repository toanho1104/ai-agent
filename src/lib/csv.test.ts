import { describe, expect, it } from "vitest";
import { csvCell, toCSV } from "./csv";

describe("csv", () => {
  it("escapes commas, quotes and newlines", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell(null)).toBe("");
    expect(csvCell(3)).toBe("3");
  });
  it("joins rows", () => {
    expect(toCSV([["a", "b,c"], [1, 2]])).toBe('a,"b,c"\r\n1,2');
  });
});
