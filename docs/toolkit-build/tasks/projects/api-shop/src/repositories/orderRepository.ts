import { query } from "../db.js";
import type { Order } from "../types.js";
import type { Page } from "../lib/paging.js";

/** One order by id, or undefined. */
export async function findOrderById(id: string): Promise<Order | undefined> {
  return (await query<Order>("SELECT * FROM orders WHERE id = $1", [id]))[0];
}
/** A page of orders, newest first. */
export async function listOrders(page: Page): Promise<Order[]> {
  return query<Order>("SELECT * FROM orders ORDER BY created_at DESC LIMIT $1 OFFSET $2", [page.limit, page.offset]);
}
/** Inserts a order and returns it. */
export async function insertOrder(row: Order): Promise<Order> {
  await query("INSERT INTO orders (id, data) VALUES ($1, $2)", [row.id, JSON.stringify(row)]);
  return row;
}

/** Orders of one user. */
export async function listOrdersOfUser(userId: string): Promise<Order[]> {
  return query<Order>("SELECT * FROM orders WHERE user_id = $1", [userId]);
}
/** Sets the status of an order. */
export async function setOrderStatus(id: string, status: Order["status"]): Promise<void> {
  await query("UPDATE orders SET status = $2 WHERE id = $1", [id, status]);
}
