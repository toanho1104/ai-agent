import { expect, test } from "vitest";
import { escapeCsvField, toCsv } from "./csv";
test("escape", () => {
  expect(escapeCsvField("plain")).toBe("plain");
  expect(escapeCsvField(3)).toBe("3");
  expect(escapeCsvField("a,b")).toBe('"a,b"');
  expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
  expect(escapeCsvField("l1\nl2")).toBe('"l1\nl2"');
  expect(escapeCsvField("=1+1")).toBe("=1+1");
});
test("toCsv", () => {
  expect(toCsv([["a,b", 'say "hi"', "l1\nl2", 3]])).toBe('"a,b","say ""hi""","l1\nl2",3');
  expect(toCsv([["a", "b"], [1, 2]])).toBe("a,b\r\n1,2");
  expect(toCsv([])).toBe("");
});
