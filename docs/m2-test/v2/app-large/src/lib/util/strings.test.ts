import { describe, expect, it } from "vitest";
import { capitalize, kebab, stripMarkdown, wordCount } from "./strings";

describe("strings", () => {
  it("transforms text", () => {
    expect(capitalize("hello")).toBe("Hello");
    expect(kebab("Hello World!")).toBe("hello-world");
    expect(stripMarkdown("**bold** and `code`")).toBe("bold and code");
    expect(wordCount(" a b  c ")).toBe(3);
  });
});
