import Link from "next/link";
import { EmptyState } from "@/components/ui";

export function NotFound({ what, href, back }: { what: string; href: string; back: string }) {
  return <EmptyState title={`${what} not found`} description="It may have been deleted, or the link is wrong." action={<Link href={href} className="text-primary hover:underline">{back}</Link>} />;
}
