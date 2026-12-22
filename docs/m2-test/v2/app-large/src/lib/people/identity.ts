import type { AppData, User } from "../types";

/** Two-letter mark for a person: the first letters of the first and last word of the name, upper-case ("Linh Tran" → "LT"). */
export function monogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0]![0]!;
  const last = parts.length > 1 ? parts[parts.length - 1]![0]! : "";
  return (first + last).toUpperCase();
}

/** The user with this id, if any. */
export function userById(data: AppData, id: string | null): User | undefined {
  return id ? data.users.find((u) => u.id === id) : undefined;
}

/** Name of the user with this id; "Unassigned" when there is none. */
export function userName(data: AppData, id: string | null): string {
  return userById(data, id)?.name ?? "Unassigned";
}

/** The signed-in user. */
export function currentUser(data: AppData): User | undefined {
  return userById(data, data.settings.currentUserId);
}

export const emailDomain = (user: User): string => user.email.slice(user.email.indexOf("@") + 1);
