import { beforeEach, describe, expect, it, vi } from "vitest";

async function fresh() {
  vi.resetModules();
  return import("./store");
}
beforeEach(() => localStorage.clear());

describe("store", () => {
  it("seeds when empty, without error", async () => {
    const s = await fresh();
    expect(s.getData().projects.length).toBe(4);
    expect(localStorage.getItem("teamdesk:data")).toBeNull();
  });
  it("falls back to seed on corrupt JSON", async () => {
    localStorage.setItem("teamdesk:data", "{nope");
    const s = await fresh();
    expect(s.getData().version).toBe(1);
    expect(s.getLoadError()).toBe(true);
  });
  it("falls back on unknown version or wrong shape", async () => {
    localStorage.setItem("teamdesk:data", JSON.stringify({ version: 2 }));
    expect((await fresh()).getLoadError()).toBe(true);
    const bad = { ...(await fresh()).getData() } as Record<string, unknown>;
    delete bad.comments;
    localStorage.setItem("teamdesk:data", JSON.stringify(bad));
    expect((await fresh()).getLoadError()).toBe(true);
    localStorage.setItem("teamdesk:data", "null");
    expect((await fresh()).getLoadError()).toBe(true);
  });
  it("loads valid data, persists replace, notifies, resets", async () => {
    const s0 = await fresh();
    const d = { ...s0.getData(), tasks: [] };
    localStorage.setItem("teamdesk:data", JSON.stringify(d));
    const s = await fresh();
    expect(s.getData().tasks).toEqual([]);
    expect(s.getLoadError()).toBe(false);
    const cb = vi.fn();
    const off = s.subscribe(cb);
    s.resetToSeed();
    expect(cb).toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem("teamdesk:data")!).tasks.length).toBeGreaterThan(0);
    off();
  });
});

describe("store deep validation", () => {
  it("falls back to seed with loadError on malformed task items", async () => {
    const good = (await fresh()).getData();
    localStorage.setItem("teamdesk:data", JSON.stringify({ ...good, tasks: [{ id: "x" }] }));
    const s = await fresh();
    expect(s.getLoadError()).toBe(true);
    expect(s.getData().tasks.length).toBe(good.tasks.length);
  });
});
