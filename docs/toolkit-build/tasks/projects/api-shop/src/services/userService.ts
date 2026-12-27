import { findUserById, insertUser, listUsers } from "../repositories/userRepository.js";
import { badRequest, notFound } from "../lib/errors.js";
import { newId } from "../lib/ids.js";
import type { Page } from "../lib/paging.js";
import type { User } from "../types.js";

/** The user, or a 404. */
export async function getUser(id: string): Promise<User> {
  const u = await findUserById(id);
  if (!u) throw notFound("User");
  return u;
}
/** Registers a customer; the email must look like one. */
export async function registerUser(input: { email: string; name: string }): Promise<User> {
  if (!/^\S+@\S+\.\S+$/.test(input.email)) throw badRequest("email is not valid");
  return insertUser({ id: newId("usr"), email: input.email.toLowerCase(), name: input.name.trim(), role: "customer" });
}
export const allUsers = (page: Page) => listUsers(page);
