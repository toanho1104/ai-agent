import { describe, expect, it } from "vitest";
import { mean, median, roundTo, share } from "./num";

describe("num", () => {
  it("rounds", () => {
    expect(roundTo(1.005, 1)).toBe(1);
    expect(roundTo(2.345, 0)).toBe(2);
    expect(roundTo(3.14159, 3)).toBe(3.142);
  });
  it("shares and averages", () => {
    expect(share(1, 4)).toBe(25);
    expect(share(1, 0)).toBe(0);
    expect(mean([1, 2, 3])).toBe(2);
    expect(median([5, 1, 3])).toBe(3);
  });
});
