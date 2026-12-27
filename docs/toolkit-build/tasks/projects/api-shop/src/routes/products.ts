import { Router } from "express";
import { z } from "zod";
import { catalogue, getProduct, addProduct } from "../services/productService.js";
import { pageOf } from "../lib/paging.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
export const productsRouter = Router();
const Body = z.object({ name: z.string(), priceCents: z.number().int(), stock: z.number().int() });

productsRouter.get("/", async (req, res, next) => { try { res.json(await catalogue(pageOf(req.query))); } catch (e) { next(e); } });
productsRouter.get("/:id", async (req, res, next) => { try { res.json(await getProduct(req.params.id)); } catch (e) { next(e); } });
productsRouter.post("/", requireAdmin, async (req, res, next) => { try { res.status(201).json(await addProduct(Body.parse(req.body))); } catch (e) { next(e); } });
