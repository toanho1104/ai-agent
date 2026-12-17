"use client";
import { useEffect, useState, type FormEvent } from "react";
import { IconPlay, IconStop } from "@/components/icons";
import { Button, Field, Input } from "@/components/ui";
import { now, today } from "@/lib/clock";
import { toISODate } from "@/lib/dates";
import { formatElapsed } from "@/lib/elapsed";
import { isValidISODate } from "@/lib/validate";
import type { Task } from "@/lib/types";
import { useActions } from "@/store/actions";
import { useCurrentUser, useFmt, useLoaded } from "@/store/hooks";

/** 135 -> "2h 15m", 360 -> "6h", 45 -> "45m". */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = Math.round(total - h * 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function TimeTracker({ task, readOnly = false }: { task: Task; readOnly?: boolean }) {
  const d = useLoaded();
  const me = useCurrentUser();
  const fmt = useFmt();
  const actions = useActions();
  const running = d.timers?.find((t) => t.userId === me.id);
  const onThis = running?.taskId === task.id;

  const [tick, setTick] = useState(() => now().getTime());
  useEffect(() => {
    if (!onThis) return;
    const update = () => setTick(now().getTime());
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [onThis]);

  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(() => today());
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const total = task.timeEntries.reduce((s, e) => s + e.minutes, 0);
  const estimate = task.estimateHours;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const n = Number(minutes);
    if (minutes.trim() === "" || !Number.isInteger(n) || n < 1) errs.minutes = "Minutes must be a whole number of at least 1";
    if (!isValidISODate(date)) errs.date = "Enter a valid date";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (actions.addTimeEntry(task.id, { minutes: n, date, note, userId: me.id })) {
      setMinutes("");
      setNote("");
    }
  };

  return (
    <section aria-label="Time tracking" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold">Time</h2>
        <span className="text-[13px] text-muted" data-testid="time-total">
          {estimate != null ? `${formatMinutes(total)} of ${formatMinutes(estimate * 60)}` : `${formatMinutes(total)} logged`}
        </span>
      </div>
      <div className="flex items-center gap-3">
        {onThis && running ? (
          <>
            <Button variant="secondary" onClick={() => actions.stopTimer(me.id)} disabled={readOnly}><IconStop size={14} />Stop timer</Button>
            <span className="font-mono text-sm tabular-nums" role="timer" aria-label="Elapsed time">{formatElapsed(tick - new Date(running.startedAt).getTime())}</span>
          </>
        ) : (
          <Button variant="secondary" onClick={() => actions.startTimer(task.id)} disabled={readOnly}><IconPlay size={14} />Start timer</Button>
        )}
        {running && !onThis ? <span className="text-xs text-muted">Starting here stops your timer on another task.</span> : null}
      </div>
      {readOnly ? null : (
        <form onSubmit={submit} noValidate aria-label="Log time" className="grid grid-cols-1 gap-3 sm:grid-cols-[7rem_10rem_1fr_auto] sm:items-start">
          <Field label="Minutes" error={errors.minutes}>
            {(p) => <Input {...p} type="number" inputMode="numeric" min={1} step={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}
          </Field>
          <Field label="Date" error={errors.date}>
            {(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
          <Field label="Note">
            {(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          <Button type="submit" variant="secondary" className="sm:mt-6">Log time</Button>
        </form>
      )}
      {task.timeEntries.length === 0 ? (
        <p className="text-[13px] text-muted">No time logged yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border" aria-label="Time entries">
          {task.timeEntries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
              <span>
                <span className="font-medium">{d.users.find((u) => u.id === e.userId)?.name ?? "Unknown user"}</span>
                <span className="text-muted"> · {fmt.date(toISODate(new Date(e.startedAt)))}{e.note ? ` · ${e.note}` : ""}</span>
              </span>
              <span className="font-mono tabular-nums">{formatMinutes(e.minutes)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
