export const CURRENCY = "$";

/** An amount given in cents as money text with thousands separators and two decimals: 123450 → "$1,234.50". */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${CURRENCY}${whole}.${String(abs % 100).padStart(2, "0")}`;
}

/** An amount given in cents in compact form for tight spaces: 95000 → "$950", 123450 → "$1.2k", 2500000 → "$25k". */
export function moneyShort(cents: number): string {
  const d = Math.round(cents / 100);
  if (Math.abs(d) < 1000) return `${CURRENCY}${d}`;
  const k = Math.round(d / 100) / 10;
  return `${CURRENCY}${k}k`;
}

/** A plain number with thousands separators, no currency sign: 1234567 → "1,234,567". */
export function formatAmount(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Money text typed by a person ("$1,234.5", "1234,50") as cents; null when it is not a number. */
export function parseMoney(text: string): number | null {
  const t = text.replace(/[$\s]/g, "").replace(/,(\d{1,2})$/, ".$1").replace(/,/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}
