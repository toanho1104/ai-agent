"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar, Button, Kbd, cn } from "@/components/ui";
import { formatElapsed, relativeTime } from "@/lib/dates";
import { taskCode } from "@/lib/filters";
import * as M from "@/lib/mutations";
import type { Theme } from "@/lib/types";
import { useDB, useUI } from "./context";
import { Icon } from "./Icon";

function useClickOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, close]);
  return ref;
}

function TimerIndicator() {
  const { data, me, run, now } = useDB();
  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [timer]);
  if (!timer) return null;
  const task = data.tasks.find((t) => t.id === timer.taskId);
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-surface-2 px-2 py-1 text-[13px]" role="timer" aria-label="Running timer">
      <span aria-hidden className="size-2 animate-pulse rounded-full bg-danger" />
      {task ? <Link href={`/tasks/${task.id}`} className="hidden font-mono text-xs text-muted hover:underline sm:inline">{taskCode(task, data.projects)}</Link> : null}
      <span className="font-mono tabular-nums">{formatElapsed(now().getTime() - new Date(timer.startedAt).getTime())}</span>
      <Button size="sm" variant="secondary" aria-label="Stop timer" onClick={() => run((d, c) => M.stopTimer(d, c.actorId, c.now))}><Icon name="stop" size={12} />Stop</Button>
    </div>
  );
}

const THEME_NEXT: Record<Theme, Theme> = { light: "dark", dark: "system", system: "light" };
function ThemeToggle() {
  const { data, run } = useDB();
  const t = data.settings.theme;
  return (
    <Button variant="ghost" size="sm" aria-label={`Theme: ${t}. Switch to ${THEME_NEXT[t]}`} title={`Theme: ${t}`} onClick={() => run((d) => ({ ...d, settings: { ...d.settings, theme: THEME_NEXT[t] } }))}>
      <Icon name={t === "light" ? "sun" : t === "dark" ? "moon" : "system"} />
    </Button>
  );
}

function Bell() {
  const { data, me, run, now } = useDB();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(open, () => setOpen(false));
  const mine = data.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;
  return (
    <div ref={ref} className="relative">
      <Button variant="ghost" size="sm" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} className="relative">
        <Icon name="bell" />
        {unread > 0 ? <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-danger px-1 text-[10px] leading-4 text-white">{unread}</span> : null}
      </Button>
      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-[15px] font-semibold">Notifications</span>
            <Button size="sm" variant="ghost" disabled={unread === 0} onClick={() => run((d) => M.markAllRead(d, me.id))}>Mark all read</Button>
          </div>
          {mine.length === 0 ? <p className="px-4 py-6 text-center text-[13px] text-muted">No notifications</p> : (
            <ul className="max-h-80 overflow-y-auto">
              {mine.map((n) => (
                <li key={n.id}>
                  <button type="button" className="flex w-full items-start gap-2 px-4 py-2.5 text-left hover:bg-surface-2" onClick={() => { run((d) => M.markNotificationRead(d, n.id)); setOpen(false); router.push(n.href); }}>
                    <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                    <span className="flex-1">
                      <span className={cn("block text-[13px]", !n.read && "font-medium")}>{n.message}{!n.read ? <span className="sr-only"> (unread)</span> : null}</span>
                      <span className="text-xs text-muted">{relativeTime(n.at, now())}</span>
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

export function Topbar({ onMenu }: { onMenu: () => void }): ReactNode {
  const { me } = useDB();
  const ui = useUI();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
      <Button variant="ghost" size="sm" className="md:hidden" aria-label="Open menu" onClick={onMenu}><Icon name="menu" /></Button>
      <button type="button" onClick={ui.openPalette} aria-label="Search (Command K)" className="flex h-9 w-full max-w-sm items-center gap-2 rounded-md border border-border bg-bg px-3 text-[13px] text-muted hover:bg-surface-2">
        <Icon name="search" size={16} /><span className="flex-1 text-left">Search tasks, projects…</span><Kbd>⌘K</Kbd>
      </button>
      <div className="ml-auto flex items-center gap-2">
        <TimerIndicator />
        <Button size="sm" onClick={() => ui.openTask()} className="hidden sm:inline-flex"><Icon name="plus" size={14} />New task</Button>
        <ThemeToggle />
        <Bell />
        <Link href="/settings" aria-label={`Current user: ${me.name}`}><Avatar name={me.name} color={me.color} size={30} /></Link>
      </div>
    </header>
  );
}
