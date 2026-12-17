"use client";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, Button, cn, Kbd, Spinner, ToastProvider } from "@/components/ui";
import { AppProvider, useApp } from "@/components/AppProvider";
import { UiProvider, useUi } from "./ui-context";
import { Icon } from "./common";
import { formatElapsed, relativeTime } from "@/lib/dates";
import { taskCode } from "@/lib/ops";

const NAV = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/my-tasks", label: "My tasks", icon: "check" },
  { href: "/projects", label: "Projects", icon: "folder" },
  { href: "/tasks", label: "Tasks", icon: "list" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/team", label: "Team", icon: "team" },
  { href: "/activity", label: "Activity", icon: "activity" },
  { href: "/reports", label: "Reports", icon: "chart" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/projects") return pathname.startsWith("/projects");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1 p-3">
      {NAV.map((n) => {
        const active = isActive(pathname, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-sm hover:bg-surface-2", active ? "bg-surface-2 font-medium text-text" : "text-muted")}
          >
            <Icon name={n.icon} />{n.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Logo() {
  return <Link href="/" className="flex h-14 items-center px-5 text-[15px] font-semibold tracking-tight text-text">TeamDesk</Link>;
}

function useNowTick(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

function TimerIndicator() {
  const { data, me, actions } = useApp();
  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  const now = useNowTick(!!timer);
  if (!timer) return null;
  const task = data.tasks.find((t) => t.id === timer.taskId);
  const elapsed = Math.max(0, now - new Date(timer.startedAt).getTime());
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-surface-2 py-1 pl-3 pr-1 text-[13px]" role="timer" aria-label="Running timer">
      <span className="size-2 animate-pulse rounded-full bg-danger" aria-hidden />
      {task ? <Link href={`/tasks/${task.id}`} className="hidden font-medium hover:underline sm:inline">{taskCode(data, task)}</Link> : null}
      <span className="font-mono tabular-nums">{formatElapsed(elapsed)}</span>
      <Button size="sm" variant="secondary" onClick={() => actions.stopTimer()} aria-label="Stop timer"><Icon name="stop" size={12} />Stop</Button>
    </div>
  );
}

function NotificationsMenu() {
  const { data, me, actions } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mine = data.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="relative flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-text"
      >
        <Icon name="bell" />
        {unread > 0 ? <span className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-primary-fg">{unread}</span> : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-11 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <h2 className="text-[15px] font-semibold">Notifications</h2>
            <Button size="sm" variant="ghost" disabled={unread === 0} onClick={() => actions.markAllRead()}>Mark all read</Button>
          </div>
          {mine.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {mine.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => { actions.markRead(n.id); setOpen(false); router.push(n.href); }}
                    className="flex w-full items-start gap-2 border-b border-border px-4 py-2.5 text-left last:border-b-0 hover:bg-surface-2"
                  >
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden />
                    <span className="min-w-0">
                      <span className={cn("block text-[13px]", !n.read && "font-medium")}>{n.message}{!n.read ? <span className="sr-only"> (unread)</span> : null}</span>
                      <span className="text-xs text-muted">{relativeTime(n.at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ThemeToggle() {
  const { data, actions } = useApp();
  const [dark, setDark] = useState(false);
  const theme = data.settings.theme;
  useEffect(() => {
    const update = () => setDark(document.documentElement.getAttribute("data-theme") === "dark");
    update();
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, [theme]);
  return (
    <button
      type="button"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => actions.updateSettings({ theme: dark ? "light" : "dark" })}
      className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-text"
    >
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { me } = useApp();
  const { openPalette, openTaskForm } = useUi();
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
      <button type="button" aria-label="Open menu" onClick={onMenu} className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 md:hidden"><Icon name="menu" /></button>
      <button
        type="button"
        onClick={openPalette}
        aria-label="Search (command palette)"
        className="flex h-9 w-full max-w-sm items-center gap-2 rounded-md border border-border bg-bg px-3 text-[13px] text-muted hover:bg-surface-2"
      >
        <Icon name="search" size={16} /><span className="flex-1 text-left">Search…</span><Kbd>⌘K</Kbd>
      </button>
      <div className="ml-auto flex items-center gap-2">
        <TimerIndicator />
        <Button size="sm" className="hidden sm:inline-flex" onClick={() => openTaskForm()}><Icon name="plus" size={14} />New task</Button>
        <ThemeToggle />
        <NotificationsMenu />
        <Link href="/settings" aria-label={`Signed in as ${me.name}. Open settings`} className="rounded-full"><Avatar name={me.name} color={me.color} size={32} /></Link>
      </div>
    </header>
  );
}

function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <div className="absolute inset-0 bg-text/40" onClick={onClose} aria-hidden />
      <aside className="absolute inset-y-0 left-0 w-60 border-r border-border bg-surface shadow-lg">
        <div className="flex items-center justify-between pr-3">
          <Logo />
          <button ref={closeRef} type="button" aria-label="Close menu" onClick={onClose} className="rounded p-1 text-muted hover:bg-surface-2">✕</button>
        </div>
        <SidebarNav onNavigate={onClose} />
      </aside>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) { setPrevPath(pathname); setMenu(false); }
  return (
    <div className="min-h-dvh md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-border bg-surface md:block">
        <Logo />
        <SidebarNav />
      </aside>
      <MobileSidebar open={menu} onClose={() => setMenu(false)} />
      <TopBar onMenu={() => setMenu(true)} />
      <main className="mx-auto w-full max-w-[1200px] p-4 md:p-6">
        <Suspense fallback={<div className="flex justify-center py-12"><Spinner /></div>}>{children}</Suspense>
      </main>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AppProvider>
        <UiProvider>
          <Shell>{children}</Shell>
        </UiProvider>
      </AppProvider>
    </ToastProvider>
  );
}

