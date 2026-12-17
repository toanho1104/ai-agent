"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { markAllRead, markRead } from "@/lib/actions";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import { commit, useDB, useMe } from "@/lib/store";
import { cn } from "@/components/ui";
import { Icon } from "./icons";

export function NotificationsMenu() {
  const d = useDB();
  const me = useMe();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mine = d.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.at.localeCompare(a.at));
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
      <button
        type="button"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-md p-2 text-muted hover:bg-surface-2 hover:text-text"
      >
        <Icon name="bell" />
        {unread ? <span className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{unread}</span> : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <h2 className="text-[15px] font-semibold">Notifications</h2>
            <Button size="sm" variant="ghost" disabled={!unread} onClick={() => commit((x) => markAllRead(x, me.id))}>Mark all read</Button>
          </div>
          {mine.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {mine.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => { commit((x) => markRead(x, n.id)); setOpen(false); router.push(n.href); }}
                    className={cn("flex w-full items-start gap-2 border-b border-border px-4 py-3 text-left text-sm last:border-0 hover:bg-surface-2", !n.read && "font-medium")}
                  >
                    <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                    <span className="flex-1">
                      {!n.read ? <span className="sr-only">Unread: </span> : null}
                      {n.message}
                      <span className="block text-xs font-normal text-muted">{relativeTime(n.at, now())}</span>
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
