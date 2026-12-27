import { expect, it } from "vitest";
import { applyDiscount, formatCents, lineTotal } from "../../src/lib/money.js";
it("formats cents", () => { expect(formatCents(1250)).toBe("$12.50"); });
it("sums lines", () => { expect(lineTotal([{ quantity: 2, unitCents: 150 }])).toBe(300); });
it("discounts", () => { expect(applyDiscount(1000, 5)).toBe(950); });
