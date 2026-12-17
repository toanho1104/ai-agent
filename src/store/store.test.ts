import { beforeEach, describe, expect, it } from "vitest";
import { STORAGE_KEY } from "@/lib/storage";
import { consumeRecoveredFlag, dispatch, getData, replaceData, resetStoreForTests } from "./store";

beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
});

describe("store", () => {
  it("loads seed data lazily when storage is empty", () => {
    const d = getData();
    expect(d).not.toBeNull();
    expect(d!.users.length).toBeGreaterThan(0);
    expect(consumeRecoveredFlag()).toBe(false);
  });

  it("persists immediately on dispatch and notifies subscribers", async () => {
    const { subscribe } = await import("./store");
    let calls = 0;
    const off = subscribe(() => calls++);
    const before = getData()!;
    dispatch((d) => ({ ...d, settings: { ...d.settings, theme: "dark" } }));
    off();
    expect(calls).toBe(1);
    expect(getData()).not.toBe(before);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.theme).toBe("dark");
  });

  it("replaceData persists", () => {
    const d = getData()!;
    replaceData({ ...d, settings: { ...d.settings, theme: "light" } });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.theme).toBe("light");
  });

  it("recovers from corrupt storage with seed data and a one-shot recovered flag", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const d = getData();
    expect(d).not.toBeNull();
    expect(consumeRecoveredFlag()).toBe(true);
    expect(consumeRecoveredFlag()).toBe(false);
  });

  it("persists the seed right after recovery so corrupt data and the toast do not return", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    getData();
    expect(consumeRecoveredFlag()).toBe(true);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).version).toBe(1);
    resetStoreForTests();
    getData();
    expect(consumeRecoveredFlag()).toBe(false);
  });

  it("recovers from an unknown version", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99 }));
    expect(getData()).not.toBeNull();
    expect(consumeRecoveredFlag()).toBe(true);
  });
});
