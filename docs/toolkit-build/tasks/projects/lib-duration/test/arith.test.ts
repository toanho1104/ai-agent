import { expect, it } from "vitest";
import { add, as, roundTo } from "../src/index.js";
it("does arithmetic", () => { expect(add(1000, 500)).toBe(1500); expect(roundTo(89_000, "m")).toBe(60_000); expect(as(90_000, "m")).toBe(1.5); });
