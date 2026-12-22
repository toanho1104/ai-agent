import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { capacityRows, utilization } from "./capacity";
import { monogram, userName } from "./identity";
import { sortByRole } from "./roles";

describe("people", () => {
  const data = createSeedData();
  it("makes monograms", () => {
    expect(monogram("Linh Tran")).toBe("LT");
    expect(monogram("Cher")).toBe("C");
  });
  it("names users", () => {
    expect(userName(data, "u2")).toBe("Minh Nguyen");
    expect(userName(data, null)).toBe("Unassigned");
  });
  it("orders by role", () => {
    expect(sortByRole(data.users)[0]!.role).toBe("owner");
  });
  it("computes utilization as a fraction", () => {
    const u = data.users[0]!;
    expect(utilization(u, [])).toBe(0);
    expect(capacityRows(data)).toHaveLength(data.users.length);
  });
});
