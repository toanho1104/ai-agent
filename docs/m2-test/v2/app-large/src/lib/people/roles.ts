import type { Role, User } from "../types";

export const ROLE_LABEL: Record<Role, string> = { owner: "Owner", admin: "Admin", member: "Member" };
const ROLE_RANK: Record<Role, number> = { owner: 0, admin: 1, member: 2 };

/** The role as shown to people. */
export function roleLabel(role: Role): string {
  return ROLE_LABEL[role];
}

/** Owners and admins may manage projects and members. */
export function canManage(user: User): boolean {
  return user.role !== "member";
}

/** Users ordered owner → admin → member, by name inside each role. */
export function sortByRole(users: User[]): User[] {
  return [...users].sort((a, b) => ROLE_RANK[a.role] - ROLE_RANK[b.role] || a.name.localeCompare(b.name));
}

export const isOwner = (user: User): boolean => user.role === "owner";
