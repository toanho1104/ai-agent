"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/components/ui";

const TABS = [{ href: "/settings", label: "General" }, { href: "/settings/labels", label: "Labels" }, { href: "/settings/data", label: "Data" }];

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <nav aria-label="Settings sections" className="mb-6 flex gap-1 border-b border-border">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} aria-current={pathname === t.href ? "page" : undefined} className={cn("-mb-px border-b-2 px-3 py-2 text-sm", pathname === t.href ? "border-primary font-medium text-text" : "border-transparent text-muted hover:text-text")}>{t.label}</Link>
        ))}
      </nav>
      {children}
    </>
  );
}
