"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, Kbd, Spinner, cn } from "@/components/ui";
import { updateSettings } from "@/lib/actions";
import { act, useData, useMe } from "@/lib/store";
import { Icon } from "./icons";
import { NotificationsMenu } from "./NotificationsMenu";
import { TimerIndicator } from "./TimerIndicator";
import { useUi } from "./UiProvider";

const NAV = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/my-tasks", label: "My tasks", icon: "check" },
  { href: "/projects", label: "Projects", icon: "folder" },
  { href: "/tasks", label: "Tasks", icon: "list" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/team", label: "Team", icon: "users" },
  { href: "/activity", label: "Activity", icon: "activity" },
  { href: "/reports", label: "Reports", icon: "chart" },
  { href: "/settings", label: "Settings", icon: "settings" },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/settings") return pathname.startsWith("/settings");
  return pathname === href || pathname.startsWith(href + "/");
}

function ThemeToggle() {
  const theme = useData()!.settings.theme;
  const dark = typeof document !== "undefined" && document.documentElement.dataset.theme === "dark";
  return (
    <button
      type="button"
      aria-label={`Theme: ${theme}. Switch to ${dark ? "light" : "dark"} mode`}
      onClick={() => act((d) => updateSettings(d, { theme: dark ? "light" : "dark" }))}
      className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-text"
    >
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const ui = useUi();
  const me = useMe();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-dvh">
      {open ? <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} aria-hidden /> : null}
      <aside
        id="sidebar"
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-border bg-surface transition-transform md:sticky md:top-0 md:h-dvh md:translate-x-0",
          open ? "translate-x-0 shadow-lg" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <Link href="/" className="text-[15px] font-semibold tracking-tight" onClick={() => setOpen(false)}>TeamDesk</Link>
          <button type="button" aria-label="Close menu" className="rounded-md p-1 text-muted hover:bg-surface-2 md:hidden" onClick={() => setOpen(false)}>✕</button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="flex flex-col gap-1">
            {NAV.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-surface-2", active ? "bg-surface-2 font-medium text-text" : "text-muted")}
                  >
                    <Icon name={n.icon} />{n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
          <button type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded={open} className="rounded-md p-2 text-muted hover:bg-surface-2 md:hidden" onClick={() => setOpen(true)}>
            <Icon name="menu" />
          </button>
          <button
            type="button"
            onClick={ui.openPalette}
            aria-label="Search (Ctrl+K)"
            className="flex h-9 w-full max-w-sm items-center gap-2 rounded-md border border-border bg-bg px-3 text-sm text-muted hover:bg-surface-2"
          >
            <Icon name="search" size={16} />
            <span className="flex-1 text-left">Search…</span>
            <Kbd>⌘K</Kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <TimerIndicator />
            <button type="button" aria-label="New task" onClick={() => ui.newTask()} className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-text"><Icon name="plus" /></button>
            <ThemeToggle />
            <NotificationsMenu />
            <Link href="/settings" aria-label={`Profile: ${me.name}`} className="ml-1 rounded-full"><Avatar name={me.name} color={me.color} size={30} /></Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1200px] flex-1 bg-bg p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const data = useData();
  if (!data) return <div className="flex min-h-dvh items-center justify-center"><Spinner label="Loading TeamDesk" /></div>;
  return <Frame>{children}</Frame>;
}
