"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const TABS = [{ href: "/settings", label: "General" }, { href: "/settings/labels", label: "Labels" }, { href: "/settings/data", label: "Data" }];
export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="mb-6 inline-flex gap-1 rounded-md bg-surface-2 p-1">
      {TABS.map((t) => <Link key={t.href} href={t.href} aria-current={pathname === t.href ? "page" : undefined} className={cn("rounded px-3 py-1 text-[13px] font-medium", pathname === t.href ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text")}>{t.label}</Link>)}
    </nav>
  );
}
