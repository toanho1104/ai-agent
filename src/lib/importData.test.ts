import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { summarizeData, validateAppData } from "./importData";
import { loadData, STORAGE_KEY } from "./storage";

describe("import validation", () => {
  it("accepts valid data", () => {
    const r = validateAppData(JSON.stringify(createSeedData()));
    expect(r.ok).toBe(true);
    if (r.ok) expect(summarizeData(r.data)).toEqual({ users: 6, projects: 4, tasks: 38 });
  });
  it("rejects bad json, wrong version and bad shapes", () => {
    expect(validateAppData("{nope")).toMatchObject({ ok: false });
    expect(validateAppData("[]")).toMatchObject({ ok: false });
    expect(validateAppData({ ...createSeedData(), version: 2 })).toMatchObject({ ok: false });
    const bad = createSeedData();
    (bad as unknown as { tasks: unknown }).tasks = [{ id: "x", projectId: "p1", title: "t", number: 1, status: "weird" }];
    const r = validateAppData(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toContain("tasks[0]");
    expect(validateAppData({ ...createSeedData(), settings: { ...createSeedData().settings, currentUserId: "ghost" } })).toMatchObject({ ok: false });
  });
  it("falls back to seed with an error on corrupt storage", () => {
    const mk = (v: string | null) => ({ getItem: (k: string) => (k === STORAGE_KEY ? v : null) });
    expect(loadData(mk(null)).error).toBeNull();
    expect(loadData(mk("garbage")).error).toBeTruthy();
    expect(loadData(mk(JSON.stringify({ version: 9 }))).data.version).toBe(1);
    expect(loadData(mk(JSON.stringify(createSeedData()))).error).toBeNull();
  });
});
