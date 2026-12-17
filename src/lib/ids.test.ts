import { expect, test } from "vitest";
import { newId } from "./ids";
import { setNow } from "./clock";
test("newId prefixed and unique", () => {
  const ids = new Set(Array.from({ length: 1000 }, () => newId("t")));
  expect(ids.size).toBe(1000);
  for (const id of ids) expect(id).toMatch(/^t_[a-z0-9]+$/);
});

test("newId takes its timestamp from the clock", () => {
  setNow(new Date("2026-12-17T10:00:00Z"));
  try {
    expect(newId("t")).toContain(new Date("2026-12-17T10:00:00Z").getTime().toString(36));
  } finally {
    setNow(null);
  }
});
