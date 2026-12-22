import type { AppData, Role, User } from "../types";

/** Dollars per hour by role. */
export const RATE_BY_ROLE: Record<Role, number> = { owner: 120, admin: 95, member: 70 };

/** What an hour of this person's time is billed at, in dollars. */
export function hourlyRate(user: User): number {
  return RATE_BY_ROLE[user.role];
}

/** The highest hourly rate among the given users; 0 for an empty list. */
export function topRate(users: User[]): number {
  return users.reduce((m, u) => Math.max(m, hourlyRate(u)), 0);
}

/** Rate of every user, by user id. */
export function rateCard(data: AppData): Record<string, number> {
  return Object.fromEntries(data.users.map((u) => [u.id, hourlyRate(u)]));
}
