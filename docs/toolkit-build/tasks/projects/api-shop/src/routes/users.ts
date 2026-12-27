import { Router } from "express";
import { z } from "zod";
import { allUsers, getUser, registerUser } from "../services/userService.js";
import { pageOf } from "../lib/paging.js";

export const usersRouter = Router();
const Body = z.object({ email: z.string(), name: z.string() });

usersRouter.get("/", async (req, res, next) => { try { res.json(await allUsers(pageOf(req.query))); } catch (e) { next(e); } });
usersRouter.get("/:id", async (req, res, next) => { try { res.json(await getUser(req.params.id)); } catch (e) { next(e); } });
usersRouter.post("/", async (req, res, next) => { try { res.status(201).json(await registerUser(Body.parse(req.body))); } catch (e) { next(e); } });
