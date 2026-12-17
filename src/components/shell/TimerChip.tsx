"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IconClock, IconStop } from "@/components/icons";
import { now } from "@/lib/clock";
import { formatElapsed } from "@/lib/elapsed";
import { useActions } from "@/store/actions";
import { useCurrentUser, useLoaded, useTaskLookup } from "@/store/hooks";

export function TimerChip() {
  const d = useLoaded();
  const user = useCurrentUser();
  const lookup = useTaskLookup();
  const { stopTimer } = useActions();
  const timer = d.timers?.find((t) => t.userId === user.id);
  const [tick, setTick] = useState(() => now().getTime());
  useEffect(() => {
    if (!timer) return;
    const update = () => setTick(now().getTime());
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [timer]);
  if (!timer) return null;
  const task = d.tasks.find((t) => t.id === timer.taskId);
  const elapsed = formatElapsed(tick - new Date(timer.startedAt).getTime());
  return (
    <div className="flex items-center gap-1 rounded-md border border-border bg-surface-2 py-1 pl-2 pr-1 text-[13px]">
      <Link
        href={task ? `/tasks/${task.id}` : "/tasks"}
        className="flex items-center gap-1.5 hover:text-primary"
        aria-label={`Timer running on ${task ? lookup.code(task) : "task"}, ${elapsed}`}
      >
        <IconClock size={15} className="text-primary" />
        <span className="font-mono tabular-nums">{elapsed}</span>
        {task ? <span className="hidden text-muted sm:inline">{lookup.code(task)}</span> : null}
      </Link>
      <button
        type="button"
        onClick={() => stopTimer(user.id)}
        aria-label="Stop timer"
        className="inline-flex size-7 items-center justify-center rounded text-danger hover:bg-danger-bg"
      >
        <IconStop size={14} />
      </button>
    </div>
  );
}
