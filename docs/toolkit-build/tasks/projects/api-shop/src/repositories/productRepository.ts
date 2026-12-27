import { query } from "../db.js";
import type { Product } from "../types.js";
import type { Page } from "../lib/paging.js";

/** One product by id, or undefined. */
export async function findProductById(id: string): Promise<Product | undefined> {
  return (await query<Product>("SELECT * FROM products WHERE id = $1", [id]))[0];
}
/** A page of products, newest first. */
export async function listProducts(page: Page): Promise<Product[]> {
  return query<Product>("SELECT * FROM products ORDER BY created_at DESC LIMIT $1 OFFSET $2", [page.limit, page.offset]);
}
/** Inserts a product and returns it. */
export async function insertProduct(row: Product): Promise<Product> {
  await query("INSERT INTO products (id, data) VALUES ($1, $2)", [row.id, JSON.stringify(row)]);
  return row;
}

/** Lowers the stock of a product; false when there is not enough. */
export async function takeStock(id: string, quantity: number): Promise<boolean> {
  const r = await query<{ id: string }>("UPDATE products SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING id", [id, quantity]);
  return r.length === 1;
}
