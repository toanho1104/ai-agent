import { Router } from "express";
import { listOrders } from "../repositories/orderRepository.js";
import { formatCents, lineTotal } from "../lib/money.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

export const reportsRouter = Router();
// Revenue of the latest orders. (Talks to the repository directly and does the sum here.)
reportsRouter.get("/revenue", requireAdmin, async (_req, res, next) => {
  try {
    const orders = await listOrders({ limit: 100, offset: 0 });
    const cents = orders.filter((o) => o.status === "paid").reduce((s, o) => s + lineTotal(o.lines), 0);
    res.json({ orders: orders.length, revenue: formatCents(cents) });
  } catch (e) { next(e); }
});
