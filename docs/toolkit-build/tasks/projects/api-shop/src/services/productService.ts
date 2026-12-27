import { findProductById, insertProduct, listProducts } from "../repositories/productRepository.js";
import { badRequest, notFound } from "../lib/errors.js";
import { newId } from "../lib/ids.js";
import type { Page } from "../lib/paging.js";
import type { Product } from "../types.js";

/** The product, or a 404. */
export async function getProduct(id: string): Promise<Product> {
  const p = await findProductById(id);
  if (!p) throw notFound("Product");
  return p;
}
/** Adds a product to the catalogue; price and stock may not be negative. */
export async function addProduct(input: { name: string; priceCents: number; stock: number }): Promise<Product> {
  if (input.priceCents < 0 || input.stock < 0) throw badRequest("price and stock must be zero or more");
  return insertProduct({ id: newId("prd"), ...input });
}
export const catalogue = (page: Page) => listProducts(page);
