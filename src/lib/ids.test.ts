import { expect, test } from "vitest";
import { newId } from "./ids";
test("newId prefixed and unique", () => {
  const ids = new Set(Array.from({ length: 1000 }, () => newId("t")));
  expect(ids.size).toBe(1000);
  for (const id of ids) expect(id).toMatch(/^t_[a-z0-9]+$/);
});
