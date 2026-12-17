"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const links = [{ href: "/settings", label: "Settings" }, { href: "/settings/labels", label: "Labels" }, { href: "/settings/data", label: "Data" }];

export function SettingsNav() {
  const path = usePathname();
  return (
    <nav aria-label="Settings sections" className="mb-6 inline-flex gap-1 rounded-md bg-surface-2 p-1">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={path === l.href ? "page" : undefined}
          className={cn("rounded px-3 py-1.5 text-sm font-medium", path === l.href ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text")}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
