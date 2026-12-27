import { Router } from "express";
import { z } from "zod";
import { cancelOrder, ordersOf, placeOrder } from "../services/orderService.js";

export const ordersRouter = Router();
const Body = z.object({ userId: z.string(), items: z.array(z.object({ productId: z.string(), quantity: z.number().int().positive() })) });

ordersRouter.get("/", async (req, res, next) => { try { res.json(await ordersOf(String(req.query.userId))); } catch (e) { next(e); } });
ordersRouter.post("/", async (req, res, next) => { try { const b = Body.parse(req.body); res.status(201).json(await placeOrder(b.userId, b.items)); } catch (e) { next(e); } });
ordersRouter.delete("/:id", async (req, res, next) => { try { await cancelOrder(req.params.id); res.status(204).end(); } catch (e) { next(e); } });
