"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const ITEMS = [
  { href: "/settings", label: "Settings" },
  { href: "/settings/labels", label: "Labels" },
  { href: "/settings/data", label: "Data" },
];

export function SettingsNav() {
  const path = usePathname();
  return (
    <nav aria-label="Settings sections" className="mb-6 flex gap-1 border-b border-border">
      {ITEMS.map((it) => {
        const active = path === it.href;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "border-primary text-text" : "border-transparent text-muted hover:text-text",
            )}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
