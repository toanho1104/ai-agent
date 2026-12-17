import { expect, it } from "vitest";
import { csvCell, toCSV } from "./csv";
it("escapes cells", () => {
  expect(csvCell("plain")).toBe("plain");
  expect(csvCell("a,b")).toBe('"a,b"');
  expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
  expect(csvCell(null)).toBe("");
  expect(csvCell(0)).toBe("0");
});
it("joins rows", () => { expect(toCSV([["a", "b,c"], [1, 2]])).toBe('a,"b,c"\r\n1,2'); });
