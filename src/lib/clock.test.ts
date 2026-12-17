import { afterEach, expect, test } from "vitest";
import { now, today, setNow } from "./clock";
afterEach(() => setNow(null));
test("setNow overrides and resets", () => {
  setNow(new Date(2026, 11, 17, 23, 30));
  expect(now().getHours()).toBe(23);
  expect(today()).toBe("2026-12-17");
  setNow(null);
  expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
});
