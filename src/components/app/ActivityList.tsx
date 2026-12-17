"use client";
import Link from "next/link";
import { relativeTime } from "@/lib/dates";
import type { Activity } from "@/lib/types";
import { useApp } from "./context";

export function ActivityList({ items }: { items: Activity[] }) {
  const { now } = useApp();
  return (
    <ul className="divide-y divide-border">
      {items.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-4 px-5 py-2.5 text-sm">
          {a.taskId ? <Link href={`/tasks/${a.taskId}`} className="hover:underline">{a.message}</Link> : <span>{a.message}</span>}
          <time dateTime={a.at} className="shrink-0 text-[13px] text-muted">{relativeTime(a.at, now())}</time>
        </li>
      ))}
    </ul>
  );
}
