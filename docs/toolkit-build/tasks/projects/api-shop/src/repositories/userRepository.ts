import { query } from "../db.js";
import type { User } from "../types.js";
import type { Page } from "../lib/paging.js";

/** One user by id, or undefined. */
export async function findUserById(id: string): Promise<User | undefined> {
  return (await query<User>("SELECT * FROM users WHERE id = $1", [id]))[0];
}
/** A page of users, newest first. */
export async function listUsers(page: Page): Promise<User[]> {
  return query<User>("SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2", [page.limit, page.offset]);
}
/** Inserts a user and returns it. */
export async function insertUser(row: User): Promise<User> {
  await query("INSERT INTO users (id, data) VALUES ($1, $2)", [row.id, JSON.stringify(row)]);
  return row;
}
