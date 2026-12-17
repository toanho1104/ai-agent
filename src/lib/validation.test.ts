import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { removeMemberError, roleChangeError, validateLabelInput, validateMemberInput, validateProjectInput, validateTaskInput, validateTimeInput } from "./validation";

const d = createSeedData();

describe("validation", () => {
  it("validates tasks", () => {
    expect(validateTaskInput({ title: "", projectId: "", estimateHours: null })).toMatchObject({ title: expect.any(String), projectId: expect.any(String) });
    expect(validateTaskInput({ title: "x".repeat(121), projectId: "p", estimateHours: null }).title).toBeTruthy();
    expect(validateTaskInput({ title: "ok", projectId: "p", estimateHours: 0.25 }).estimateHours).toBeTruthy();
    expect(validateTaskInput({ title: "ok", projectId: "p", estimateHours: 101 }).estimateHours).toBeTruthy();
    expect(validateTaskInput({ title: "ok", projectId: "p", estimateHours: 1.3 }).estimateHours).toBeTruthy();
    expect(validateTaskInput({ title: "ok", projectId: "p", estimateHours: 1.5 })).toEqual({});
  });
  it("validates projects", () => {
    const base = { name: "N", key: "ABC", color: "#4f46e5" };
    expect(validateProjectInput(base, d.projects)).toEqual({});
    expect(validateProjectInput({ ...base, key: "WEB" }, d.projects).key).toContain("already");
    expect(validateProjectInput({ ...base, key: "WEB" }, d.projects, "p1").key).toBeUndefined();
    expect(validateProjectInput({ ...base, key: "a" }, d.projects).key).toBeTruthy();
    expect(validateProjectInput({ ...base, key: "ABCDEF" }, d.projects).key).toBeTruthy();
    expect(validateProjectInput({ ...base, name: "x".repeat(61) }, d.projects).name).toBeTruthy();
    expect(validateProjectInput({ ...base, color: "#000000" }, d.projects).color).toBeTruthy();
  });
  it("validates labels, members and time", () => {
    expect(validateLabelInput("BUG", d.labels)).toContain("exists");
    expect(validateLabelInput("bug", d.labels, "l1")).toBeNull();
    expect(validateLabelInput("x".repeat(25), d.labels)).toBeTruthy();
    expect(validateMemberInput({ name: "A", email: "bad" }, d.users).email).toBeTruthy();
    expect(validateMemberInput({ name: "A", email: "LINH@teamdesk.dev" }, d.users).email).toContain("already");
    expect(validateMemberInput({ name: "A", email: "a@b.co" }, d.users)).toEqual({});
    expect(validateTimeInput(0, "2026-12-17").minutes).toBeTruthy();
    expect(validateTimeInput(30, "2026-12-17")).toEqual({});
  });
  it("guards roles and removal", () => {
    expect(roleChangeError(d, "u1", "u1", "member")).toContain("at least one owner");
    expect(roleChangeError(d, "u3", "u4", "admin")).toBeTruthy();
    expect(roleChangeError(d, "u2", "u3", "owner")).toBeTruthy();
    expect(roleChangeError(d, "u1", "u3", "admin")).toBeNull();
    expect(removeMemberError(d, "u1", "u1")).toContain("yourself");
    expect(removeMemberError(d, "u1", "u3")).toBeNull();
    expect(removeMemberError(d, "u3", "u4")).toBeTruthy();
  });
});
