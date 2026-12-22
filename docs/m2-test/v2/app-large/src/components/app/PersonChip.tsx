import { Avatar } from "@/components/ui";
import type { User } from "@/lib/types";

/** A person inline: small avatar followed by the name; "Unassigned" when there is no user. */
export function PersonChip({ user, size = 24 }: { user: User | undefined; size?: number }) {
  if (!user) return <span className="text-muted">Unassigned</span>;
  return <span data-testid="person-chip" className="inline-flex items-center gap-2"><Avatar name={user.name} color={user.color} size={size} />{user.name}</span>;
}
