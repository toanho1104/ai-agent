import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { parseImport, validateLabelName, validateMember, validateProjectInput, validateTaskInput } from "./validate";

const d = createSeedData();
const base = { projectId: "p1", title: "Ok" };

describe("validateProjectInput", () => {
  const ok = { name: "New", key: "NEW", color: "#4f46e5", memberIds: ["u1"] };
  it("accepts valid", () => expect(validateProjectInput(d, ok)).toEqual({}));
  it.each(["w", "toolong", "web", "WE1"])("rejects key %s", (key) => {
    expect(validateProjectInput(d, { ...ok, key }).key).toBeTruthy();
  });
  it("rejects duplicate key but allows own key when editing", () => {
    expect(validateProjectInput(d, { ...ok, key: "WEB" }).key).toMatch(/taken|exists|unique/i);
    expect(validateProjectInput(d, { ...ok, key: "WEB" }, "p1").key).toBeUndefined();
  });
  it("name required and max 60", () => {
    expect(validateProjectInput(d, { ...ok, name: " " }).name).toBeTruthy();
    expect(validateProjectInput(d, { ...ok, name: "x".repeat(61) }).name).toBeTruthy();
    expect(validateProjectInput(d, { ...ok, name: "x".repeat(60) }).name).toBeUndefined();
  });
});

describe("validateTaskInput", () => {
  it("accepts valid", () => expect(validateTaskInput(d, { ...base, estimateHours: 0.5, assigneeId: "u1" })).toEqual({}));
  it("title", () => {
    expect(validateTaskInput(d, { ...base, title: "  " }).title).toBeTruthy();
    expect(validateTaskInput(d, { ...base, title: "x".repeat(121) }).title).toBeTruthy();
    expect(validateTaskInput(d, { ...base, title: "x".repeat(120) }).title).toBeUndefined();
  });
  it.each([0.2, 100.5, 0.75, 0, -1])("rejects estimate %s", (e) => {
    expect(validateTaskInput(d, { ...base, estimateHours: e }).estimateHours).toBeTruthy();
  });
  it.each([0.5, 1, 99.5, 100])("accepts estimate %s", (e) => {
    expect(validateTaskInput(d, { ...base, estimateHours: e }).estimateHours).toBeUndefined();
  });
  it("assignee must be a project member", () => {
    expect(validateTaskInput(d, { ...base, assigneeId: "u4" }).assigneeId).toBeTruthy();
  });
  it("project required/known", () => {
    expect(validateTaskInput(d, { ...base, projectId: "" }).projectId).toBeTruthy();
    expect(validateTaskInput(d, { ...base, projectId: "nope" }).projectId).toBeTruthy();
  });
  it("dueDate shape", () => {
    expect(validateTaskInput(d, { ...base, dueDate: "2026-02-30" }).dueDate).toBeTruthy();
    expect(validateTaskInput(d, { ...base, dueDate: "2026-02-28" }).dueDate).toBeUndefined();
  });
});

describe("validateLabelName", () => {
  it("rules", () => {
    expect(validateLabelName(d, "")).toBeTruthy();
    expect(validateLabelName(d, "x".repeat(25))).toBeTruthy();
    expect(validateLabelName(d, "BUG")).toBeTruthy();
    expect(validateLabelName(d, "BUG", "l1")).toBeNull();
    expect(validateLabelName(d, "new")).toBeNull();
  });
});

describe("validateMember", () => {
  const m = { name: "Eve", email: "eve@x.io", role: "member" as const };
  it("valid", () => expect(validateMember(d, m)).toEqual({}));
  it("duplicate email case-insensitive", () => {
    expect(validateMember(d, { ...m, email: "LINH@teamdesk.dev" }).email).toBeTruthy();
  });
  it("bad email and empty name", () => {
    expect(validateMember(d, { ...m, email: "nope" }).email).toBeTruthy();
    expect(validateMember(d, { ...m, name: "" }).name).toBeTruthy();
  });
});

