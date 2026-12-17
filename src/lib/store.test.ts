// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { _resetStoreForTests, getSnapshot, loadData, mutate, STORAGE_KEY, takeLoadError } from "./store";

beforeEach(() => { localStorage.clear(); _resetStoreForTests(); });

it("seeds on first load and persists writes immediately", () => {
  const d = getSnapshot()!;
  expect(d.users.length).toBe(6);
  mutate((x) => ({ ...x, settings: { ...x.settings, theme: "dark" } }));
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.theme).toBe("dark");
});
it("falls back to seed on corrupt data", () => {
  localStorage.setItem(STORAGE_KEY, "{broken");
  expect(loadData().users.length).toBe(6);
  expect(takeLoadError()).toMatch(/corrupt/);
});
it("falls back on unknown version", () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 9 }));
  expect(loadData().version).toBe(1);
  expect(takeLoadError()).toBeTruthy();
});
