import { findOrderById, insertOrder, listOrdersOfUser, setOrderStatus } from "../repositories/orderRepository.js";
import { takeStock } from "../repositories/productRepository.js";
import { getProduct } from "./productService.js";
import { getUser } from "./userService.js";
import { badRequest, notFound, HttpError } from "../lib/errors.js";
import { applyDiscount, lineTotal } from "../lib/money.js";
import { newId } from "../lib/ids.js";
import type { Order } from "../types.js";

/** Places an order: checks the user, prices each line from the catalogue and takes the stock. */
export async function placeOrder(userId: string, items: { productId: string; quantity: number }[]): Promise<Order> {
  await getUser(userId);
  if (!items.length) throw badRequest("an order needs at least one line");
  const lines = [];
  for (const it of items) {
    const p = await getProduct(it.productId);
    if (!(await takeStock(p.id, it.quantity))) throw new HttpError(409, `${p.name} is out of stock`);
    lines.push({ productId: p.id, quantity: it.quantity, unitCents: p.priceCents });
  }
  return insertOrder({ id: newId("ord"), userId, lines, status: "open", createdAt: new Date().toISOString() });
}
/** What the order costs in cents; orders of ten or more items get 5% off. */
export function orderTotal(order: Order): number {
  const items = order.lines.reduce((n, l) => n + l.quantity, 0);
  return items >= 10 ? applyDiscount(lineTotal(order.lines), 5) : lineTotal(order.lines);
}
/** Cancels an open order. */
export async function cancelOrder(id: string): Promise<void> {
  const o = await findOrderById(id);
  if (!o) throw notFound("Order");
  if (o.status !== "open") throw new HttpError(409, "only open orders can be cancelled");
  await setOrderStatus(id, "cancelled");
}
export const ordersOf = (userId: string) => listOrdersOfUser(userId);
