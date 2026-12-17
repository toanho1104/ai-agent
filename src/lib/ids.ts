import { now } from "./clock";

let counter = 0;

export function newId(prefix: string): string {
  counter = (counter + 1) % 1679616;
  const rand = Math.random().toString(36).slice(2, 8).padEnd(6, "0");
  return `${prefix}_${now().getTime().toString(36)}${counter.toString(36)}${rand}`;
}
