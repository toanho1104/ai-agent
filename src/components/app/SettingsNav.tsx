"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const LINKS = [["/settings", "General"], ["/settings/labels", "Labels"], ["/settings/data", "Data"]] as const;

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings sections" className="mb-6 inline-flex gap-1 rounded-md bg-surface-2 p-1">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={cn("rounded px-3 py-1 text-[13px] font-medium", pathname === href ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text")}>{label}</Link>
      ))}
    </nav>
  );
}
