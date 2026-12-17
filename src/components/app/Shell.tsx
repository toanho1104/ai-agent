"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar, Button, cn, EmptyState, Kbd, Modal, Spinner, useToast } from "@/components/ui";
import * as A from "@/lib/actions";
import { now as clockNow } from "@/lib/clock";
import { mutate, takeLoadError, useStoreData } from "@/lib/store";
import { ConfirmProvider, DataProvider, TaskFormProvider, useApp, type TaskFormRequest } from "./context";
import { Palette } from "./Palette";
import { TaskModal } from "./TaskModal";

const NAV: Array<[string, string, string]> = [
  ["Dashboard", "/", "▦"], ["My tasks", "/my-tasks", "✓"], ["Projects", "/projects", "▣"], ["Tasks", "/tasks", "≡"], ["Calendar", "/calendar", "▤"],
  ["Team", "/team", "☺"], ["Activity", "/activity", "↻"], ["Reports", "/reports", "▥"], ["Settings", "/settings", "⚙"],
];
const SHORTCUTS: Array<[string, string]> = [["⌘K / Ctrl+K", "Open command palette"], ["n", "New task"], ["g then d", "Go to Dashboard"], ["g then p", "Go to Projects"], ["g then t", "Go to Tasks"], ["g then c", "Go to Calendar"], ["?", "Show this help"], ["Esc", "Close dialogs"]];

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
};

function useTheme() {
  const { data } = useApp();
  const theme = data.settings.theme;
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = theme === "system" ? (mq.matches ? "dark" : "light") : theme; };
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
}

