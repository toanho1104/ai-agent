"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { IconBell } from "@/components/icons";
import { Button, Popover, cn } from "@/components/ui";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import { useActions } from "@/store/actions";
import { useCurrentUser, useLoaded } from "@/store/hooks";

export function NotificationsBell() {
  const d = useLoaded();
  const user = useCurrentUser();
  const router = useRouter();
  const { markNotificationRead, markAllRead } = useActions();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const mine = d.notifications.filter((n) => n.userId === user.id).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  const unread = mine.filter((n) => !n.read).length;
  return (
    <Popover
      open={open}
      onClose={close}
      className="w-80"
      trigger={
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
          aria-expanded={open}
          aria-haspopup="true"
          className="relative inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-text"
        >
          <IconBell />
          {unread > 0 ? (
            <span className="absolute right-0.5 top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white">
              {unread}
            </span>
          ) : null}
        </button>
      }
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h2 className="text-[13px] font-semibold">Notifications</h2>
        <Button variant="ghost" size="sm" disabled={unread === 0} onClick={() => markAllRead(user.id)}>Mark all read</Button>
      </div>
      {mine.length === 0 ? (
        <p className="px-4 py-8 text-center text-[13px] text-muted">No notifications yet.</p>
      ) : (
        <ul className="max-h-96 overflow-y-auto">
          {mine.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  setOpen(false);
                  if (n.href.startsWith("/") && !n.href.startsWith("//")) router.push(n.href);
                }}
                className={cn("flex w-full items-start gap-2 border-b border-border px-4 py-2.5 text-left text-[13px] last:border-b-0 hover:bg-surface-2", !n.read && "bg-primary/5")}
              >
                <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block", !n.read && "font-medium")}>{n.message}</span>
                  <span className="block text-xs text-muted">{relativeTime(n.at, now())}{n.read ? "" : " · unread"}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Popover>
  );
}
