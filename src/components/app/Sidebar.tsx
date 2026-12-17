"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";
import { Icon } from "./Icon";

export const NAV = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/my-tasks", label: "My tasks", icon: "mytasks" },
  { href: "/projects", label: "Projects", icon: "projects" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/team", label: "Team", icon: "team" },
  { href: "/activity", label: "Activity", icon: "activity" },
  { href: "/reports", label: "Reports", icon: "reports" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  return (
    <nav aria-label="Main" className="flex h-full w-60 flex-col border-r border-border bg-surface">
      <div className="flex h-14 items-center px-5 text-[15px] font-semibold tracking-tight">
        <span aria-hidden className="mr-2 inline-block size-5 rounded-md bg-primary" />TeamDesk
      </div>
      <ul className="flex flex-col gap-0.5 px-3 py-2">
        {NAV.map((n) => (
          <li key={n.href}>
            <Link
              href={n.href}
              onClick={onNavigate}
              aria-current={active(n.href) ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-text", active(n.href) && "bg-surface-2 font-medium text-text")}
            >
              <Icon name={n.icon} />{n.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
