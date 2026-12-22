import { describe, expect, it } from "vitest";
import { formatAmount, formatMoney, moneyShort, parseMoney } from "./money";

describe("money", () => {
  it("formats cents", () => {
    expect(formatMoney(123450)).toBe("$1,234.50");
    expect(formatMoney(-5)).toBe("-$0.05");
    expect(moneyShort(95000)).toBe("$950");
    expect(moneyShort(123450)).toBe("$1.2k");
    expect(formatAmount(1234567)).toBe("1,234,567");
  });
  it("parses typed money", () => {
    expect(parseMoney("$1,234.5")).toBe(123450);
    expect(parseMoney("abc")).toBeNull();
  });
});
