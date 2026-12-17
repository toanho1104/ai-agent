import { expect, test } from "vitest";
import type { User } from "./types";
import { extractMentions } from "./mentions";
const u = (id: string, name: string): User => ({ id, name, email: id + "@x.io", role: "member", color: "#000" });
const users = [u("u1", "Linh Tran"), u("u2", "Minh Nguyen"), u("u3", "Linhan Vo")];
test("first and full names, case-insensitive", () => {
  expect(extractMentions("hi @Linh and @minh nguyen", users).sort()).toEqual(["u1", "u2"]);
});
test("word boundary and longest first", () => {
  expect(extractMentions("ping @Linhan", users)).toEqual(["u3"]);
  expect(extractMentions("ping @Linhx", users)).toEqual([]);
  expect(extractMentions("a@Linh", users)).toEqual([]);
});
test("dedupe and none", () => {
  expect(extractMentions("@Linh @Linh Tran", users)).toEqual(["u1"]);
  expect(extractMentions("", users)).toEqual([]);
});
test("ignores @Name inside inline and fenced code", () => {
  expect(extractMentions("run `echo @Linh` now", users)).toEqual([]);
  expect(extractMentions("```\n@Linh\n```\nthanks @Minh", users)).toEqual(["u2"]);
  expect(extractMentions("`a` @Linh `b @Minh`", users)).toEqual(["u1"]);
});
