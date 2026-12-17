import { describe, expect, it } from "vitest";
import { findMentions, parseInline, parseMarkdown } from "./markdown";
import { createSeedData } from "@/data/seed";

const users = createSeedData().users;

describe("markdown", () => {
  it("parses bold, italic, code", () => {
    expect(parseInline("a **b** *c* `d`")).toEqual([
      { type: "text", text: "a " },
      { type: "bold", children: [{ type: "text", text: "b" }] },
      { type: "text", text: " " },
      { type: "italic", children: [{ type: "text", text: "c" }] },
      { type: "text", text: " " },
      { type: "code", text: "d" },
    ]);
  });
  it("keeps raw html as text", () => {
    expect(parseInline("<script>alert(1)</script>")).toEqual([{ type: "text", text: "<script>alert(1)</script>" }]);
  });
  it("only renders safe links", () => {
    expect(parseInline("[x](https://a.com)")).toEqual([{ type: "link", href: "https://a.com", text: "x" }]);
    expect(parseInline("[x](javascript:alert(1))").some((n) => n.type === "link")).toBe(false);
  });
  it("detects mentions", () => {
    expect(findMentions("hi @Linh and @minh nguyen, @nobody", users).sort()).toEqual(["u1", "u2"]);
    expect(parseInline("hey @Linh!", users).some((n) => n.type === "mention" && n.userId === "u1")).toBe(true);
  });
  it("splits lines", () => {
    expect(parseMarkdown("a\nb")).toHaveLength(2);
  });
});
