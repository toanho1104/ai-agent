import type { AppData, User } from "../types";

/** The @names written in a text, without the @, in order of appearance. */
export function mentionsIn(body: string): string[] {
  return [...body.matchAll(/@([A-Za-z][\w-]*)/g)].map((m) => m[1]!);
}

/** Users mentioned in a text: an @name matches the first word of a user's name, case-insensitive. */
export function mentionedUsers(data: AppData, body: string): User[] {
  const names = mentionsIn(body).map((n) => n.toLowerCase());
  return data.users.filter((u) => names.includes(u.name.split(" ")[0]!.toLowerCase()));
}

/** Task codes written in a text ("see WEB-12 and MOB-4"), in order of appearance. */
export function taskRefsIn(body: string): string[] {
  return body.match(/\b[A-Z]{2,5}-\d+\b/g) ?? [];
}
