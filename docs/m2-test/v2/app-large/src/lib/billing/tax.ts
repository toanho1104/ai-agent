import { roundTo } from "../util/num";

export const TAX_RATE = 0.0825;

/** Sales tax on an amount in dollars, to the cent. */
export function taxFor(amount: number): number {
  return roundTo(amount * TAX_RATE);
}

/** Amount in dollars including sales tax, to the cent. */
export function withTax(amount: number): number {
  return roundTo(amount + taxFor(amount));
}

/** The net amount hidden in a gross amount in dollars, to the cent. */
export function netOf(gross: number): number {
  return roundTo(gross / (1 + TAX_RATE));
}
