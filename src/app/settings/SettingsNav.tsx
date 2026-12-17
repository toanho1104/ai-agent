"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

export function SettingsNav() {
  const path = usePathname();
  return (
    <nav aria-label="Settings" className="mb-6 flex gap-1">
      {[["General", "/settings"], ["Labels", "/settings/labels"], ["Data", "/settings/data"]].map(([l, h]) => (
        <Link key={h} href={h!} aria-current={path === h ? "page" : undefined} className={cn("rounded-md px-3 py-1.5 text-sm", path === h ? "bg-surface-2 font-medium" : "text-muted hover:bg-surface-2")}>{l}</Link>
      ))}
    </nav>
  );
}
