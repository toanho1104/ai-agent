"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, cn } from "@/components/ui";
import { markAllRead, markNotificationRead } from "@/lib/actions";
import { relativeTime } from "@/lib/dates";
import { useData, useMe, useMutate } from "./AppProvider";
import { Icon } from "./Icon";

export function NotificationsBell() {
  const data = useData();
  const me = useMe();
  const mutate = useMutate();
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
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} className="relative rounded-md p-2 text-muted hover:bg-surface-2 hover:text-text">
        <Icon name="bell" />
        {unread > 0 ? <span className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-primary-fg">{unread}</span> : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-lg border border-border bg-surface shadow-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <h2 className="text-[13px] font-semibold">Notifications</h2>
            <Button variant="ghost" size="sm" disabled={unread === 0} onClick={() => mutate((d) => markAllRead(d, me.id))}>Mark all read</Button>
          </div>
          {mine.length === 0 ? <p className="px-4 py-6 text-center text-[13px] text-muted">You&apos;re all caught up.</p> : (
            <ul className="max-h-80 overflow-y-auto">
              {mine.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => { mutate((d) => markNotificationRead(d, n.id)); setOpen(false); router.push(n.href); }} className={cn("flex w-full flex-col gap-0.5 border-b border-border px-4 py-2.5 text-left hover:bg-surface-2", !n.read && "bg-surface-2")}>
                    <span className="text-[13px]">{!n.read ? <span className="mr-1 font-semibold text-primary">● <span className="sr-only">Unread:</span></span> : null}{n.message}</span>
                    <span className="text-xs text-muted">{relativeTime(n.at)}</span>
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
