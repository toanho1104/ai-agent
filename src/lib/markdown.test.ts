import { expect, test } from "vitest";
import { isSafeUrl, parseMarkdown } from "./markdown";
test("basic syntax", () => {
  expect(parseMarkdown("**b** *i* `c` [x](https://a.io) a\nb")).toEqual([
    { t: "bold", c: [{ t: "text", v: "b" }] },
    { t: "text", v: " " },
    { t: "italic", c: [{ t: "text", v: "i" }] },
    { t: "text", v: " " },
    { t: "code", v: "c" },
    { t: "text", v: " " },
    { t: "link", href: "https://a.io", c: [{ t: "text", v: "x" }] },
    { t: "text", v: " a" },
    { t: "br" },
    { t: "text", v: "b" },
  ]);
});
test("unsafe links keep text, no link node", () => {
  const out = parseMarkdown("[x](javascript:alert(1))");
  expect(JSON.stringify(out)).not.toContain('"link"');
  expect(JSON.stringify(out)).toContain("x");
  expect(JSON.stringify(parseMarkdown("[x](data:text/html,hi)"))).not.toContain('"link"');
});
test("raw html is text", () => {
  expect(parseMarkdown("<script>alert(1)</script>")).toEqual([{ t: "text", v: "<script>alert(1)</script>" }]);
  expect(parseMarkdown('<img src=x onerror=alert(1)>')).toEqual([{ t: "text", v: "<img src=x onerror=alert(1)>" }]);
});
test("unclosed markers are plain", () => {
  expect(parseMarkdown("**unclosed")).toEqual([{ t: "text", v: "**unclosed" }]);
  expect(parseMarkdown("*a")).toEqual([{ t: "text", v: "*a" }]);
  expect(parseMarkdown("`a")).toEqual([{ t: "text", v: "`a" }]);
});
test("empty", () => {
  expect(parseMarkdown("")).toEqual([]);
});
test("mentions", () => {
  expect(parseMarkdown("hi @Linh Tran!", ["Linh Tran", "Linh"])).toEqual([
    { t: "text", v: "hi " },
    { t: "mention", name: "Linh Tran" },
    { t: "text", v: "!" },
  ]);
  expect(parseMarkdown("hi @Linh", [])).toEqual([{ t: "text", v: "hi @Linh" }]);
});
test("isSafeUrl", () => {
  expect(isSafeUrl("https://a.io")).toBe(true);
  expect(isSafeUrl("http://a.io")).toBe(true);
  expect(isSafeUrl("mailto:a@b.c")).toBe(true);
  expect(isSafeUrl("javascript:alert(1)")).toBe(false);
  expect(isSafeUrl(" JaVaScript:alert(1)")).toBe(false);
  expect(isSafeUrl("java\nscript:alert(1)")).toBe(false);
  expect(isSafeUrl("data:text/html,x")).toBe(false);
  expect(isSafeUrl("/relative")).toBe(false);
});
