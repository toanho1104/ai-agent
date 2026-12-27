import { expect, it } from "vitest";
import { format, formatClock, formatIso } from "../src/index.js";
it("formats", () => { expect(format(5_400_000)).toBe("1h 30m"); expect(format(5_400_000, { long: true })).toBe("1 hour 30 minutes"); expect(format(0)).toBe("0s"); });
it("iso and clock", () => { expect(formatIso(5_400_000)).toBe("PT1H30M"); expect(formatClock(5_405_000)).toBe("1:30:05"); });
