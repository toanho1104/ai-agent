import { expect, it } from "vitest";
import { parseMarkdown, type MdNode } from "./markdown";

const flat = (n: MdNode[]): MdNode[] => n.flatMap((x) => [x, ...("children" in x && x.children ? flat(x.children) : [])]);

it("parses bold, italic, code, br", () => {
  const n = parseMarkdown("**b** *i* `c`\nx", []);
  expect(n.map((x) => x.type)).toEqual(["bold", "text", "italic", "text", "code", "br", "text"]);
});
it("html stays text", () => {
  const n = parseMarkdown("<script>alert(1)</script>", []);
  expect(n).toEqual([{ type: "text", text: "<script>alert(1)</script>" }]);
});
it("only safe links", () => {
  expect(flat(parseMarkdown("[a](https://x.io) [b](mailto:a@b.c) [c](http://x.io)", [])).filter((x) => x.type === "link")).toHaveLength(3);
  const bad = parseMarkdown("[x](javascript:alert(1)) [y](JaVaScRiPt:1) [z](data:text/html,1)", []);
  expect(bad.some((x) => x.type === "link")).toBe(false);
  expect(bad.map((x) => ("text" in x ? x.text : "")).join("")).toContain("x");
});
it("mentions: case-insensitive, longest first", () => {
  const n = parseMarkdown("hi @ana maria and @Ana.", ["Ana", "Ana Maria"]);
  expect(n.filter((x) => x.type === "mention")).toEqual([{ type: "mention", name: "Ana Maria" }, { type: "mention", name: "Ana" }]);
});

it("mention requires start or non-word char before @", () => {
  const n = parseMarkdown("x@an.com and @an", ["an"]);
  expect(n.filter((x) => x.type === "mention")).toEqual([{ type: "mention", name: "an" }]);
});
