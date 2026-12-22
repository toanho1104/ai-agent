import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { loggedHours, spanLabel } from "./timelog";

describe("timelog", () => {
  const base = createSeedData().tasks[0]!;
  it("sums time entries as hours", () => {
    const t = { ...base, timeEntries: [{ id: "a", userId: "u", startedAt: "2026-12-14T09:00:00.000Z", minutes: 45 }, { id: "b", userId: "u", startedAt: "2026-12-15T09:00:00.000Z", minutes: 30 }] };
    expect(loggedHours(t)).toBe(1.25);
    expect(loggedHours({ ...base, timeEntries: [] })).toBe(0);
  });
  it("labels a span", () => {
    expect(spanLabel(45)).toBe("45m");
    expect(spanLabel(120)).toBe("2h");
    expect(spanLabel(90)).toBe("1h 30m");
  });
});
