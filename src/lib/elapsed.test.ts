import { expect, it } from "vitest";
import { formatElapsed } from "./elapsed";

it("formats mm:ss and h:mm:ss", () => {
  expect(formatElapsed(0)).toBe("00:00");
  expect(formatElapsed(65_000)).toBe("01:05");
  expect(formatElapsed(3_599_000)).toBe("59:59");
  expect(formatElapsed(3_661_000)).toBe("1:01:01");
  expect(formatElapsed(-5)).toBe("00:00");
});
