import { beforeEach, describe, expect, it } from "vitest";
import { STORAGE_KEY, consumeCorruptFlag, getState, resetStoreForTests, setState } from "./store";

describe("store", () => {
  beforeEach(() => {
    localStorage.clear();
    resetStoreForTests();
  });
  it("seeds on first load and persists", () => {
    expect(getState()!.projects.length).toBeGreaterThan(0);
    expect(localStorage.getItem(STORAGE_KEY)).toBeTruthy();
    expect(consumeCorruptFlag()).toBe(false);
  });
  it("falls back to seed on corrupt data", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    resetStoreForTests();
    expect(getState()!.users.length).toBe(6);
    expect(consumeCorruptFlag()).toBe(true);
    expect(consumeCorruptFlag()).toBe(false);
  });
  it("falls back on unknown version", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 9 }));
    resetStoreForTests();
    expect(getState()!.version).toBe(1);
    expect(consumeCorruptFlag()).toBe(true);
  });
  it("writes persist immediately", () => {
    const d = getState()!;
    setState({ ...d, settings: { ...d.settings, theme: "dark" } });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.theme).toBe("dark");
  });
});
