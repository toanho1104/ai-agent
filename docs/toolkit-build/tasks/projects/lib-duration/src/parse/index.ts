import { parseHuman } from "./human.js";
import { parseIso } from "./iso.js";
import type { Millis } from "../types.js";
/** Parses either notation: ISO when the text starts with "P", otherwise "1h 30m". */
export function parse(text: string): Millis { const t = text.trim(); return t.startsWith("P") ? parseIso(t) : parseHuman(t); }
export { parseHuman, parseIso };
