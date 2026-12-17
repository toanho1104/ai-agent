"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Avatar } from "@/components/ui";
import { relativeTime } from "@/lib/dates";
import type { Activity } from "@/lib/types";
import { useData } from "./AppProvider";

export function ActivityList({ items }: { items: Activity[] }) {
  const { users, tasks } = useData();
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  return (
    <ul className="divide-y divide-border">
      {items.map((a) => {
        const u = users.find((x) => x.id === a.actorId);
        const exists = a.taskId && taskIds.has(a.taskId);
        return (
          <li key={a.id} className="flex items-start gap-3 px-5 py-3">
            {u ? <Avatar name={u.name} color={u.color} size={24} /> : null}
            <div className="min-w-0 flex-1 text-sm">
              {exists ? <Link href={`/tasks/${a.taskId}`} className="hover:underline">{a.message}</Link> : a.message}
              <div className="text-xs text-muted"><time dateTime={a.at} title={new Date(a.at).toLocaleString()}>{relativeTime(a.at)}</time></div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
