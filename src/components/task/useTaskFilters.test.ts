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
