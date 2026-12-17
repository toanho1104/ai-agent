import { describe, expect, it } from "vitest";
import { resolveShortcut, type KeyInfo, type ShortcutState } from "./shortcuts";

const idle: ShortcutState = { pendingG: false };
const key = (k: string, extra: Partial<KeyInfo> = {}): KeyInfo => ({ key: k, ...extra });

describe("resolveShortcut", () => {
  it("opens palette with meta+k and ctrl+k, even while typing", () => {
    expect(resolveShortcut(idle, key("k", { metaKey: true })).action).toBe("palette");
    expect(resolveShortcut(idle, key("k", { ctrlKey: true })).action).toBe("palette");
    expect(resolveShortcut(idle, key("K", { ctrlKey: true, target: { tagName: "INPUT" } })).action).toBe("palette");
  });
  it("? opens help, n opens new task", () => {
    expect(resolveShortcut(idle, key("?", { shiftKey: true })).action).toBe("help");
    expect(resolveShortcut(idle, key("n")).action).toBe("newTask");
  });
  it("g then d/p/t/c navigates", () => {
    const first = resolveShortcut(idle, key("g"));
    expect(first.action).toBeNull();
    expect(first.nextState.pendingG).toBe(true);
    const map: Record<string, string> = { d: "go:/", p: "go:/projects", t: "go:/tasks", c: "go:/calendar" };
    for (const [k, a] of Object.entries(map)) {
      const r = resolveShortcut(first.nextState, key(k));
      expect(r.action).toBe(a);
      expect(r.nextState.pendingG).toBe(false);
    }
  });
  it("g followed by an unknown key resets and does not act", () => {
    const r = resolveShortcut({ pendingG: true }, key("x"));
    expect(r.action).toBeNull();
    expect(r.nextState.pendingG).toBe(false);
  });
  it("ignores keys in inputs, textareas, selects and contenteditable", () => {
    for (const target of [{ tagName: "INPUT" }, { tagName: "textarea" }, { tagName: "SELECT" }, { tagName: "DIV", isContentEditable: true }]) {
      expect(resolveShortcut(idle, key("n", { target })).action).toBeNull();
      expect(resolveShortcut({ pendingG: true }, key("d", { target })).action).toBeNull();
    }
  });
  it("ignores plain keys when a modifier is held", () => {
    expect(resolveShortcut(idle, key("n", { metaKey: true })).action).toBeNull();
    expect(resolveShortcut(idle, key("n", { ctrlKey: true })).action).toBeNull();
    expect(resolveShortcut(idle, key("n", { altKey: true })).action).toBeNull();
    expect(resolveShortcut({ pendingG: true }, key("d", { ctrlKey: true })).action).toBeNull();
  });
  it("ignores unrelated keys and keeps state idle", () => {
    const r = resolveShortcut(idle, key("z"));
    expect(r).toEqual({ action: null, nextState: { pendingG: false } });
  });
});