describe("parseImport", () => {
  type Rec = Record<string, unknown>;
  type Rows = [Rec, ...Rec[]];
  /** A parsed export document, loosely typed so tests can corrupt individual fields. */
  type Doc = { settings: Rec; users: Rows; projects: Rows; tasks: Rows; labels: Rows; comments: Rows; activity: Rows; notifications: Rows; timers?: unknown } & Rec;
  const good = (): Doc => JSON.parse(JSON.stringify(createSeedData())) as Doc;
  const fail = (text: string) => {
    const r = parseImport(text);
    expect(r.ok).toBe(false);
    return r.ok ? [] : r.errors;
  };
  it("not JSON", () => expect(fail("{bad")[0]).toMatch(/json/i));
  it("wrong version", () => expect(fail(JSON.stringify({ ...good(), version: 2 }))[0]).toMatch(/version/i));
  it("missing tasks", () => {
    const { tasks: _omitted, ...g } = good();
    void _omitted;
    expect(fail(JSON.stringify(g)).join()).toMatch(/tasks/);
  });
  it("unknown project", () => {
    const g = good();
    g.tasks[0].projectId = "zzz";
    expect(fail(JSON.stringify(g)).join()).toMatch(/zzz/);
  });
  it("not an object", () => {
    fail("[]");
    fail("null");
  });
  it("valid seed export", () => {
    const r = parseImport(JSON.stringify(createSeedData()));
    expect(r.ok && r.counts).toEqual({ users: 6, projects: 4, tasks: 38 });
  });
  it("tolerates absent timers, keeps present ones", () => {
    const g = good();
    expect(parseImport(JSON.stringify(g)).ok).toBe(true);
    g.timers = [{ userId: "u1", taskId: "t1", startedAt: "2026-12-17T08:00:00.000Z" }];
    const r = parseImport(JSON.stringify(g));
    expect(r.ok && r.data.timers).toHaveLength(1);
  });
  describe("deep shape checks", () => {
    const bad = (mut: (g: Doc) => void, re: RegExp) => {
      const g = good();
      mut(g);
      const r = parseImport(JSON.stringify(g));
      expect(r.ok).toBe(false);
      expect(r.ok ? "" : r.errors.join("\n")).toMatch(re);
    };
    it("rejects unparseable timestamps with a readable message", () => {
      bad((g) => (g.tasks[0].createdAt = "yesterday"), /Task .* invalid createdAt/);
      bad((g) => (g.tasks[0].updatedAt = "nope"), /Task .* invalid updatedAt/);
      bad((g) => (g.tasks[0].completedAt = "soon"), /Task .* invalid completedAt/);
      bad((g) => (g.tasks[0].timeEntries = [{ id: "e", userId: "u1", startedAt: "x", minutes: 5 }]), /time entr/i);
      bad((g) => (g.comments[0].createdAt = "x"), /Comment .* date/);
      bad((g) => (g.activity[0].at = "x"), /Activity entry .* timestamp/);
      bad((g) => (g.notifications[0].at = "x"), /Notification .* timestamp/);
    });
    it("rejects notifications whose href is not an in-app path", () => {
      bad((g) => (g.notifications[0].href = "https://evil.example/x"), /Notification .* href/);
      bad((g) => (g.notifications[0].href = "//evil.example"), /Notification .* href/);
    });
    it("settings", () => {
      bad((g) => (g.settings.theme = "neon"), /theme/);
      bad((g) => (g.settings.dateFormat = "dd-MM"), /dateFormat/);
      bad((g) => (g.settings.weekStartsOn = 2), /weekStartsOn/);
      bad((g) => (g.settings.currentUserId = "ghost"), /current user/i);
    });
    it("project", () => {
      bad((g) => (g.projects[0].status = "weird"), /status/);
      bad((g) => (g.projects[0].color = 5), /color/);
    });
    it("task fields", () => {
      bad((g) => (g.tasks[0].order = "1"), /order/);
      bad((g) => delete g.tasks[0].createdAt, /createdAt/);
      bad((g) => (g.tasks[0].description = null), /description/);
      bad((g) => (g.tasks[0].status = "x"), /status/);
      bad((g) => (g.tasks[0].priority = "x"), /priority/);
      bad((g) => (g.tasks[0].recurrence = "yearly"), /recurrence/);
      bad((g) => delete g.tasks[0].recurrence, /recurrence/);
      bad((g) => (g.tasks[0].subtasks = [{ id: "s", title: 1, done: false }]), /subtask/i);
      bad((g) => (g.tasks[0].timeEntries = [{ id: "e", userId: "u1", startedAt: "x", minutes: "5" }]), /time entr/i);
    });
    it("duplicate ids", () => {
      bad((g) => g.users.push({ ...g.users[0] }), /duplicate/i);
      bad((g) => g.projects.push({ ...g.projects[0] }), /duplicate/i);
      bad((g) => g.tasks.push({ ...g.tasks[0] }), /duplicate/i);
      bad((g) => g.labels.push({ ...g.labels[0] }), /duplicate/i);
      bad((g) => g.comments.push({ ...g.comments[0] }), /duplicate/i);
    });
    it("activity and notifications", () => {
      bad((g) => (g.activity = {} as unknown as Rows), /activity/);
      bad((g) => (g.notifications = [{ id: "n", userId: "u1" }]), /notification/i);
      bad((g) => (g.activity = [{ id: "a", message: 3 }]), /activity/i);
    });
  });
});
