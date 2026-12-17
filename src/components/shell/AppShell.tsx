"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, Button, cn, Kbd } from "@/components/ui";
import { now } from "@/lib/clock";
import { stopTimer } from "@/lib/mutations";
import { formatElapsed, nextTheme } from "@/lib/shell";
import { taskCode } from "@/lib/selectors";
import { useAppData, useUpdate } from "@/lib/store";
import { CommandPalette } from "./CommandPalette";
import { Icon } from "./icons";
import { Shortcuts } from "./Shortcuts";

const NAV = [
  ["Dashboard", "/", "dashboard"], ["My tasks", "/my-tasks", "check"], ["Projects", "/projects", "folder"], ["Tasks", "/tasks", "list"],
  ["Calendar", "/calendar", "calendar"], ["Team", "/team", "team"], ["Activity", "/activity", "activity"], ["Reports", "/reports", "reports"], ["Settings", "/settings", "settings"],
] as const;

const iconBtn = "inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-text";

function TimerChip() {
  const data = useAppData()!;
  const update = useUpdate();
  const timer = data.timers?.find((t) => t.userId === data.settings.currentUserId);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [timer]);
  if (!timer) return null;
  const task = data.tasks.find((t) => t.id === timer.taskId);
  return (
    <div className="flex items-center gap-2 rounded-md bg-info-bg px-2 py-1 text-info" role="timer" aria-label="Running timer">
      <Link href={`/tasks/${timer.taskId}`} className="max-w-32 truncate text-xs font-medium hover:underline">{task ? taskCode(data, task) : "Task"}</Link>
      <span className="font-mono text-xs tabular-nums">{formatElapsed(now().getTime() - Date.parse(timer.startedAt))}</span>
      <Button size="sm" variant="secondary" onClick={() => update((d) => stopTimer(d, timer.taskId))}>Stop</Button>
    </div>
  );
}

function Bell() {
  const data = useAppData()!;
  const update = useUpdate();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mine = data.notifications.filter((n) => n.userId === data.settings.currentUserId).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;
  const markRead = (ids: Set<string>) => update((d) => ({ ...d, notifications: d.notifications.map((n) => (ids.has(n.id) ? { ...n, read: true } : n)) }));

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
      <button type="button" className={cn(iconBtn, "relative")} aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" />
        {unread > 0 ? <span className="absolute -right-0.5 -top-0.5 rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-primary-fg">{unread}</span> : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <span className="font-semibold">Notifications</span>
            <Button size="sm" variant="ghost" disabled={unread === 0} onClick={() => markRead(new Set(mine.map((n) => n.id)))}>Mark all read</Button>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {mine.map((n) => (
              <li key={n.id}>
                <button type="button" className="flex w-full items-start gap-2 px-4 py-2 text-left hover:bg-surface-2" onClick={() => { markRead(new Set([n.id])); setOpen(false); router.push(n.href); }}>
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden="true" />
                  <span className={cn("text-[13px]", n.read ? "text-muted" : "text-text")}>{n.message}</span>
                  {n.read ? null : <span className="sr-only">(unread)</span>}
                </button>
              </li>
            ))}
            {mine.length === 0 ? <li className="px-4 py-6 text-center text-muted">No notifications</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

const MD = "(min-width: 768px)";
/** True at the md breakpoint and up (assumed on the server, where there is no layout). */
function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(MD); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(MD).matches,
    () => true,
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const data = useAppData()!;
  const update = useUpdate();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const hidden = !useIsDesktop() && !menu; // collapsed off-canvas sidebar must not be focusable or announced
  const [palette, setPalette] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setMenu(false); }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette(true); }
      else if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const me = data.users.find((u) => u.id === data.settings.currentUserId) ?? data.users[0];
  const theme = data.settings.theme;
  const next = nextTheme(theme);

  return (
    <div className="min-h-dvh bg-bg text-text">
      {menu ? <div className="fixed inset-0 z-30 bg-text/40 md:hidden" onClick={() => setMenu(false)} aria-hidden="true" /> : null}
      <aside inert={hidden} aria-hidden={hidden || undefined} className={cn("fixed inset-y-0 left-0 z-40 w-60 border-r border-border bg-surface transition-transform md:translate-x-0", menu ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-14 items-center px-5 text-lg font-semibold">TeamDesk</div>
        <nav aria-label="Main" className="space-y-0.5 px-3">
          {NAV.map(([label, href, icon]) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-muted hover:bg-surface-2", active && "bg-surface-2 text-text font-medium")}>
                <Icon name={icon} />{label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="md:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-surface px-4">
          <button type="button" className={cn(iconBtn, "md:hidden")} aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><Icon name="menu" /></button>
          <button type="button" onClick={() => setPalette(true)} className="flex h-9 max-w-sm flex-1 items-center gap-2 rounded-md border border-border bg-bg px-3 text-muted hover:bg-surface-2" aria-label="Search">
            <Icon name="search" size={16} /><span className="flex-1 text-left">Search...</span><Kbd>⌘K</Kbd>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <TimerChip />
            <button type="button" className={iconBtn} aria-label={`Theme: ${theme}. Switch to ${next}`} onClick={() => update((d) => ({ ...d, settings: { ...d.settings, theme: next } }))}>
              <Icon name={theme === "light" ? "sun" : theme === "dark" ? "moon" : "monitor"} />
            </button>
            <Bell />
            {me ? <Avatar name={me.name} color={me.color} /> : null}
          </div>
        </header>
        <main className="mx-auto max-w-[1200px] p-4 md:p-6">{children}</main>
      </div>
      {palette ? <CommandPalette open onClose={() => setPalette(false)} /> : null}
      <Shortcuts />
    </div>
  );
}
