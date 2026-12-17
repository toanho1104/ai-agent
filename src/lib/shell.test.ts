import { describe, expect, it } from "vitest";
import { formatElapsed, handleKey, nextTheme, resolveTheme } from "./shell";

describe("shell helpers", () => {
  it("formats elapsed time", () => {
    expect(formatElapsed(0)).toBe("0:00:00");
    expect(formatElapsed(3_725_000)).toBe("1:02:05");
    expect(formatElapsed(-5)).toBe("0:00:00");
  });
  it("handles g chords with timeout", () => {
    const a = handleKey("g", 1000, null);
    expect(a.pendingAt).toBe(1000);
    expect(handleKey("p", 1500, a.pendingAt).action).toEqual({ type: "go", href: "/projects" });
    expect(handleKey("p", 2500, a.pendingAt).action).toBeNull();
    expect(handleKey("n", 0, null).action).toEqual({ type: "new-task" });
    expect(handleKey("?", 0, null).action).toEqual({ type: "help" });
  });
  it("resolves and cycles theme", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(nextTheme("system")).toBe("light");
  });
});
