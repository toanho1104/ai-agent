import { randomUUID } from "node:crypto";
/** A new id with a readable prefix, e.g. ord_3f2a... */
export const newId = (prefix: string) => `${prefix}_${randomUUID().slice(0, 12)}`;
