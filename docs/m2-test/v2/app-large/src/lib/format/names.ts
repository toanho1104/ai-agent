import type { User } from "../types";

/** Given name plus the initial of the family name: "Linh Tran" → "Linh T." */
export function shortName(full: string): string {
  const parts = full.trim().split(/\s+/);
  return parts.length < 2 ? full.trim() : `${parts[0]} ${parts[parts.length - 1]![0]}.`;
}

/** Family name first, for sorted lists: "Linh Tran" → "Tran, Linh". */
export function sortName(full: string): string {
  const parts = full.trim().split(/\s+/);
  return parts.length < 2 ? full.trim() : `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(" ")}`;
}

/** Name with e-mail for mail headers: "Linh Tran <linh@teamdesk.dev>". */
export function mailName(user: User): string {
  return `${user.name} <${user.email}>`;
}

export const handle = (user: User): string => "@" + user.email.split("@")[0];
