"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { stopTimer } from "@/lib/actions";
import { now } from "@/lib/clock";
import { formatElapsed } from "@/lib/dates";
import { taskCode } from "@/lib/selectors";
import { commit, useDB, useMe } from "@/lib/store";
import { Icon } from "./icons";

export function useTick(ms = 1000, active = true): number {
  const [t, setT] = useState(() => now().getTime());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setT(now().getTime()), ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return t;
}

export function TimerIndicator() {
  const d = useDB();
  const me = useMe();
  const timer = d.timers?.[me.id];
  const tick = useTick(1000, !!timer);
  if (!timer) return null;
  const task = d.tasks.find((t) => t.id === timer.taskId);
  const elapsed = Math.max(0, tick - new Date(timer.startedAt).getTime());
  return (
    <div className="mr-1 flex items-center gap-2 rounded-md bg-info-bg px-2 py-1 text-[13px] text-info">
      <Icon name="clock" size={16} />
      {task ? <Link href={`/tasks/${task.id}`} className="hidden font-medium hover:underline sm:inline">{taskCode(task, d.projects)}</Link> : null}
      <span role="timer" aria-label="Elapsed time" className="font-mono tabular-nums">{formatElapsed(elapsed)}</span>
      <button type="button" aria-label="Stop timer" onClick={() => commit((x) => stopTimer(x, me.id))} className="rounded-sm p-0.5 hover:bg-surface/50"><Icon name="stop" size={14} /></button>
    </div>
  );
}
