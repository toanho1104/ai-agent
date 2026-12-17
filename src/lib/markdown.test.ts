import { describe, expect, it } from "vitest";
import { findMentions, isSafeUrl, parseInline } from "./markdown";

describe("markdown", () => {
  it("parses bold, italic, code", () => {
    expect(parseInline("**b** *i* `c`")).toEqual([{ t: "bold", c: [{ t: "text", v: "b" }] }, { t: "text", v: " " }, { t: "italic", c: [{ t: "text", v: "i" }] }, { t: "text", v: " " }, { t: "code", v: "c" }]);
  });
  it("keeps html as inert text", () => {
    const out = parseInline("<img src=x onerror=alert(1)>");
    expect(out).toEqual([{ t: "text", v: "<img src=x onerror=alert(1)>" }]);
  });
  it("rejects javascript links", () => {
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeUrl(" JavaScript:alert(1)")).toBe(false);
    expect(isSafeUrl("data:text/html,x")).toBe(false);
    expect(isSafeUrl("https://a.com")).toBe(true);
    expect(isSafeUrl("//evil.com")).toBe(false);
    expect(parseInline("[x](javascript:alert(1))").some((t) => t.t === "link")).toBe(false);
    expect(parseInline("[x](https://a.com)")[0]).toMatchObject({ t: "link", href: "https://a.com" });
  });
  it("line breaks", () => { expect(parseInline("a\nb").map((t) => t.t)).toEqual(["text", "br", "text"]); });
  it("mentions", () => {
    const users = [{ id: "u1", name: "Linh Tran" }, { id: "u2", name: "Minh Nguyen" }];
    expect(findMentions("hi @Linh can you", users).map((u) => u.id)).toEqual(["u1"]);
    expect(findMentions("@Minh Nguyen and @linh", users).map((u) => u.id)).toEqual(["u1", "u2"]);
    expect(findMentions("mail a@Linh.com or @Nobody", users)).toEqual([]);
    expect(parseInline("@Linh", ["Linh Tran"])).toEqual([{ t: "mention", v: "@Linh" }]);
  });
});