function Elapsed({ since }: { since: string }) {
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  const s = Math.max(0, Math.floor((clockNow().getTime() - new Date(since).getTime()) / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return <span className="font-mono text-[13px]">{p(Math.floor(s / 3600))}:{p(Math.floor((s % 3600) / 60))}:{p(s % 60)}</span>;
}

function Bell() {
  const { data, me, run } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mine = data.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", h); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <Button variant="ghost" size="sm" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span aria-hidden>🔔</span>
        {unread ? <span className="rounded-full bg-danger px-1.5 text-xs text-white">{unread}</span> : null}
      </Button>
      {open ? (
        <div className="absolute right-0 top-10 z-30 w-80 rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <span className="text-[15px] font-semibold">Notifications</span>
            <Button variant="ghost" size="sm" disabled={!unread} onClick={() => run((d) => A.markAllRead(d, me.id))}>Mark all read</Button>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {mine.length === 0 ? <li className="px-4 py-6 text-center text-[13px] text-muted">You're all caught up.</li> : null}
            {mine.map((n) => (
              <li key={n.id}>
                <button type="button" className={cn("flex w-full items-start gap-2 px-4 py-2 text-left text-[13px] hover:bg-surface-2", !n.read && "font-medium")}
                  onClick={() => { run((d) => A.markRead(d, n.id)); setOpen(false); router.push(n.href); }}>
                  <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                  <span>{n.message}{n.read ? "" : <span className="sr-only"> (unread)</span>}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Chrome({ children }: { children: ReactNode }) {
  const { data, me, run } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [taskReq, setTaskReq] = useState<TaskFormRequest | null>(null);
  const gPending = useRef(0);
  useTheme();

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || document.querySelector("dialog[open]")) return;
      if (e.key === "?") { e.preventDefault(); setHelp(true); }
      else if (e.key === "n") { e.preventDefault(); setTaskReq({}); }
      else if (e.key === "g") gPending.current = Date.now();
      else if (Date.now() - gPending.current < 1500) {
        const dest: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };
        if (dest[e.key]) { gPending.current = 0; router.push(dest[e.key]!); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  const timerTask = timer && data.tasks.find((t) => t.id === timer.taskId);
  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-1 p-3">
      {NAV.map(([label, href, icon]) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm", active ? "bg-surface-2 font-medium text-text" : "text-muted hover:bg-surface-2")}>
            <span aria-hidden className="w-4 text-center">{icon}</span>{label}
          </Link>
        );
      })}
    </nav>
  );
  const dark = data.settings.theme === "dark";

  return (
    <TaskFormProvider value={(r) => setTaskReq(r ?? {})}>
      <div className="flex min-h-dvh">
        <aside className="hidden w-60 shrink-0 border-r border-border bg-surface md:block">
          <div className="flex h-14 items-center px-6 text-[15px] font-semibold">TeamDesk</div>
          {nav}
        </aside>
        {menu ? (
          <div className="fixed inset-0 z-40 md:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setMenu(false)} />
            <aside role="dialog" aria-label="Navigation" className="relative h-full w-60 border-r border-border bg-surface shadow-lg">
              <div className="flex h-14 items-center justify-between px-6 text-[15px] font-semibold">TeamDesk<Button variant="ghost" size="sm" aria-label="Close menu" onClick={() => setMenu(false)}>✕</Button></div>
              {nav}
            </aside>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
            <Button variant="ghost" size="sm" className="md:hidden" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}>☰</Button>
            <button type="button" onClick={() => setPalette(true)} aria-label="Search (Ctrl+K)"
              className="flex h-9 w-full max-w-sm items-center justify-between rounded-md border border-border bg-bg px-3 text-sm text-muted hover:bg-surface-2">
              <span>Search…</span><Kbd>⌘K</Kbd>
            </button>
            <div className="ml-auto flex items-center gap-2">
              {timer && timerTask ? (
                <div className="flex items-center gap-2 rounded-md bg-info-bg px-2 py-1 text-info" role="status">
                  <Link href={`/tasks/${timerTask.id}`} className="max-w-32 truncate text-[13px] hover:underline">⏱ {timerTask.title}</Link>
                  <Elapsed since={timer.startedAt} />
                  <Button size="sm" variant="secondary" aria-label="Stop timer" onClick={() => run((d, c) => A.stopTimer(d, c))}>Stop</Button>
                </div>
              ) : null}
              <Button variant="ghost" size="sm" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} onClick={() => mutate((d) => A.updateSettings(d, { theme: dark ? "light" : "dark" }))}>{dark ? "☀" : "☾"}</Button>
              <Bell />
              <Link href="/settings" aria-label={`Profile: ${me.name}`}><Avatar name={me.name} color={me.color} /></Link>
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
      <Palette open={palette} onClose={() => setPalette(false)} />
      <TaskModal req={taskReq} onClose={() => setTaskReq(null)} />
      <Modal open={help} onClose={() => setHelp(false)} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {SHORTCUTS.map(([k, d]) => <div key={k} className="contents"><dt><Kbd>{k}</Kbd></dt><dd>{d}</dd></div>)}
        </dl>
      </Modal>
    </TaskFormProvider>
  );
}

function Loaded({ children }: { children: ReactNode }) {
  const toast = useToast();
  useEffect(() => { const e = takeLoadError(); if (e) toast({ message: e, tone: "danger", durationMs: 8000 }); }, [toast]);
  return <Chrome>{children}</Chrome>;
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const data = useStoreData();
  if (pathname === "/design") return <>{children}</>;
  if (!data) return <div className="flex min-h-dvh items-center justify-center"><Spinner label="Loading TeamDesk" /></div>;
  return (
    <DataProvider value={data}>
      <ConfirmProvider>
        <Loaded>
          <Suspense fallback={<div className="flex justify-center p-12"><Spinner /></div>}>{children}</Suspense>
        </Loaded>
      </ConfirmProvider>
    </DataProvider>
  );
}

export function NotFound({ what }: { what: string }) {
  return <EmptyState title={`${what} not found`} description="It may have been deleted, or the link is wrong." action={<Link href="/" className="text-primary hover:underline">Back to dashboard</Link>} />;
}
