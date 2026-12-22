"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Avatar, cn, Kbd } from "@/components/ui";
import { useAppData } from "@/lib/store";

const NAV = [
  { href: "/", label: "Dashboard", icon: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
  { href: "/projects", label: "Projects", icon: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" },
  { href: "/tasks", label: "Tasks", icon: "M9 11l3 3 8-8M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" },
  { href: "/calendar", label: "Calendar", icon: "M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 10h18M8 2v4M16 2v4" },
  { href: "/team", label: "Team", icon: "M16 11a4 4 0 1 0-8 0M3 20a9 9 0 0 1 18 0" },
  { href: "/reports", label: "Reports", icon: "M4 20V10M10 20V4M16 20v-8M22 20H2" },
  { href: "/billing", label: "Billing", icon: "M3 6h18v12H3zM3 10h18" },
  { href: "/activity", label: "Activity", icon: "M3 12h4l3-8 4 16 3-8h4" },
  { href: "/settings", label: "Settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" },
];

function Icon({ d }: { d: string }) {
  return <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Remember which path the menu was opened on, so navigating closes it without an effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const menuOpen = openAt === pathname;
  const data = useAppData();
  const user = data?.users.find((u) => u.id === data.settings.currentUserId);

  return (
    <div className="min-h-dvh bg-bg text-text">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-border bg-surface transition-transform md:translate-x-0",
          menuOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center px-5 text-[15px] font-semibold">TeamDesk</div>
        <nav aria-label="Main" className="flex flex-col gap-1 px-3 py-2">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname === n.href || pathname.startsWith(`${n.href}/`);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-surface-2", active ? "bg-surface-2 font-medium text-text" : "text-muted")}
              >
                <Icon d={n.icon} />
                {n.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      {menuOpen ? <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOpenAt(null)} aria-hidden /> : null}
      <div className="md:pl-60">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-border bg-surface px-4 md:px-6">
          <button type="button" aria-label="Open menu" onClick={() => setOpenAt(menuOpen ? null : pathname)} className="rounded-md p-2 text-muted hover:bg-surface-2 md:hidden">
            <Icon d="M4 6h16M4 12h16M4 18h16" />
          </button>
          <button type="button" className="flex h-9 flex-1 items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-[13px] text-muted hover:bg-surface-2 sm:max-w-sm">
            <span>Search…</span><Kbd>⌘K</Kbd>
          </button>
          <div className="ml-auto flex items-center gap-3">
            <button type="button" aria-label="Notifications" className="rounded-md p-2 text-muted hover:bg-surface-2">
              <Icon d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0" />
            </button>
            {user ? <Avatar name={user.name} color={user.color} /> : null}
          </div>
        </header>
        <div className="mx-auto max-w-[1200px] p-4 md:p-6">{children}</div>
      </div>
    </div>
  );
}
