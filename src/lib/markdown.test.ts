import { describe, expect, it } from "vitest";
import { findMentions, isSafeUrl, parseMarkdown } from "./markdown";

const users = [{ id: "u1", name: "Linh Tran" }, { id: "u2", name: "Minh Nguyen" }];

describe("markdown", () => {
  it("parses bold, italic, code and line breaks", () => {
    expect(parseMarkdown("**b** and *i* and `c`\nnext")).toEqual([
      { type: "bold", text: "b" }, { type: "text", text: " and " }, { type: "italic", text: "i" }, { type: "text", text: " and " },
      { type: "code", text: "c" }, { type: "br" }, { type: "text", text: "next" },
    ]);
  });
  it("never emits html: tags stay text", () => {
    const t = parseMarkdown("<img src=x onerror=alert(1)>");
    expect(t).toEqual([{ type: "text", text: "<img src=x onerror=alert(1)>" }]);
  });
  it("renders safe links only", () => {
    expect(parseMarkdown("[a](https://x.com)")).toEqual([{ type: "link", text: "a", href: "https://x.com" }]);
    expect(parseMarkdown("[a](javascript:alert(1))").some((t) => t.type === "link")).toBe(false);
    expect(isSafeUrl("JavaScript:alert(1)")).toBe(false);
    expect(parseMarkdown("see https://x.com/a.")).toContainEqual({ type: "link", text: "https://x.com/a", href: "https://x.com/a" });
  });
  it("detects mentions by full or first name", () => {
    expect(findMentions("hi @Linh and @Minh Nguyen!", users)).toEqual(["u1", "u2"]);
    expect(findMentions("mail a@Linh.com or @Nobody", users)).toEqual([]);
    expect(parseMarkdown("@Linh ok", users)[0]).toEqual({ type: "mention", text: "@Linh", userId: "u1" });
  });
});
