import { expect, it } from "vitest";
import { toCsv } from "./csv";

it("escapes commas, quotes, newlines", () => {
  expect(toCsv([["a", 1], ['x,"y"', "l1\nl2"]])).toBe('a,1\r\n"x,""y""","l1\nl2"');
});
