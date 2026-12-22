import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { seed } from "../data/seed.ts";
import type { Library } from "./types.ts";
const FILE = "data/library.json";
export function load(): Library {
  try { if (existsSync(FILE)) { const lib = JSON.parse(readFileSync(FILE, "utf8")) as Library; if (lib.version === 1) return lib; } } catch { /* corrupt file: fall back to seed */ }
  return seed();
}
export function save(lib: Library): void { mkdirSync("data", { recursive: true }); writeFileSync(FILE, JSON.stringify(lib, null, 1)); }
