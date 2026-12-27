import { Pool } from "pg";
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
/** Runs one SQL statement and returns its rows. */
export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await pool.query(sql, params);
  return r.rows as T[];
}
