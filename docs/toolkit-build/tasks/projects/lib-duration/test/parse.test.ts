import { expect, it } from "vitest";
import { parse } from "../src/index.js";
it("reads both notations", () => { expect(parse("1h 30m")).toBe(5_400_000); expect(parse("PT1H30M")).toBe(5_400_000); });
it("rejects junk", () => { expect(() => parse("soon")).toThrow(RangeError); });
