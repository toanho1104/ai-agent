import { afterEach, expect, it } from "vitest";
import { now, setNow } from "./clock";

afterEach(() => setNow(null));

it("returns the override, then the real time again", () => {
  setNow(new Date("2026-12-17T10:00:00Z"));
  expect(now().toISOString()).toBe("2026-12-17T10:00:00.000Z");
  setNow(null);
  expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
});
