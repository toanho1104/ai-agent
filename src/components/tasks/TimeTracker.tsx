"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, ProgressBar } from "@/components/ui";
import { formatDate, formatDuration, todayISO } from "@/lib/dates";
import { addTimeEntry, startTimer, stopTimer } from "@/lib/mutations";
import { totalMinutes, userById } from "@/lib/selectors";
import { useAppData, useUpdate } from "@/lib/store";
import type { Task } from "@/lib/types";

// Manual entries are stored at noon UTC for a calendar day: show that stored date, not a local conversion.
const MANUAL_TIME = "T12:00:00.000Z";

export function TimeTracker({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const data = useAppData()!;
  const update = useUpdate();
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(() => todayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const running = data.timers?.some((t) => t.userId === data.settings.currentUserId && t.taskId === task.id);
  const total = totalMinutes(task);
  const est = task.estimateHours;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const m = Number(minutes);
    if (!Number.isInteger(m) || m <= 0) return setError("Enter whole minutes greater than 0");
    if (!date) return setError("Date is required");
    update((d) => addTimeEntry(d, task.id, { minutes: m, date, note }));
    setMinutes(""); setNote(""); setError("");
  };

  return (
    <section aria-label="Time tracking" className="flex flex-col gap-3">
      <h2 className="text-[15px] font-semibold">Time</h2>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>{formatDuration(total)} logged{est ? ` of ${est}h estimated` : ""}</span>
        {!readOnly && (running
          ? <Button size="sm" variant="secondary" onClick={() => update((d) => stopTimer(d, task.id))}>Stop timer</Button>
          : <Button size="sm" onClick={() => update((d) => startTimer(d, task.id))}>Start timer</Button>)}
      </div>
      {est ? <ProgressBar value={(total / (est * 60)) * 100} label="Time logged versus estimate" /> : null}
      {!readOnly && (
        <form onSubmit={submit} noValidate className="grid gap-2 sm:grid-cols-[6rem_9rem_1fr_auto] sm:items-end">
          <Field label="Minutes" error={error}>{(p) => <Input {...p} type="number" min={1} step={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}</Field>
          <Field label="Date">{(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label="Note">{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
          <Button type="submit" variant="secondary">Add time</Button>
        </form>
      )}
      <ul className="flex flex-col gap-1 text-sm">
        {[...task.timeEntries].reverse().map((e) => (
          <li key={e.id} className="flex gap-2">
            <span className="w-16 font-medium">{formatDuration(e.minutes)}</span>
            <span className="text-muted">{userById(data, e.userId)?.name ?? "Unknown"} · {formatDate(e.startedAt.endsWith(MANUAL_TIME) ? e.startedAt.slice(0, 10) : e.startedAt, data.settings.dateFormat)}{e.note ? ` · ${e.note}` : ""}</span>
          </li>
        ))}
        {task.timeEntries.length === 0 && <li className="text-[13px] text-muted">No time logged yet.</li>}
      </ul>
    </section>
  );
}
