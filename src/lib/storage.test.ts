import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { STORAGE_KEY, loadData, saveData } from "./storage";

const store = (v: string | null) => ({ getItem: (k: string) => (k === STORAGE_KEY ? v : null) });

describe("storage", () => {
  it("key", () => expect(STORAGE_KEY).toBe("teamdesk:data"));
  it("missing -> seed, not recovered", () => {
    const r = loadData(store(null));
    expect(r.recovered).toBe(false);
    expect(r.data).toEqual(createSeedData());
  });
  it.each(["{bad", JSON.stringify({ version: 2 }), "[]", "null", JSON.stringify({ version: 1, tasks: "x" })])("bad %s -> seed, recovered", (raw) => {
    const r = loadData(store(raw));
    expect(r.recovered).toBe(true);
    expect(r.data).toEqual(createSeedData());
  });
  it("getItem throwing -> recovered", () => {
    expect(loadData({ getItem: () => { throw new Error("denied"); } }).recovered).toBe(true);
  });
  it("round trip", () => {
    const data = createSeedData();
    data.settings.theme = "dark";
    let saved = "";
    saveData({ setItem: (_k, v) => { saved = v; } }, data);
    const r = loadData(store(saved));
    expect(r.recovered).toBe(false);
    expect(r.data).toEqual(data);
  });
  it("saveData swallows quota errors", () => {
    expect(() => saveData({ setItem: () => { throw new Error("quota"); } }, createSeedData())).not.toThrow();
  });
});
