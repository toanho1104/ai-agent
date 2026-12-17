import { describe, expect, it } from "vitest";
import { emptyFilters, parseFilters } from "@/lib/filters";
import { filtersHref } from "./useTaskFilters";

describe("filtersHref", () => {
  it("omits the query string when no filters are active", () => {
    expect(filtersHref("/tasks", emptyFilters)).toBe("/tasks");
  });
  it("round-trips filters through the URL", () => {
    const f = { ...emptyFilters, q: "a&b, c", status: ["todo", "review"] as const, assignee: "unassigned", due: "week" as const };
    const href = filtersHref("/tasks", { ...f, status: [...f.status] });
    expect(href.startsWith("/tasks?")).toBe(true);
    expect(parseFilters(href.split("?")[1]!)).toEqual({ ...f, status: [...f.status] });
  });
});

describe("filtersHref preserving other params", () => {
  it("keeps sort/dir and drops page", () => {
    const href = filtersHref("/tasks", { ...emptyFilters, due: "week" }, "sort=due&dir=desc&page=3");
    expect(href).toBe("/tasks?sort=due&dir=desc&due=week");
  });
  it("replaces existing filter keys", () => {
    const href = filtersHref("/tasks", { ...emptyFilters, status: ["done"] }, "status=todo&q=old&sort=title");
    expect(href).toBe("/tasks?sort=title&status=done");
  });
  it("treats completed as a filter key (replaced and cleared)", () => {
    expect(filtersHref("/tasks", { ...emptyFilters, status: ["done"], completed: "7d" }, "sort=due")).toBe("/tasks?sort=due&status=done&completed=7d");
    expect(filtersHref("/tasks", emptyFilters, "status=done&completed=7d")).toBe("/tasks");
  });
  it("clear removes filter keys only", () => {
    expect(filtersHref("/tasks", emptyFilters, "q=x&status=todo&sort=due&dir=asc&page=2")).toBe("/tasks?sort=due&dir=asc");
    expect(filtersHref("/tasks", emptyFilters, "q=x")).toBe("/tasks");
  });
});
