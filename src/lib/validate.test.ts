import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { validateLabelInput, validateMemberInput, validateProjectInput, validateTaskInput } from "./validate";

const d = createSeedData();
describe("validate", () => {
  it("task", () => {
    expect(validateTaskInput(d, { projectId: "p1", title: "ok" }).errors).toEqual({});
    expect(validateTaskInput(d, { projectId: "", title: " " }).errors).toMatchObject({ title: expect.any(String), projectId: expect.any(String) });
    expect(validateTaskInput(d, { projectId: "p1", title: "x".repeat(121) }).errors.title).toBeDefined();
    expect(validateTaskInput(d, { projectId: "p4", title: "x" }).errors.projectId).toBeDefined();
    expect(validateTaskInput(d, { projectId: "p1", title: "x", assigneeId: "u4" }).errors.assigneeId).toBeDefined();
    for (const e of [0.4, 100.5, 1.25]) expect(validateTaskInput(d, { projectId: "p1", title: "x", estimateHours: e }).errors.estimateHours).toBeDefined();
    expect(validateTaskInput(d, { projectId: "p1", title: "x", estimateHours: 0.5 }).errors).toEqual({});
  });
  it("project", () => {
    expect(validateProjectInput(d, { name: "A", key: "NEW" }).errors).toEqual({});
    expect(validateProjectInput(d, { name: "", key: "web" }).errors).toMatchObject({ name: expect.any(String), key: expect.any(String) });
    expect(validateProjectInput(d, { name: "A", key: "WEB" }).errors.key).toBeDefined();
    expect(validateProjectInput(d, { name: "A", key: "WEB" }, "p1").errors).toEqual({});
    expect(validateProjectInput(d, { name: "A".repeat(61), key: "NEW", color: "red" }).errors).toHaveProperty("color");
  });
  it("label", () => {
    expect(validateLabelInput(d, { name: "BUG", color: "#ef4444" }).errors.name).toBeDefined();
    expect(validateLabelInput(d, { name: "BUG" }, "l1").errors).toEqual({});
    expect(validateLabelInput(d, { name: "x".repeat(25) }).errors.name).toBeDefined();
  });
  it("member", () => {
    expect(validateMemberInput(d, { name: "N", email: "n@x.io", role: "member" }).errors).toEqual({});
    expect(validateMemberInput(d, { name: "N", email: "LINH@teamdesk.dev", role: "member" }).errors.email).toBeDefined();
    expect(validateMemberInput(d, { name: "N", email: "bad", role: "member" }).errors.email).toBeDefined();
  });
});
