"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { stopTimer } from "@/lib/actions";
import { formatElapsed, now } from "@/lib/dates";
import { useData, useMe, useMutate } from "./AppProvider";
import { Icon } from "./Icon";

export function useTick(active: boolean): number {
  const [t, setT] = useState(() => now().getTime());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setT(now().getTime()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return t;
}

export function TimerIndicator() {
  const data = useData();
  const me = useMe();
  const mutate = useMutate();
  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  const tick = useTick(!!timer);
  if (!timer) return null;
  const task = data.tasks.find((t) => t.id === timer.taskId);
  const key = data.projects.find((p) => p.id === task?.projectId)?.key;
  const elapsed = Math.max(tick, new Date(timer.startedAt).getTime()) - new Date(timer.startedAt).getTime();
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-surface-2 py-1 pl-3 pr-1 text-[13px]" role="timer" aria-label="Running timer">
      <span aria-hidden className="size-2 animate-pulse rounded-full bg-danger" />
      <Link href={`/tasks/${timer.taskId}`} className="hidden max-w-32 truncate hover:underline sm:inline">{key}-{task?.number}</Link>
      <span className="font-mono tabular-nums">{formatElapsed(elapsed)}</span>
      <button type="button" aria-label="Stop timer" onClick={() => mutate((d, c) => stopTimer(d, me.id, c))} className="rounded-sm p-1.5 text-danger hover:bg-danger-bg"><Icon name="stop" size={14} /></button>
    </div>
  );
}
