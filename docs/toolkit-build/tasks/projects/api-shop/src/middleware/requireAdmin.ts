import type { NextFunction, Request, Response } from "express";
import { getUser } from "../services/userService.js";
import { HttpError } from "../lib/errors.js";
/** Lets only admins through (user id comes in the x-user-id header). */
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    const u = await getUser(String(req.header("x-user-id") || ""));
    if (u.role !== "admin") throw new HttpError(403, "admins only");
    next();
  } catch (e) { next(e); }
}
