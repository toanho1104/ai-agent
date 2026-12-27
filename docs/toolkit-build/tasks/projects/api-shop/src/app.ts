import express from "express";
import { usersRouter } from "./routes/users.js";
import { productsRouter } from "./routes/products.js";
import { ordersRouter } from "./routes/orders.js";
import { reportsRouter } from "./routes/reports.js";
import { errorHandler } from "./middleware/errorHandler.js";

/** The express app with every router mounted. */
export function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/users", usersRouter);
  app.use("/products", productsRouter);
  app.use("/orders", ordersRouter);
  app.use("/reports", reportsRouter);
  app.use(errorHandler);
  return app;
}
