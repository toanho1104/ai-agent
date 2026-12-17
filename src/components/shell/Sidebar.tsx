"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ComponentType } from "react";
import {
  IconActivity, IconCalendar, IconChart, IconCheck, IconClose, IconDashboard, IconFolder, IconList, IconSettings, IconUsers,
} from "@/components/icons";
import { cn } from "@/components/ui";

export const NAV_ITEMS: Array<{ href: string; label: string; Icon: ComponentType<{ size?: number; className?: string }> }> = [
  { href: "/", label: "Dashboard", Icon: IconDashboard },
  { href: "/my-tasks", label: "My tasks", Icon: IconCheck },
  { href: "/projects", label: "Projects", Icon: IconFolder },
  { href: "/tasks", label: "Tasks", Icon: IconList },
  { href: "/calendar", label: "Calendar", Icon: IconCalendar },
  { href: "/team", label: "Team", Icon: IconUsers },
  { href: "/activity", label: "Activity", Icon: IconActivity },
  { href: "/reports", label: "Reports", Icon: IconChart },
  { href: "/settings", label: "Settings", Icon: IconSettings },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** 240px sidebar on desktop; below 768px an overlay controlled by `open`. */
export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Something layered above the sidebar (dialog, palette, open popover) gets this Esc first.
      if (document.querySelector('dialog[open], [aria-expanded="true"]:not([aria-controls="app-sidebar"])')) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <>
      {open ? <div aria-hidden className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={onClose} /> : null}
      <aside
        id="app-sidebar"
        aria-label="Sidebar"
        className={cn(
          "w-60 shrink-0 flex-col border-r border-border bg-surface",
          "max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:shadow-lg",
          "md:sticky md:top-0 md:flex md:h-dvh",
          open ? "flex" : "max-md:hidden",
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <Link href="/" className="text-[15px] font-semibold tracking-tight">TeamDesk</Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="rounded p-1 text-muted hover:bg-surface-2 md:hidden">
            <IconClose />
          </button>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm",
                  active ? "bg-surface-2 font-medium text-text" : "text-muted hover:bg-surface-2 hover:text-text",
                )}
              >
                <Icon />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
