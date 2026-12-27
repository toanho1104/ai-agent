import { expect, it } from "vitest";
import { join, split } from "../src/index.js";
it("round-trips", () => { expect(join(split(93_784_000))).toBe(93_784_000); });
