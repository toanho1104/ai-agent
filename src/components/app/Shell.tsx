"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar, Button, Kbd, Modal, Spinner, ToastProvider, cn } from "@/components/ui";
import { markAllRead, markRead, stopTimer, updateSettings } from "@/lib/actions";
import { now } from "@/lib/clock";
import { formatElapsed, relativeTime } from "@/lib/dates";
import { AppProvider, Ready, mutate, useApp } from "./AppProvider";
import { CommandPalette } from "./CommandPalette";
import { taskCodeOf } from "./common";
import type { Theme } from "@/lib/types";

const NAV = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/my-tasks", label: "My tasks", icon: "✓" },
  { href: "/projects", label: "Projects", icon: "▤" },
  { href: "/tasks", label: "Tasks", icon: "☰" },
  { href: "/calendar", label: "Calendar", icon: "▣" },
  { href: "/team", label: "Team", icon: "☺" },
  { href: "/activity", label: "Activity", icon: "↯" },
  { href: "/reports", label: "Reports", icon: "▥" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/tasks") return pathname === "/tasks" || pathname.startsWith("/tasks/");
  return pathname === href || pathname.startsWith(href + "/");
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex h-full w-60 flex-col bg-surface border-r border-border">
      <div className="flex h-14 items-center gap-2 px-4 text-[15px] font-semibold">
        <span aria-hidden className="inline-flex size-6 items-center justify-center rounded-md bg-primary text-xs text-primary-fg">T</span>
        TeamDesk
      </div>
      <ul className="flex flex-col gap-0.5 p-3">
        {NAV.map((n) => {
          const active = isActive(pathname, n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-surface-2", active ? "bg-surface-2 font-medium text-text" : "text-muted")}
              >
                <span aria-hidden className="w-4 text-center">{n.icon}</span>
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function useTick(ms: number, enabled = true) {
  const [, setT] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setT((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [ms, enabled]);
}

function TimerWidget() {
  const { data, me } = useApp();
  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  useTick(1000, !!timer);
  if (!timer) return null;
  const task = data.tasks.find((t) => t.id === timer.taskId);
  const elapsed = now().getTime() - new Date(timer.startedAt).getTime();
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-surface-2 px-2 py-1 text-[13px]" role="timer" aria-label="Running timer">
      <span aria-hidden className="size-2 animate-pulse rounded-full bg-danger" />
      {task ? <Link href={`/tasks/${task.id}`} className="hidden font-medium hover:underline sm:inline">{taskCodeOf(data, task)}</Link> : null}
      <span className="font-mono tabular-nums">{formatElapsed(elapsed)}</span>
      <Button size="sm" variant="secondary" aria-label="Stop timer" onClick={() => mutate((d, c) => stopTimer(d, me.id, c))}>Stop</Button>
    </div>
  );
}

function ThemeToggle() {
  const { data } = useApp();
  const order: Theme[] = ["light", "dark", "system"];
  const t = data.settings.theme;
  const next = order[(order.indexOf(t) + 1) % 3]!;
  const icon = t === "light" ? "☀" : t === "dark" ? "☾" : "◐";
  return (
    <Button variant="ghost" size="sm" aria-label={`Theme: ${t}. Switch to ${next}`} title={`Theme: ${t}`} onClick={() => mutate((d) => updateSettings(d, { theme: next }))}>
      <span aria-hidden>{icon}</span>
    </Button>
  );
}

function NotificationsBell() {
  const { data, me } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mine = data.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <Button variant="ghost" size="sm" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}>
        <span aria-hidden>🔔</span>
        {unread > 0 ? <span className="rounded-full bg-danger px-1.5 text-[11px] font-semibold text-white" data-testid="unread-count">{unread}</span> : null}
      </Button>
      {open ? (
        <div className="absolute right-0 top-10 z-40 w-80 rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <h2 className="text-[13px] font-semibold">Notifications</h2>
            <Button size="sm" variant="ghost" disabled={unread === 0} onClick={() => mutate((d) => markAllRead(d, me.id))}>Mark all read</Button>
          </div>
          {mine.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-muted">No notifications yet.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {mine.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => { mutate((d) => markRead(d, n.id)); setOpen(false); router.push(n.href); }}
                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-[13px] hover:bg-surface-2"
                  >
                    <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                    <span>
                      <span className={cn(!n.read && "font-medium")}>{n.read ? "" : <span className="sr-only">Unread: </span>}{n.message}</span>
                      <span className="block text-xs text-muted">{relativeTime(n.at, now())}</span>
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

const SHORTCUTS: Array<[string, string]> = [
  ["⌘K / Ctrl+K", "Open command palette"],
  ["?", "Show this help"],
  ["n", "New task"],
  ["g then d", "Go to Dashboard"],
  ["g then p", "Go to Projects"],
  ["g then t", "Go to Tasks"],
  ["g then c", "Go to Calendar"],
];

function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal open onClose={onClose} title="Keyboard shortcuts">
      <ul className="flex flex-col gap-2">
        {SHORTCUTS.map(([k, d]) => (
          <li key={k} className="flex items-center justify-between text-sm">
            <span>{d}</span>
            <span className="flex gap-1">{k.split(" ").map((p, i) => (p === "then" ? <span key={i} className="text-muted">then</span> : <Kbd key={i}>{p}</Kbd>))}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function ShellInner({ children }: { children: ReactNode }) {
  const { me, openTask } = useApp();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const gPending = useRef<number | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      if (document.querySelector("dialog[open]")) return;
      const k = e.key;
      if (gPending.current && Date.now() - gPending.current < 1500) {
        gPending.current = null;
        const dest: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };
        if (dest[k]) { e.preventDefault(); router.push(dest[k]!); return; }
      }
      if (k === "?") { e.preventDefault(); setHelpOpen(true); }
      else if (k === "n") { e.preventDefault(); openTask(); }
      else if (k === "g") gPending.current = Date.now();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, openTask]);

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-2">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-20 hidden md:block"><Sidebar /></aside>
      {menuOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="relative h-full w-60 shadow-lg"><Sidebar onNavigate={() => setMenuOpen(false)} /></div>
        </div>
      ) : null}
      <div className="md:pl-60">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-border bg-surface px-4">
          <Button variant="ghost" size="sm" className="md:hidden" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>☰</Button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-9 w-full max-w-xs items-center justify-between gap-2 rounded-md border border-border bg-bg px-3 text-[13px] text-muted hover:bg-surface-2"
          >
            <span>Search tasks, projects…</span>
            <Kbd>⌘K</Kbd>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <TimerWidget />
            <Button size="sm" onClick={() => openTask()} className="hidden sm:inline-flex">New task</Button>
            <ThemeToggle />
            <NotificationsBell />
            <Link href="/settings" aria-label={`Current user: ${me.name}. Open settings`}><Avatar name={me.name} color={me.color} size={28} /></Link>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-[1200px] p-4 md:p-6">
          {children}
        </main>
      </div>
      {paletteOpen ? <CommandPalette onClose={() => setPaletteOpen(false)} onHelp={() => { setPaletteOpen(false); setHelpOpen(true); }} /> : null}
      {helpOpen ? <ShortcutsHelp onClose={() => setHelpOpen(false)} /> : null}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AppProvider>
        <Ready>
          <ShellInner>
            <Suspense fallback={<div className="flex justify-center p-12"><Spinner /></div>}>{children}</Suspense>
          </ShellInner>
        </Ready>
      </AppProvider>
    </ToastProvider>
  );
}
