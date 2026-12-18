"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar, Button, Kbd, Spinner, ToastProvider, cn, useToast } from "@/components/ui";
import { formatElapsed } from "@/lib/stats";
import { markAllRead, markNotificationRead, stopTimer, timerOf, updateSettings } from "@/lib/ops";
import { consumeCorruptFlag, useStoreData } from "@/lib/store";
import { relativeTime } from "@/lib/dates";
import { now } from "@/lib/clock";
import { UiProvider, useApp, useUi } from "./AppContext";
import { CommandPalette } from "./CommandPalette";
import { Icons } from "./Icons";
import { ProjectFormModal } from "./ProjectFormModal";
import { Shortcuts } from "./Shortcuts";
import { TaskFormModal } from "./TaskFormModal";

const NAV = [
  { href: "/", label: "Dashboard", icon: Icons.dashboard },
  { href: "/my-tasks", label: "My tasks", icon: Icons.check },
  { href: "/projects", label: "Projects", icon: Icons.folder },
  { href: "/tasks", label: "Tasks", icon: Icons.list },
  { href: "/calendar", label: "Calendar", icon: Icons.calendar },
  { href: "/team", label: "Team", icon: Icons.team },
  { href: "/activity", label: "Activity", icon: Icons.activity },
  { href: "/reports", label: "Reports", icon: Icons.chart },
  { href: "/settings", label: "Settings", icon: Icons.settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <Gate>{children}</Gate>
    </ToastProvider>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const data = useStoreData();
  const toast = useToast();
  useEffect(() => {
    if (data && consumeCorruptFlag()) toast({ message: "Saved data was unreadable, so demo data was loaded.", tone: "danger", durationMs: 8000 });
  }, [data, toast]);
  if (!data) {
    return <div className="grid min-h-dvh place-items-center"><Spinner label="Loading TeamDesk" /></div>;
  }
  return (
    <UiProvider>
      <Frame>{children}</Frame>
      <TaskFormModal />
      <ProjectFormModal />
      <CommandPalette />
      <Shortcuts />
    </UiProvider>
  );
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex h-full w-60 flex-col border-r border-border bg-surface">
      <div className="flex h-14 items-center px-5 text-[15px] font-semibold"><span className="mr-2 inline-block size-5 rounded-md bg-primary" aria-hidden />TeamDesk</div>
      <ul className="flex flex-col gap-0.5 p-3">
        {NAV.map((n) => {
          const active = isActive(pathname, n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-text", active && "bg-surface-2 font-medium text-text")}
              >
                {n.icon}{n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="min-h-dvh bg-bg text-text">
      <div className="fixed inset-y-0 left-0 z-20 hidden md:block"><Sidebar /></div>
      {navOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setNavOpen(false)} />
          <div className="relative h-full w-60 shadow-lg" onKeyDown={(e) => { if (e.key === "Escape") setNavOpen(false); }}><Sidebar onNavigate={() => setNavOpen(false)} /></div>
        </div>
      ) : null}
      <div className="md:pl-60">
        <TopBar onMenu={() => setNavOpen(true)} />
        <main className="mx-auto max-w-[1200px] p-4 md:p-6">
          <Suspense fallback={<div className="grid place-items-center py-20"><Spinner /></div>}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const app = useApp();
  const { me, data } = app;
  const { setPaletteOpen, openTaskForm } = useUi();
  const dark = typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark";
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
      <button type="button" onClick={onMenu} aria-label="Open menu" className="rounded-md p-2 hover:bg-surface-2 md:hidden">{Icons.menu}</button>
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        aria-label="Search (Ctrl+K)"
        className="flex h-9 w-full max-w-sm items-center gap-2 rounded-md border border-border bg-bg px-3 text-sm text-muted hover:bg-surface-2"
      >
        {Icons.search}<span className="flex-1 text-left">Search…</span><Kbd>⌘K</Kbd>
      </button>
      <div className="ml-auto flex items-center gap-2">
        <Button size="sm" onClick={() => openTaskForm()} className="hidden sm:inline-flex">{Icons.plus}New task</Button>
        <TimerIndicator />
        <button
          type="button"
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => app.update((d) => updateSettings(d, { theme: dark ? "light" : "dark" }))}
          className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-text"
        >
          {dark ? Icons.sun : Icons.moon}
        </button>
        <NotificationBell />
        <Link href="/settings" aria-label={`Signed in as ${me.name}. Open settings`} className="rounded-full"><Avatar name={me.name} color={me.color} /></Link>
      </div>
      <span className="sr-only" aria-live="polite">{data.settings.theme}</span>
    </header>
  );
}

function TimerIndicator() {
  const app = useApp();
  const timer = timerOf(app.data, app.me.id);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [timer]);
  void tick;
  if (!timer) return null;
  const task = app.data.tasks.find((t) => t.id === timer.taskId);
  const elapsed = now().getTime() - new Date(timer.startedAt).getTime();
  return (
    <div className="flex items-center gap-2 rounded-md bg-info-bg px-2 py-1 text-xs text-info" role="timer" aria-label="Running timer">
      {Icons.clock}
      {task ? <Link href={`/tasks/${task.id}`} className="hidden font-mono hover:underline sm:inline">{app.code(task)}</Link> : null}
      <span className="font-mono tabular-nums">{formatElapsed(elapsed)}</span>
      <button type="button" aria-label="Stop timer" onClick={() => app.update((d) => stopTimer(d, app.me.id))} className="rounded-sm p-1 hover:bg-surface-2">{Icons.stop}</button>
    </div>
  );
}

function NotificationBell() {
  const app = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const mine = app.data.notifications.filter((n) => n.userId === app.me.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} className="relative rounded-md p-2 text-muted hover:bg-surface-2 hover:text-text">
        {Icons.bell}
        {unread ? <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-4 text-white">{unread}</span> : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-30 mt-1 w-80 max-w-[90vw] rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <h2 className="text-[15px] font-semibold">Notifications</h2>
            <Button size="sm" variant="ghost" disabled={!unread} onClick={() => app.update((d) => markAllRead(d, app.me.id))}>Mark all read</Button>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {mine.length === 0 ? <li className="px-4 py-6 text-center text-[13px] text-muted">You&apos;re all caught up.</li> : null}
            {mine.slice(0, 20).map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => { app.update((d) => markNotificationRead(d, n.id)); setOpen(false); router.push(n.href); }}
                  className={cn("flex w-full flex-col gap-0.5 border-b border-border px-4 py-2.5 text-left text-sm hover:bg-surface-2", !n.read && "bg-primary/5")}
                >
                  <span className={cn(!n.read && "font-medium")}>{!n.read ? <span className="mr-1.5 inline-block size-2 rounded-full bg-primary" aria-label="Unread" /> : null}{n.message}</span>
                  <span className="text-xs text-muted">{relativeTime(n.at, now())}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
